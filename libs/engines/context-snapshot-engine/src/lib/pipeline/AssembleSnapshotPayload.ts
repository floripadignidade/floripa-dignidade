/**
 * @file libs/engines/context-snapshot-engine/src/lib/pipeline/AssembleSnapshotPayload.ts
 * @section Context Snapshot Engine - Snapshot Assembly & Format Serializer (Atom)
 * @description Construye los bloques textuales de Cápsula de Hidratación (Capa 0),
 * Topología Nx (Capa 1), resuelve el presupuesto efectivo y serializa el artefacto
 * en formato `JSON`, `MARKDOWN` o `TEXT`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Mantenibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { RenderVerboseJournalMarkdown } from '../journal/VerboseJournalManager';
import type { IGitContextSnapshot } from '../ports/ContextEnvironmentPort';
import type {
  IContextSnapshotRequest,
  IContextSnapshotRequestInput,
  IVerboseJournalEntry,
} from '../schemas/ContextSnapshot.schema';
import type { IDiscoveredMonorepoFile } from './DiscoverMonorepoFiles';
import type { IBudgetPackingResult } from './PrioritizeAndPackWithinBudget';
import { RenderContextSnapshotOutput } from './RenderContextSnapshotOutput';

const AI_HEALING_DEFAULT_TOKEN_BUDGET_QUANTITY = 16_000;

export interface IRenderResolvedPayloadParameters {
  readonly validatedRequest: IContextSnapshotRequest;
  readonly gitContext: IGitContextSnapshot;
  readonly journalCapsuleTextLiteral: string;
  readonly executiveReportsSummaryLiteral: string;
  readonly topologyAndGraphTextLiteral: string;
  readonly budgetResult: IBudgetPackingResult;
  readonly totalEstimatedTokensQuantity: number;
  readonly effectiveTokenBudgetQuantity: number;
}

/**
 * Calcula el presupuesto efectivo de tokens aplicando tope de 16k por defecto en `AI_HEALING_MINIMAL`.
 */
export const ResolveEffectiveTokenBudgetQuantity = (
  rawRequestSnapshot: IContextSnapshotRequestInput,
  validatedRequest: IContextSnapshotRequest,
): number => {
  const isAiMinimalDefaultBudgetBoolean =
    validatedRequest.snapshotModeLiteral === 'AI_HEALING_MINIMAL' &&
    rawRequestSnapshot.maximumTokenBudgetQuantity === undefined;

  return isAiMinimalDefaultBudgetBoolean
    ? Math.min(
        validatedRequest.maximumTokenBudgetQuantity,
        AI_HEALING_DEFAULT_TOKEN_BUDGET_QUANTITY,
      )
    : validatedRequest.maximumTokenBudgetQuantity;
};

/**
 * Construye la cápsula textual de bitácora según bandera documental y modo de snapshot.
 */
export const BuildJournalCapsuleTextLiteral = (
  journalEntriesCollection: readonly IVerboseJournalEntry[],
  validatedRequest: IContextSnapshotRequest,
): string => {
  if (!validatedRequest.isDocumentationIncludedBoolean) {
    return '[Documentación y bitácora omitidas por configuración]';
  }

  const retentionCountQuantity =
    validatedRequest.snapshotModeLiteral === 'AI_HEALING_MINIMAL' ? 1 : 3;

  return RenderVerboseJournalMarkdown(journalEntriesCollection.slice(-retentionCountQuantity));
};

/**
 * Construye el resumen de distribución por workspace y grafo de dependencias Nx.
 */
export const BuildTopologySummaryText = (
  discoveredFilesCollection: readonly IDiscoveredMonorepoFile[],
  nxDependenciesMap: ReadonlyMap<string, readonly string[]>,
): string => {
  const workspaceCountsMap = new Map<string, number>();
  for (const fileSnapshot of discoveredFilesCollection) {
    const currentCountQuantity =
      workspaceCountsMap.get(fileSnapshot.workspaceIdentifierLiteral) ?? 0;
    workspaceCountsMap.set(fileSnapshot.workspaceIdentifierLiteral, currentCountQuantity + 1);
  }

  const workspaceLinesCollection = Array.from(workspaceCountsMap.entries())
    .sort(([firstKey], [secondKey]) => firstKey.localeCompare(secondKey))
    .map(
      ([workspaceLiteral, filesCountQuantity]) =>
        `- ${workspaceLiteral}: ${filesCountQuantity} archivos`,
    );

  const graphLinesCollection = Array.from(nxDependenciesMap.entries())
    .sort(([firstKey], [secondKey]) => firstKey.localeCompare(secondKey))
    .filter(([, dependenciesCollection]) => dependenciesCollection.length > 0)
    .map(
      ([projectLiteral, dependenciesCollection]) =>
        `- ${projectLiteral} -> [${dependenciesCollection.join(', ')}]`,
    );

  return [
    `Total archivos indexados (tras limpieza): ${discoveredFilesCollection.length}`,
    '### Distribución por Workspace',
    ...workspaceLinesCollection,
    '',
    '### Grafo de Dependencias Nx',
    ...(graphLinesCollection.length > 0
      ? graphLinesCollection
      : ['- Grafo Nx vacío o sin aristas.']),
  ].join('\n');
};

/**
 * Serializa el snapshot final en `JSON`, `MARKDOWN` o `TEXT`.
 */
export const RenderPayloadByOutputFormat = (
  parametersSnapshot: IRenderResolvedPayloadParameters,
): string => {
  const {
    validatedRequest,
    gitContext,
    journalCapsuleTextLiteral,
    executiveReportsSummaryLiteral,
    topologyAndGraphTextLiteral,
    budgetResult,
    totalEstimatedTokensQuantity,
    effectiveTokenBudgetQuantity,
  } = parametersSnapshot;

  if (validatedRequest.outputFormatLiteral === 'JSON') {
    return JSON.stringify(
      {
        snapshotModeLiteral: validatedRequest.snapshotModeLiteral,
        gitBranchLiteral: gitContext.branchNameLiteral,
        gitCommitShaLiteral: gitContext.commitShaLiteral,
        dirtyFilesCollection: gitContext.dirtyAndAffectedPathsCollection,
        ...(validatedRequest.sessionObjectiveLiteral !== undefined && {
          sessionObjectiveLiteral: validatedRequest.sessionObjectiveLiteral,
        }),
        journalCapsuleTextLiteral,
        executiveReportsSummaryLiteral,
        topologyAndGraphTextLiteral,
        totalEstimatedTokensQuantity,
        maximumTokenBudgetQuantity: effectiveTokenBudgetQuantity,
        skeletonEntriesCollection: budgetResult.packedSkeletonsCollection,
        fullSourceFilesCollection: budgetResult.packedFullSourcesCollection,
        omittedPathsCollection: budgetResult.omittedPathsCollection,
      },
      null,
      2,
    );
  }

  return RenderContextSnapshotOutput({
    outputFormatLiteral: validatedRequest.outputFormatLiteral,
    snapshotModeLiteral: validatedRequest.snapshotModeLiteral,
    gitBranchLiteral: gitContext.branchNameLiteral,
    gitCommitShaLiteral: gitContext.commitShaLiteral,
    dirtyFilesCollection: gitContext.dirtyAndAffectedPathsCollection,
    ...(validatedRequest.sessionObjectiveLiteral !== undefined && {
      sessionObjectiveLiteral: validatedRequest.sessionObjectiveLiteral,
    }),
    journalCapsuleTextLiteral,
    executiveReportsSummaryLiteral,
    topologyAndGraphTextLiteral,
    skeletonsCollection: budgetResult.packedSkeletonsCollection,
    fullSourcesCollection: budgetResult.packedFullSourcesCollection,
    omittedPathsCollection: budgetResult.omittedPathsCollection,
    totalEstimatedTokensQuantity,
    maximumTokenBudgetQuantity: effectiveTokenBudgetQuantity,
  });
};
