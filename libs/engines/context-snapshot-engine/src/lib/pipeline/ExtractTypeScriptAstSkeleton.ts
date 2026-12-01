/**
 * @file libs/engines/context-snapshot-engine/src/lib/pipeline/ExtractTypeScriptAstSkeleton.ts
 * @section Context Snapshot Engine - TypeScript AST Skeleton Extractor (Atom)
 * @description Extrae esqueletos semánticos compactos desde código fuente TypeScript/TSX
 * utilizando la `TypeScript Compiler API`. Preserva contratos Zod, interfaces, tipos,
 * firmas exportadas e imports internos elidiendo cuerpos de funciones/clases para Capa 2.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 42010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { createHash } from 'node:crypto';
import ts from 'typescript';

import type { IAstExtractedFileSkeleton } from '../schemas/ContextSnapshot.schema';
import {
  ComputeLineCountQuantity,
  ExtractClassDeclarationSkeleton,
  ExtractFunctionDeclarationSkeleton,
  ExtractImportDeclarationSkeleton,
  ExtractPassthroughExportSkeleton,
  ExtractTypeDeclarationSkeleton,
  ExtractVariableStatementSkeleton,
  type IMutableExportAccumulator,
  type ISkeletonExtractionContext,
  type TStatementSkeletonExtractor,
} from './atoms/ExtractAstStatementSkeletons';
import { EstimateTokenCountQuantity } from './PrioritizeAndPackWithinBudget';

const STATEMENT_EXTRACTORS_PIPELINE: readonly TStatementSkeletonExtractor[] = Object.freeze([
  ExtractImportDeclarationSkeleton,
  ExtractTypeDeclarationSkeleton,
  ExtractFunctionDeclarationSkeleton,
  ExtractVariableStatementSkeleton,
  ExtractClassDeclarationSkeleton,
]);

const extractFileSectionSummaryLiteral = (sourceContentLiteral: string): string => {
  const sectionMatch = /@section\s+([^\r\n*]+)/.exec(sourceContentLiteral);
  return sectionMatch?.[1]?.trim() ?? '[TS_SOURCE]';
};

const isPassthroughExportStatementBoolean = (statement: ts.Statement): boolean =>
  ts.isExportDeclaration(statement) || ts.isExportAssignment(statement);

const extractSingleStatementSkeletonLiteral = (
  statement: ts.Statement,
  extractionContext: ISkeletonExtractionContext,
): string | null => {
  for (const extractorAction of STATEMENT_EXTRACTORS_PIPELINE) {
    const extractedLiteral = extractorAction(statement, extractionContext);
    if (extractedLiteral !== null) {
      return extractedLiteral;
    }
  }

  return isPassthroughExportStatementBoolean(statement)
    ? ExtractPassthroughExportSkeleton(statement, extractionContext)
    : null;
};

/**
 * Extrae el esqueleto AST semántico inmutable de un archivo `.ts`/`.tsx` para Capa 2.
 *
 * @param relativePathLiteral - Ruta relativa del archivo dentro del monorepo.
 * @param workspaceIdentifierLiteral - Identificador del workspace Nx propietario.
 * @param sanitizedContentLiteral - Código fuente ya redactado de secretos.
 * @returns {IAstExtractedFileSkeleton} Esqueleto sellado con métricas de tokens y SHA-256.
 */
export const ExtractTypeScriptAstSkeleton = (
  relativePathLiteral: string,
  workspaceIdentifierLiteral: string,
  sanitizedContentLiteral: string,
): IAstExtractedFileSkeleton => {
  const scriptKind = relativePathLiteral.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const sourceFile = ts.createSourceFile(
    relativePathLiteral,
    sanitizedContentLiteral,
    ts.ScriptTarget.ES2022,
    true,
    scriptKind,
  );

  const internalImportsAccumulator: string[] = [];
  const exportsAccumulator: IMutableExportAccumulator[] = [];
  const extractionContext: ISkeletonExtractionContext = {
    sourceFile,
    internalImportsAccumulator,
    exportsAccumulator,
  };

  const skeletonFragmentsCollection: string[] = [];
  for (const statement of sourceFile.statements) {
    const fragmentLiteral = extractSingleStatementSkeletonLiteral(statement, extractionContext);
    if (fragmentLiteral !== null && fragmentLiteral.trim().length > 0) {
      skeletonFragmentsCollection.push(fragmentLiteral);
    }
  }

  const skeletonCodeLiteral =
    skeletonFragmentsCollection.length > 0
      ? skeletonFragmentsCollection.join('\n\n')
      : '/* [EMPTY_TS_SKELETON] */';

  const contentSha256PrefixLiteral = createHash('sha256')
    .update(sanitizedContentLiteral, 'utf-8')
    .digest('hex')
    .slice(0, 8);

  return Object.freeze({
    relativePathLiteral,
    workspaceIdentifierLiteral,
    fileSectionSummaryLiteral: extractFileSectionSummaryLiteral(sanitizedContentLiteral),
    internalWorkspaceImportsCollection: Object.freeze(
      Array.from(new Set(internalImportsAccumulator)),
    ),
    exportedSymbolsCollection: Object.freeze(
      exportsAccumulator.map((symbolSnapshot) => Object.freeze({ ...symbolSnapshot })),
    ),
    skeletonCodeLiteral,
    originalLinesQuantity: ComputeLineCountQuantity(sanitizedContentLiteral),
    estimatedTokensQuantity: EstimateTokenCountQuantity(skeletonCodeLiteral),
    contentSha256PrefixLiteral,
  });
};
