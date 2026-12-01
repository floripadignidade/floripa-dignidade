/**
 * @file libs/engines/context-snapshot-engine/src/lib/BuildGranularContextSnapshot.ts
 * @section Context Snapshot Engine - Granular Hydration Orchestrator (Master)
 * @description Orquestador maestro encargado de construir un snapshot granular de
 * hidratación en 4 capas (Cápsula Bitácora + Topología Nx + Esqueleto AST TS/Auxiliar +
 * Foco Quirúrgico), aplicando escudo anti-secretos, presupuesto de tokens y telemetría SRE.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 e ISO/IEC 42010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  GlobalBaseException,
  InternalSystemException,
  ValidationException,
} from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ReportForensicException,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { CreateNodeContextEnvironmentAdapter } from './adapters/NodeContextEnvironmentAdapter';
import { ReadVerboseJournalEntries } from './journal/VerboseJournalManager';
import {
  BuildJournalCapsuleTextLiteral,
  BuildTopologySummaryText,
  RenderPayloadByOutputFormat,
  ResolveEffectiveTokenBudgetQuantity,
} from './pipeline/AssembleSnapshotPayload';
import { BuildNxImpactGraph } from './pipeline/BuildNxImpactGraph';
import { ClassifyAndBuildSnapshotCandidates } from './pipeline/ClassifyAndBuildSnapshotCandidates';
import { DiscoverMonorepoFiles } from './pipeline/DiscoverMonorepoFiles';
import {
  EstimateTokenCountQuantity,
  PrioritizeAndPackWithinBudget,
} from './pipeline/PrioritizeAndPackWithinBudget';
import type { IContextEnvironmentPort } from './ports/ContextEnvironmentPort';
import {
  ContextSnapshotArtifactSchema,
  ContextSnapshotRequestSchema,
  type IContextSnapshotArtifact,
  type IContextSnapshotRequest,
  type IContextSnapshotRequestInput,
} from './schemas/ContextSnapshot.schema';

const ENGINE_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('CONTEXT_SNAPSHOT_ENGINE');
const BUILD_TRACE_CODE = OperationCodeSchema.parse('BUILD_GRANULAR_CONTEXT_SNAPSHOT');
const BUILD_SUCCESS_CODE = OperationCodeSchema.parse('GRANULAR_CONTEXT_SNAPSHOT_BUILT');

const normalizeAndReportBuildError = (
  caughtExecutionError: unknown,
  correlationIdentifier: CorrelationIdentifier,
): GlobalBaseException => {
  if (caughtExecutionError instanceof GlobalBaseException) {
    return caughtExecutionError;
  }

  const normalizedException = new InternalSystemException('CONTEXT_SNAPSHOT_GENERATION_COLLAPSE', {
    originalErrorLiteral:
      caughtExecutionError instanceof Error
        ? caughtExecutionError.message
        : String(caughtExecutionError),
    correlationIdentifier,
  });

  ReportForensicException(normalizedException, correlationIdentifier);
  return normalizedException;
};

const executeSnapshotPipelineAction = async (
  rawRequestSnapshot: IContextSnapshotRequestInput,
  validatedRequest: IContextSnapshotRequest,
  environmentPort: IContextEnvironmentPort,
  correlationIdentifier: CorrelationIdentifier,
): Promise<IContextSnapshotArtifact> => {
  const [
    gitContext,
    nxDependenciesMap,
    nxWorkspaceRootsMap,
    discoveredFilesCollection,
    journalEntriesCollection,
  ] = await Promise.all([
    environmentPort.readGitContextAction(),
    environmentPort.readNxDependenciesMapAction(),
    environmentPort.readNxWorkspaceRootsMapAction
      ? environmentPort.readNxWorkspaceRootsMapAction()
      : Promise.resolve(undefined),
    DiscoverMonorepoFiles(
      environmentPort.workspaceRootAbsolutePathLiteral,
      environmentPort.fileSystemPort,
    ),
    ReadVerboseJournalEntries(
      environmentPort.workspaceRootAbsolutePathLiteral,
      environmentPort.fileSystemPort,
    ),
  ]);

  const impactGraphResult = BuildNxImpactGraph({
    discoveredFilesCollection,
    focusTargetsCollection: validatedRequest.focusTargetsCollection,
    gitAffectedPathsCollection: gitContext.dirtyAndAffectedPathsCollection,
    isGitAffectedIncludedBoolean: validatedRequest.isGitAffectedIncludedBoolean,
    nxDependenciesMap,
    ...(nxWorkspaceRootsMap !== undefined && { nxWorkspaceRootsMap }),
    dependencyDepthQuantity: validatedRequest.dependencyDepthQuantity,
  });

  const classifiedCandidates = await ClassifyAndBuildSnapshotCandidates({
    discoveredFilesCollection,
    fullSourcePathsSet: impactGraphResult.fullSourcePathsSet,
    snapshotModeLiteral: validatedRequest.snapshotModeLiteral,
    isDocumentationIncludedBoolean: validatedRequest.isDocumentationIncludedBoolean,
    fileSystemPort: environmentPort.fileSystemPort,
  });

  const journalCapsuleTextLiteral = BuildJournalCapsuleTextLiteral(
    journalEntriesCollection,
    validatedRequest,
  );
  const executiveReportsSummaryLiteral =
    classifiedCandidates.reportSummaryLinesCollection.length > 0
      ? classifiedCandidates.reportSummaryLinesCollection.join('\n')
      : '- Sin reportes en `reports/`.';
  const topologyAndGraphTextLiteral = BuildTopologySummaryText(
    discoveredFilesCollection,
    nxDependenciesMap,
  );

  const layerZeroTokensQuantity = EstimateTokenCountQuantity(
    `${journalCapsuleTextLiteral}\n${executiveReportsSummaryLiteral}`,
  );
  const layerOneTokensQuantity = EstimateTokenCountQuantity(topologyAndGraphTextLiteral);
  const effectiveTokenBudgetQuantity = ResolveEffectiveTokenBudgetQuantity(
    rawRequestSnapshot,
    validatedRequest,
  );

  const budgetResult = PrioritizeAndPackWithinBudget({
    maximumTokenBudgetQuantity: effectiveTokenBudgetQuantity,
    fixedHeaderTokensQuantity: layerZeroTokensQuantity + layerOneTokensQuantity,
    fullSourceCandidatesCollection: classifiedCandidates.fullSourceCandidatesCollection,
    skeletonCandidatesCollection: classifiedCandidates.skeletonCandidatesCollection,
  });

  const totalEstimatedTokensQuantity =
    layerZeroTokensQuantity +
    layerOneTokensQuantity +
    budgetResult.layerTwoSkeletonTokensQuantity +
    budgetResult.layerThreeFullSourceTokensQuantity;

  const renderedTextPayloadLiteral = RenderPayloadByOutputFormat({
    validatedRequest,
    gitContext,
    journalCapsuleTextLiteral,
    executiveReportsSummaryLiteral,
    topologyAndGraphTextLiteral,
    budgetResult,
    totalEstimatedTokensQuantity,
    effectiveTokenBudgetQuantity,
  });

  const artifactSnapshot = ContextSnapshotArtifactSchema.parse({
    artifactIdentifier: globalThis.crypto.randomUUID(),
    correlationIdentifier,
    generatedAtTimestampISO: new Date().toISOString(),
    snapshotModeLiteral: validatedRequest.snapshotModeLiteral,
    gitBranchLiteral: gitContext.branchNameLiteral,
    gitCommitShaLiteral: gitContext.commitShaLiteral,
    dirtyFilesCollection: gitContext.dirtyAndAffectedPathsCollection,
    tokenBudgetSummary: {
      maximumTokenBudgetQuantity: effectiveTokenBudgetQuantity,
      totalEstimatedTokensQuantity,
      layerZeroTokensQuantity,
      layerOneTokensQuantity,
      layerTwoSkeletonTokensQuantity: budgetResult.layerTwoSkeletonTokensQuantity,
      layerThreeFullSourceTokensQuantity: budgetResult.layerThreeFullSourceTokensQuantity,
      wasBudgetTruncatedBoolean: budgetResult.wasBudgetTruncatedBoolean,
      redactedSecretsCountQuantity: classifiedCandidates.redactedSecretsCountQuantity,
    },
    includedFullSourcePathsCollection: budgetResult.packedFullSourcesCollection.map(
      (item) => item.relativePathLiteral,
    ),
    includedSkeletonPathsCollection: budgetResult.packedSkeletonsCollection.map(
      (item) => item.relativePathLiteral,
    ),
    omittedDueToBudgetPathsCollection: budgetResult.omittedPathsCollection,
    skeletonEntriesCollection: budgetResult.packedSkeletonsCollection,
    fullSourceFilesCollection: budgetResult.packedFullSourcesCollection,
    renderedTextPayloadLiteral,
  });

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'INFO',
    moduleIdentifierLiteral: ENGINE_MODULE_IDENTIFIER,
    operationCodeLiteral: BUILD_SUCCESS_CODE,
    correlationIdentifier,
    messageContentLiteral: `Snapshot granular construido (~${totalEstimatedTokensQuantity} tokens).`,
    semanticIntentTag: 'CONTEXT_SNAPSHOT_GENERATED',
    contextMetadataSnapshot: Object.freeze({
      snapshotModeLiteral: validatedRequest.snapshotModeLiteral,
      totalEstimatedTokensQuantity,
      fullSourcesCountQuantity: budgetResult.packedFullSourcesCollection.length,
      skeletonsCountQuantity: budgetResult.packedSkeletonsCollection.length,
      redactedSecretsCountQuantity: classifiedCandidates.redactedSecretsCountQuantity,
    }),
  });

  return Object.freeze(artifactSnapshot);
};

/**
 * Construye un Snapshot Granular de Hidratación y Contexto certificado por Zod.
 * Reutilizable tanto desde CLI como programáticamente desde motores de análisis.
 *
 * @param rawRequestSnapshot - Configuración de modo, foco, formato y presupuesto de tokens.
 * @param environmentPort - Puerto de acceso a FileSystem, Git y Grafo Nx (inyectable en tests).
 * @returns {Promise<IContextSnapshotArtifact>} Snapshot certificado e inmutable de 4 capas.
 * @throws {ValidationException} Si la solicitud incumple `ContextSnapshotRequestSchema`.
 * @throws {InternalSystemException} Si ocurre un fallo de lectura o construcción del artefacto.
 */
export const BuildGranularContextSnapshot = async (
  rawRequestSnapshot: IContextSnapshotRequestInput = {},
  environmentPort: IContextEnvironmentPort = CreateNodeContextEnvironmentAdapter(),
): Promise<IContextSnapshotArtifact> => {
  const requestValidationResult = ContextSnapshotRequestSchema.safeParse(rawRequestSnapshot);
  const correlationIdentifier = ResolveCorrelationIdentifier(
    requestValidationResult.success
      ? requestValidationResult.data.correlationIdentifier
      : undefined,
  );

  if (!requestValidationResult.success) {
    const validationException = new ValidationException('INVALID_CONTEXT_SNAPSHOT_REQUEST', {
      validationIssuesCollection: requestValidationResult.error.flatten(),
      correlationIdentifier,
    });
    ReportForensicException(validationException, correlationIdentifier);
    throw validationException;
  }

  return await TraceExecutionTime(
    ENGINE_MODULE_IDENTIFIER,
    BUILD_TRACE_CODE,
    correlationIdentifier,
    async (): Promise<IContextSnapshotArtifact> => {
      try {
        return await executeSnapshotPipelineAction(
          rawRequestSnapshot,
          requestValidationResult.data,
          environmentPort,
          correlationIdentifier,
        );
      } catch (caughtExecutionError: unknown) {
        throw normalizeAndReportBuildError(caughtExecutionError, correlationIdentifier);
      }
    },
  );
};
