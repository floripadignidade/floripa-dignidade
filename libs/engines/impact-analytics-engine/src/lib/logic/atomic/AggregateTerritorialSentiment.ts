/**
 * @file libs/engines/impact-analytics-engine/src/lib/logic/atomic/AggregateTerritorialSentiment.ts
 * @section Impact Analytics - Territorial Sentiment Aggregator (Atom)
 * @description Átomo encargado de validar, agrupar y ponderar evaluaciones ciudadanas
 * por territorio. Consolida clústeres estadísticos reutilizando `CalculateCommunityConsensus`
 * y `MapEvaluationAuthorityWeight` bajo `TraceExecutionTime` y telemetría SRE.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Exactitud y Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import {
  GlobalBaseException,
  InternalSystemException,
  ValidationException,
} from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ReportForensicException,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { BAYESIAN_ALGORITHM_CONFIGURATION } from '../../constants/BayesianAlgorithm.config';
import { EvaluationInputSchema, type IEvaluationInput } from '../../schemas/EvaluationInput.schema';
import { CalculateCommunityConsensus } from './CalculateCommunityConsensus';
import { MapEvaluationAuthorityWeight } from './MapEvaluationAuthorityWeight';

const AGGREGATOR_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'TERRITORIAL_SENTIMENT_AGGREGATOR',
);
const CLUSTERING_TRACE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EXECUTE_GEOGRAPHIC_CLUSTERING_TRANSACTION',
);
const AGGREGATION_NOMINAL_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'GEOGRAPHIC_AGGREGATION_NOMINAL',
);
const AGGREGATION_FAULT_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'GEOGRAPHIC_AGGREGATION_FAULT',
);

const DEFAULT_TERRITORY_KEY_LITERAL = 'FLORIANOPOLIS_GLOBAL';
const EvaluationInputsArraySchema = z.array(EvaluationInputSchema).readonly();

export interface ITerritorialClusterResult {
  readonly territoryIdentifierLiteral: string;
  readonly aggregatedTrustScoreNumeric: number;
  readonly totalInteractionQuantity: number;
  readonly communityConsensusIndexNumeric: number;
}

interface ITerritorialAccumulator {
  weightedTrustScoreSumAccumulator: number;
  totalAuthorityWeightAccumulator: number;
  totalInteractionQuantity: number;
}

const clampUnitIntervalNumeric = (candidateNumeric: number): number =>
  Math.min(1, Math.max(0, candidateNumeric));

const normalizeTerritoryKeyLiteral = (rawContextLiteral: string | undefined): string => {
  const trimmedContextLiteral = rawContextLiteral?.trim() ?? '';
  return trimmedContextLiteral.length > 0
    ? trimmedContextLiteral.toUpperCase()
    : DEFAULT_TERRITORY_KEY_LITERAL;
};

const accumulateTerritorialPulses = (
  evaluationInputsCollection: readonly IEvaluationInput[],
): ReadonlyMap<string, ITerritorialAccumulator> => {
  const territorialAccumulationMap = new Map<string, ITerritorialAccumulator>();

  for (const evaluationItemSnapshot of evaluationInputsCollection) {
    const territoryKeyLiteral = normalizeTerritoryKeyLiteral(
      evaluationItemSnapshot.territorialContextLiteral,
    );
    const currentAccumulator = territorialAccumulationMap.get(territoryKeyLiteral) ?? {
      weightedTrustScoreSumAccumulator: 0,
      totalAuthorityWeightAccumulator: 0,
      totalInteractionQuantity: 0,
    };

    const interactionAuthorityWeightNumeric = MapEvaluationAuthorityWeight(
      evaluationItemSnapshot.evaluatorIdentityIdentifier,
      evaluationItemSnapshot.identityTrustWeightScoreNumeric,
    );

    currentAccumulator.weightedTrustScoreSumAccumulator +=
      evaluationItemSnapshot.quantitativeTrustScoreNumeric * interactionAuthorityWeightNumeric;
    currentAccumulator.totalAuthorityWeightAccumulator += interactionAuthorityWeightNumeric;
    currentAccumulator.totalInteractionQuantity += 1;
    territorialAccumulationMap.set(territoryKeyLiteral, currentAccumulator);
  }

  return territorialAccumulationMap;
};

const buildTerritorialClustersCollection = (
  territorialAccumulationMap: ReadonlyMap<string, ITerritorialAccumulator>,
): ITerritorialClusterResult[] => {
  const territorialResultsCollection: ITerritorialClusterResult[] = [];
  const neutralScoreNumeric = BAYESIAN_ALGORITHM_CONFIGURATION.SYSTEM_GLOBAL_MEAN_SCORE_NUMERIC;

  territorialAccumulationMap.forEach((accumulatorSnapshot, territoryIdentifierLiteral) => {
    const rawTrustScoreNumeric =
      accumulatorSnapshot.totalAuthorityWeightAccumulator > 0
        ? accumulatorSnapshot.weightedTrustScoreSumAccumulator /
          accumulatorSnapshot.totalAuthorityWeightAccumulator
        : neutralScoreNumeric;

    const aggregatedTrustScoreNumeric = clampUnitIntervalNumeric(rawTrustScoreNumeric);
    const communityConsensusIndexNumeric = clampUnitIntervalNumeric(
      CalculateCommunityConsensus(aggregatedTrustScoreNumeric),
    );

    territorialResultsCollection.push(
      Object.freeze({
        territoryIdentifierLiteral,
        aggregatedTrustScoreNumeric,
        totalInteractionQuantity: accumulatorSnapshot.totalInteractionQuantity,
        communityConsensusIndexNumeric,
      }),
    );
  });

  return territorialResultsCollection;
};

/**
 * Agrupa y pondera una colección de evaluaciones ciudadanas según su contexto territorial.
 *
 * @param evaluationInputsCollection - Colección inmutable de pulsos de evaluación validados.
 * @param correlationIdentifierFallback - Identificador UUID v4 opcional de trazabilidad SRE.
 * @returns {Promise<ITerritorialClusterResult[]>} Colección de clústeres territoriales sellados.
 * @throws {ValidationException} Si la colección de entrada incumple `EvaluationInputSchema`.
 * @throws {GlobalBaseException} Si ocurre un fallo inesperado durante la agregación.
 */
export const AggregateTerritorialSentiment = async (
  evaluationInputsCollection: readonly IEvaluationInput[],
  correlationIdentifierFallback?: string,
): Promise<ITerritorialClusterResult[]> => {
  const correlationIdentifier: CorrelationIdentifier = ResolveCorrelationIdentifier(
    correlationIdentifierFallback,
  );

  return await TraceExecutionTime(
    AGGREGATOR_MODULE_IDENTIFIER,
    CLUSTERING_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<ITerritorialClusterResult[]> => {
      const inputValidationResult = EvaluationInputsArraySchema.safeParse(
        evaluationInputsCollection,
      );

      if (!inputValidationResult.success) {
        const validationException = new ValidationException(
          'TERRITORIAL_EVALUATION_INPUTS_INVALID',
          Object.freeze({
            validationIssuesCollection: inputValidationResult.error.flatten(),
            correlationIdentifier,
          }),
        );
        ReportForensicException(validationException, correlationIdentifier);
        throw validationException;
      }

      try {
        const territorialAccumulationMap = accumulateTerritorialPulses(inputValidationResult.data);
        const territorialResultsCollection = buildTerritorialClustersCollection(
          territorialAccumulationMap,
        );

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: AGGREGATOR_MODULE_IDENTIFIER,
          operationCodeLiteral: AGGREGATION_NOMINAL_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: 'Agregación territorial de sentimiento ciudadano completada.',
          semanticIntentTag: 'TERRITORIAL_SENTIMENT_AGGREGATION',
          contextMetadataSnapshot: Object.freeze({
            detectedTerritoriesQuantity: territorialResultsCollection.length,
            totalInputsProcessedQuantity: inputValidationResult.data.length,
          }),
        });

        return territorialResultsCollection;
      } catch (caughtExecutionError: unknown) {
        if (caughtExecutionError instanceof GlobalBaseException) {
          throw caughtExecutionError;
        }

        const normalizedException = new InternalSystemException(
          'TERRITORIAL_SENTIMENT_AGGREGATION_FAULT',
          Object.freeze({
            originalErrorLiteral:
              caughtExecutionError instanceof Error
                ? caughtExecutionError.message
                : String(caughtExecutionError),
            correlationIdentifier,
          }),
        );

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'CRITICAL',
          moduleIdentifierLiteral: AGGREGATOR_MODULE_IDENTIFIER,
          operationCodeLiteral: AGGREGATION_FAULT_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral:
            'Fallo crítico durante la agregación territorial de sentimiento ciudadano.',
          semanticIntentTag: 'TERRITORIAL_AGGREGATION_FAULT',
          contextMetadataSnapshot: Object.freeze({
            operationalErrorCodeLiteral: normalizedException.operationalErrorCodeLiteral,
          }),
        });

        ReportForensicException(normalizedException, correlationIdentifier);
        throw normalizedException;
      }
    },
  );
};
