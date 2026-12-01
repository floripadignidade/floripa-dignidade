/**
 * @file libs/engines/context-snapshot-engine/src/lib/pipeline/atoms/ExtractAstStatementSkeletons.ts
 * @section Context Snapshot Engine - TypeScript AST Statement Extractors (Atom)
 * @description Extractores especializados por nodo `ts.Statement` para construir esqueletos
 * semánticos compactos, soportando múltiples declaradores por `VariableStatement`, elisión
 * de `ArrowFunction` y `FunctionExpression`, esquemas Zod íntegros e interfaces/tipos.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Semantic Density).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Complejidad <= 10).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import ts from 'typescript';

import type { TAstSymbolCategory } from '../../schemas/ContextSnapshot.schema';

export interface IMutableExportAccumulator {
  readonly symbolNameLiteral: string;
  readonly symbolCategoryLiteral: TAstSymbolCategory;
  readonly signatureLiteral: string;
}

export interface ISkeletonExtractionContext {
  readonly sourceFile: ts.SourceFile;
  readonly internalImportsAccumulator: string[];
  readonly exportsAccumulator: IMutableExportAccumulator[];
}

export type TStatementSkeletonExtractor = (
  statement: ts.Statement,
  extractionContext: ISkeletonExtractionContext,
) => string | null;

const NEXTJS_ROUTE_EXPORT_NAMES_SET: ReadonlySet<string> = new Set([
  'GET',
  'POST',
  'generateMetadata',
  'generateStaticParams',
]);

/**
 * Calcula la cantidad de líneas de una cadena textual UTF-8.
 */
export const ComputeLineCountQuantity = (sourceTextLiteral: string): number =>
  sourceTextLiteral.length === 0 ? 0 : sourceTextLiteral.split(/\r?\n/).length;

const hasExportModifierBoolean = (node: ts.Node): boolean => {
  if (!ts.canHaveModifiers(node)) return false;
  return Boolean(
    ts.getModifiers(node)?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword),
  );
};

const elideBodySegmentLiteral = (
  headerTextLiteral: string,
  bodyNode: ts.Node,
  sourceFile: ts.SourceFile,
): string => {
  const elidedLinesQuantity = ComputeLineCountQuantity(bodyNode.getText(sourceFile));
  return `${headerTextLiteral.trimEnd()} /* [BODY_ELIDED: ${elidedLinesQuantity} lines] */`;
};

const resolveDeclarationPrefixLiteral = (
  statement: ts.VariableStatement,
  isExportedBoolean: boolean,
): string => {
  const flagsNumeric = statement.declarationList.flags;
  const isConstBoolean = (flagsNumeric & ts.NodeFlags.Const) !== 0;
  const isLetBoolean = (flagsNumeric & ts.NodeFlags.Let) !== 0;
  const keywordLiteral = isConstBoolean ? 'const' : isLetBoolean ? 'let' : 'var';
  return `${isExportedBoolean ? 'export ' : ''}${keywordLiteral} `;
};

const extractCallableVariableSkeleton = (
  statement: ts.VariableStatement,
  declaration: ts.VariableDeclaration,
  declarationPrefixLiteral: string,
  isSingleDeclarationBoolean: boolean,
  symbolNameLiteral: string,
  bodyNode: ts.ConciseBody,
  isExportedBoolean: boolean,
  extractionContext: ISkeletonExtractionContext,
): string => {
  const { sourceFile, exportsAccumulator } = extractionContext;
  const signatureHeaderLiteral = isSingleDeclarationBoolean
    ? sourceFile.text.slice(statement.getStart(sourceFile), bodyNode.getStart(sourceFile))
    : `${declarationPrefixLiteral}${sourceFile.text.slice(declaration.getStart(sourceFile), bodyNode.getStart(sourceFile))}`;
  const compactedLiteral = elideBodySegmentLiteral(signatureHeaderLiteral, bodyNode, sourceFile);

  if (isExportedBoolean) {
    const isComponentOrHookBoolean =
      symbolNameLiteral.startsWith('use') || /^[A-Z]/.test(symbolNameLiteral);
    exportsAccumulator.push({
      symbolNameLiteral,
      symbolCategoryLiteral: isComponentOrHookBoolean ? 'REACT_COMPONENT' : 'FUNCTION_OR_HOOK',
      signatureLiteral: compactedLiteral.slice(0, 240),
    });
  }
  return compactedLiteral;
};

const extractStaticVariableSkeleton = (
  statement: ts.VariableStatement,
  declaration: ts.VariableDeclaration,
  declarationPrefixLiteral: string,
  isSingleDeclarationBoolean: boolean,
  symbolNameLiteral: string,
  isExportedBoolean: boolean,
  extractionContext: ISkeletonExtractionContext,
): string => {
  const { sourceFile, exportsAccumulator } = extractionContext;
  const fullDeclarationTextLiteral = isSingleDeclarationBoolean
    ? statement.getText(sourceFile)
    : `${declarationPrefixLiteral}${declaration.getText(sourceFile)};`;
  const isZodSchemaBoolean = symbolNameLiteral.endsWith('Schema');

  if (isExportedBoolean) {
    const firstLineLiteral = fullDeclarationTextLiteral.split(/\r?\n/)[0] ?? '';
    exportsAccumulator.push({
      symbolNameLiteral,
      symbolCategoryLiteral: isZodSchemaBoolean ? 'ZOD_SCHEMA' : 'CONSTANT',
      signatureLiteral: firstLineLiteral.slice(0, 240),
    });
  }
  if (isZodSchemaBoolean || ComputeLineCountQuantity(fullDeclarationTextLiteral) <= 25) {
    return fullDeclarationTextLiteral;
  }
  const linesCollection = fullDeclarationTextLiteral.split(/\r?\n/);
  return `${linesCollection.slice(0, 6).join('\n')}\n/* [DATA_ELIDED: ${linesCollection.length - 6} lines] */`;
};

const extractSingleVariableDeclaratorSkeleton = (
  statement: ts.VariableStatement,
  declaration: ts.VariableDeclaration,
  declarationPrefixLiteral: string,
  isSingleDeclarationBoolean: boolean,
  isExportedBoolean: boolean,
  extractionContext: ISkeletonExtractionContext,
): string | null => {
  if (!ts.isIdentifier(declaration.name)) {
    return isSingleDeclarationBoolean ? statement.getText(extractionContext.sourceFile) : null;
  }

  const symbolNameLiteral = declaration.name.text;
  const initializerNode = declaration.initializer;
  const hasElidableFunctionBodyBoolean =
    initializerNode !== undefined &&
    (ts.isArrowFunction(initializerNode) || ts.isFunctionExpression(initializerNode)) &&
    initializerNode.body !== undefined;

  if (hasElidableFunctionBodyBoolean && initializerNode.body) {
    return extractCallableVariableSkeleton(
      statement,
      declaration,
      declarationPrefixLiteral,
      isSingleDeclarationBoolean,
      symbolNameLiteral,
      initializerNode.body,
      isExportedBoolean,
      extractionContext,
    );
  }

  return extractStaticVariableSkeleton(
    statement,
    declaration,
    declarationPrefixLiteral,
    isSingleDeclarationBoolean,
    symbolNameLiteral,
    isExportedBoolean,
    extractionContext,
  );
};

export const ExtractImportDeclarationSkeleton: TStatementSkeletonExtractor = (
  statement,
  extractionContext,
) => {
  if (!ts.isImportDeclaration(statement)) return null;
  const moduleSpecifierLiteral = ts.isStringLiteral(statement.moduleSpecifier)
    ? statement.moduleSpecifier.text
    : '';
  if (moduleSpecifierLiteral.startsWith('@floripa-dignidade/')) {
    extractionContext.internalImportsAccumulator.push(moduleSpecifierLiteral);
  }
  return statement.getText(extractionContext.sourceFile);
};

export const ExtractTypeDeclarationSkeleton: TStatementSkeletonExtractor = (
  statement,
  extractionContext,
) => {
  if (!ts.isInterfaceDeclaration(statement) && !ts.isTypeAliasDeclaration(statement)) return null;
  const fullTextLiteral = statement.getText(extractionContext.sourceFile);
  if (hasExportModifierBoolean(statement)) {
    const firstLineLiteral = fullTextLiteral.split(/\r?\n/)[0] ?? '';
    extractionContext.exportsAccumulator.push({
      symbolNameLiteral: statement.name.text,
      symbolCategoryLiteral: ts.isInterfaceDeclaration(statement) ? 'INTERFACE' : 'TYPE_ALIAS',
      signatureLiteral: firstLineLiteral.slice(0, 240),
    });
  }
  return fullTextLiteral;
};

export const ExtractFunctionDeclarationSkeleton: TStatementSkeletonExtractor = (
  statement,
  extractionContext,
) => {
  if (!ts.isFunctionDeclaration(statement)) return null;
  const { sourceFile, exportsAccumulator } = extractionContext;
  const symbolNameLiteral = statement.name?.text ?? 'defaultExportFunction';
  const signatureOnlyLiteral = statement.body
    ? elideBodySegmentLiteral(
        sourceFile.text.slice(statement.getStart(sourceFile), statement.body.getStart(sourceFile)),
        statement.body,
        sourceFile,
      )
    : statement.getText(sourceFile);

  if (hasExportModifierBoolean(statement)) {
    const isNextRouteExportBoolean = NEXTJS_ROUTE_EXPORT_NAMES_SET.has(symbolNameLiteral);
    exportsAccumulator.push({
      symbolNameLiteral,
      symbolCategoryLiteral: isNextRouteExportBoolean ? 'NEXTJS_ROUTE_EXPORT' : 'FUNCTION_OR_HOOK',
      signatureLiteral: signatureOnlyLiteral.slice(0, 240),
    });
  }
  return signatureOnlyLiteral;
};

export const ExtractVariableStatementSkeleton: TStatementSkeletonExtractor = (
  statement,
  extractionContext,
) => {
  if (!ts.isVariableStatement(statement)) return null;
  const declarationsCollection = statement.declarationList.declarations;
  const isSingleDeclarationBoolean = declarationsCollection.length === 1;
  const isExportedBoolean = hasExportModifierBoolean(statement);
  const declarationPrefixLiteral = resolveDeclarationPrefixLiteral(statement, isExportedBoolean);
  const segmentsCollection: string[] = [];

  for (const declaration of declarationsCollection) {
    const extractedLiteral = extractSingleVariableDeclaratorSkeleton(
      statement,
      declaration,
      declarationPrefixLiteral,
      isSingleDeclarationBoolean,
      isExportedBoolean,
      extractionContext,
    );
    if (extractedLiteral !== null) {
      segmentsCollection.push(extractedLiteral);
    }
  }

  return segmentsCollection.length > 0 ? segmentsCollection.join('\n') : null;
};

export const ExtractClassDeclarationSkeleton: TStatementSkeletonExtractor = (
  statement,
  extractionContext,
) => {
  if (!ts.isClassDeclaration(statement)) return null;
  const { sourceFile, exportsAccumulator } = extractionContext;
  const classNameLiteral = statement.name?.text ?? 'AnonymousClass';

  if (hasExportModifierBoolean(statement)) {
    exportsAccumulator.push({
      symbolNameLiteral: classNameLiteral,
      symbolCategoryLiteral: 'CLASS',
      signatureLiteral: `class ${classNameLiteral}`,
    });
  }
  const headerSliceLiteral = sourceFile.text.slice(
    statement.getStart(sourceFile),
    statement.getStart(sourceFile) + 120,
  );
  const headerPrefixLiteral = headerSliceLiteral.split('{')[0]?.trim() ?? classNameLiteral;
  return `${headerPrefixLiteral} { /* [CLASS_MEMBERS_ELIDED] */ }`;
};

export const ExtractPassthroughExportSkeleton: TStatementSkeletonExtractor = (
  statement,
  extractionContext,
) => statement.getText(extractionContext.sourceFile);
