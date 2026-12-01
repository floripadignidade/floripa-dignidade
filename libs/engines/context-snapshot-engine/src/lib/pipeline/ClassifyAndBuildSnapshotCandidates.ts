/**
 * @file libs/engines/context-snapshot-engine/src/lib/pipeline/ClassifyAndBuildSnapshotCandidates.ts
 * @section Context Snapshot Engine - Artifact Classifier & Candidate Builder (Atom)
 * @description Átomo encargado de leer archivos descubiertos mediante `IContextFileSystemPort`,
 * aplicar redacción preventiva de secretos (ISO/IEC 27001 / LGPD) y clasificar cada artefacto
 * en candidatos de Capa 3 (foco completo), Capa 0 (resumen ejecutivo de reportes) o Capa 2
 * (esqueleto AST para TypeScript/TSX o esqueleto estructural directo para SQL/JSON/Markdown).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { createHash } from 'node:crypto';

import type { IContextFileSystemPort } from '../ports/ContextEnvironmentPort';
import type {
  IAstExtractedFileSkeleton,
  TContextSnapshotMode,
} from '../schemas/ContextSnapshot.schema';
import type { IDiscoveredMonorepoFile } from './DiscoverMonorepoFiles';
import { ExtractTypeScriptAstSkeleton } from './ExtractTypeScriptAstSkeleton';
import {
  EstimateTokenCountQuantity,
  type IFullSourceCandidate,
} from './PrioritizeAndPackWithinBudget';
import { RedactSensitiveSecrets } from './RedactSensitiveSecrets';
import { SummarizeAuxiliaryArtifact } from './SummarizeAuxiliaryArtifacts';

/**
 * @interface IClassifySnapshotArtifactsParameters
 * @description Contrato inmutable de entrada para clasificar los archivos descubiertos del monorepo.
 */
export interface IClassifySnapshotArtifactsParameters {
  readonly discoveredFilesCollection: readonly IDiscoveredMonorepoFile[];
  readonly fullSourcePathsSet: ReadonlySet<string>;
  readonly snapshotModeLiteral: TContextSnapshotMode;
  readonly isDocumentationIncludedBoolean: boolean;
  readonly fileSystemPort: IContextFileSystemPort;
}

/**
 * @interface IClassifiedSnapshotCandidatesResult
 * @description Colecciones inmutables de candidatos clasificados y contador de secretos redactados.
 */
export interface IClassifiedSnapshotCandidatesResult {
  readonly fullSourceCandidatesCollection: readonly IFullSourceCandidate[];
  readonly skeletonCandidatesCollection: readonly IAstExtractedFileSkeleton[];
  readonly reportSummaryLinesCollection: readonly string[];
  readonly redactedSecretsCountQuantity: number;
}

interface IMutableClassificationAccumulators {
  readonly fullSourceCandidatesCollection: IFullSourceCandidate[];
  readonly skeletonCandidatesCollection: IAstExtractedFileSkeleton[];
  readonly reportSummaryLinesCollection: string[];
}

const computeLineCountQuantity = (sourceTextLiteral: string): number =>
  sourceTextLiteral.length === 0 ? 0 : sourceTextLiteral.split(/\r?\n/).length;

const buildAuxiliaryFileSkeleton = (
  fileSnapshot: IDiscoveredMonorepoFile,
  sanitizedOriginalContentLiteral: string,
  auxiliarySummaryLiteral: string,
): IAstExtractedFileSkeleton => {
  const contentSha256PrefixLiteral = createHash('sha256')
    .update(sanitizedOriginalContentLiteral, 'utf-8')
    .digest('hex')
    .slice(0, 8);

  return Object.freeze({
    relativePathLiteral: fileSnapshot.relativePathLiteral,
    workspaceIdentifierLiteral: fileSnapshot.workspaceIdentifierLiteral,
    fileSectionSummaryLiteral: `[${fileSnapshot.artifactKindLiteral}]`,
    internalWorkspaceImportsCollection: Object.freeze([]),
    exportedSymbolsCollection: Object.freeze([]),
    skeletonCodeLiteral: auxiliarySummaryLiteral,
    originalLinesQuantity: computeLineCountQuantity(sanitizedOriginalContentLiteral),
    estimatedTokensQuantity: EstimateTokenCountQuantity(auxiliarySummaryLiteral),
    contentSha256PrefixLiteral,
  });
};

const shouldSkipNonFocusedSkeletonBoolean = (
  snapshotModeLiteral: TContextSnapshotMode,
  artifactKindLiteral: IDiscoveredMonorepoFile['artifactKindLiteral'],
  isDocumentationIncludedBoolean: boolean,
): boolean => {
  const isFocusedOnlyModeBoolean =
    snapshotModeLiteral === 'SURGICAL_FOCUS' || snapshotModeLiteral === 'AI_HEALING_MINIMAL';

  if (isFocusedOnlyModeBoolean) {
    return true;
  }

  return artifactKindLiteral === 'DOC_MARKDOWN' && !isDocumentationIncludedBoolean;
};

const classifyNonFocusedArtifactAction = (
  fileSnapshot: IDiscoveredMonorepoFile,
  sanitizedContentLiteral: string,
  snapshotModeLiteral: TContextSnapshotMode,
  isDocumentationIncludedBoolean: boolean,
  accumulators: IMutableClassificationAccumulators,
): void => {
  if (fileSnapshot.artifactKindLiteral === 'REPORT_JSON') {
    const reportSummaryLiteral = SummarizeAuxiliaryArtifact(
      fileSnapshot.relativePathLiteral,
      'REPORT_JSON',
      sanitizedContentLiteral,
    );
    accumulators.reportSummaryLinesCollection.push(
      `- \`${fileSnapshot.relativePathLiteral}\`: ${reportSummaryLiteral}`,
    );
    return;
  }

  if (
    shouldSkipNonFocusedSkeletonBoolean(
      snapshotModeLiteral,
      fileSnapshot.artifactKindLiteral,
      isDocumentationIncludedBoolean,
    )
  ) {
    return;
  }

  if (fileSnapshot.artifactKindLiteral === 'TS_SOURCE') {
    accumulators.skeletonCandidatesCollection.push(
      ExtractTypeScriptAstSkeleton(
        fileSnapshot.relativePathLiteral,
        fileSnapshot.workspaceIdentifierLiteral,
        sanitizedContentLiteral,
      ),
    );
    return;
  }

  const auxiliarySummaryLiteral = SummarizeAuxiliaryArtifact(
    fileSnapshot.relativePathLiteral,
    fileSnapshot.artifactKindLiteral,
    sanitizedContentLiteral,
  );
  accumulators.skeletonCandidatesCollection.push(
    buildAuxiliaryFileSkeleton(fileSnapshot, sanitizedContentLiteral, auxiliarySummaryLiteral),
  );
};

/**
 * Lee, redacta credenciales y clasifica deterministamente los archivos del monorepo
 * en candidatos de código completo (Capa 3), reportes (Capa 0) o esqueletos (Capa 2).
 *
 * @param parametersSnapshot - Archivos descubiertos, foco, modo de snapshot, bandera de docs y puerto FS.
 * @returns {Promise<IClassifiedSnapshotCandidatesResult>} Candidatos sellados y conteo de redacciones.
 */
export const ClassifyAndBuildSnapshotCandidates = async (
  parametersSnapshot: IClassifySnapshotArtifactsParameters,
): Promise<IClassifiedSnapshotCandidatesResult> => {
  const {
    discoveredFilesCollection,
    fullSourcePathsSet,
    snapshotModeLiteral,
    isDocumentationIncludedBoolean,
    fileSystemPort,
  } = parametersSnapshot;

  const accumulators: IMutableClassificationAccumulators = {
    fullSourceCandidatesCollection: [],
    skeletonCandidatesCollection: [],
    reportSummaryLinesCollection: [],
  };
  let redactedSecretsCountQuantity = 0;

  for (const fileSnapshot of discoveredFilesCollection) {
    const rawFileContentLiteral = await fileSystemPort.readUtf8FileAction(
      fileSnapshot.absolutePathLiteral,
    );
    const redactionResult = RedactSensitiveSecrets(rawFileContentLiteral);
    redactedSecretsCountQuantity += redactionResult.redactedMatchesCountQuantity;

    const isFullSourceRequestedBoolean =
      fullSourcePathsSet.has(fileSnapshot.relativePathLiteral) &&
      snapshotModeLiteral !== 'SKELETON_ONLY';

    if (isFullSourceRequestedBoolean) {
      accumulators.fullSourceCandidatesCollection.push(
        Object.freeze({
          relativePathLiteral: fileSnapshot.relativePathLiteral,
          workspaceIdentifierLiteral: fileSnapshot.workspaceIdentifierLiteral,
          contentLiteral: redactionResult.sanitizedContentLiteral,
          estimatedTokensQuantity: EstimateTokenCountQuantity(
            redactionResult.sanitizedContentLiteral,
          ),
        }),
      );
      continue;
    }

    classifyNonFocusedArtifactAction(
      fileSnapshot,
      redactionResult.sanitizedContentLiteral,
      snapshotModeLiteral,
      isDocumentationIncludedBoolean,
      accumulators,
    );
  }

  return Object.freeze({
    fullSourceCandidatesCollection: Object.freeze(accumulators.fullSourceCandidatesCollection),
    skeletonCandidatesCollection: Object.freeze(accumulators.skeletonCandidatesCollection),
    reportSummaryLinesCollection: Object.freeze(accumulators.reportSummaryLinesCollection),
    redactedSecretsCountQuantity,
  });
};
