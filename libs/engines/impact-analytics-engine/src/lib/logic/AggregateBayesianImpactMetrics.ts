/**
 * @file libs/engines/impact-analytics-engine/src/lib/logic/AggregateBayesianImpactMetrics.ts
 * @section Impact Analytics - Bayesian Metrics Aggregator (Orchestrator)
 * @description Orquestador encargado de transformar evaluaciones ciudadanas en
 * indicadores bayesianos de aceptación popular inmutables y trazables bajo `TelemetrySignalSchema`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad y Precisión).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { GlobalBaseException, InternalSystemException } from '@floripa-dignidade/exceptions';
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

import { BAYESIAN_ALGORITHM_CONFIGURATION } from '../constants/BayesianAlgorithm.config';
import type { IEvaluationInput } from '../schemas/EvaluationInput.schema';
import type {
  EvaluatedEntityIdentifier,
  IPopularAcceptanceIndicator,
} from '../schemas/PopularAcceptanceIndicator.schema';
import { AccumulatePulseMetrics } from './atomic/AccumulatePulseMetrics';
import { AssemblePopularAcceptanceIndicator } from './atomic/AssemblePopularAcceptanceIndicator';
import { CalculateWeightedBayesianScore } from './atomic/CalculateWeightedBayesianScore';

const IMPACT_ORCHESTRATOR_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'IMPACT_ANALYTICS_CORE_ENGINE',
);
const AGGREGATION_TRACE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EXECUTE_STATISTICAL_AGGREGATION_PIPELINE',
);
const INDICATOR_GENERATED_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'IMPACT_INDICATOR_GENERATED',
);
const AGGREGATION_FAULT_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'BAYESIAN_AGGREGATION_FAULT',
);

const handleUnexpectedAggregationFailureAction = (
  caughtExecutionError: unknown,
  evaluatedEntityIdentifierLiteral: EvaluatedEntityIdentifier,
  correlationIdentifier: CorrelationIdentifier,
): InternalSystemException => {
  const errorDescriptionLiteral =
    caughtExecutionError instanceof Error
      ? caughtExecutionError.message
      : String(caughtExecutionError);

  const normalizedException = new InternalSystemException(
    'FALLO_EN_PROCESAMIENTO_ESTADISTICO_SRE',
    Object.freeze({
      originalErrorLiteral: errorDescriptionLiteral,
      targetEntityIdentifierLiteral: evaluatedEntityIdentifierLiteral,
      correlationIdentifier,
    }),
  );

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'CRITICAL',
    moduleIdentifierLiteral: IMPACT_ORCHESTRATOR_IDENTIFIER,
    operationCodeLiteral: AGGREGATION_FAULT_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral:
      'Fallo crítico durante la agregación estadística bayesiana de impacto social.',
    semanticIntentTag: 'IMPACT_ENGINE_FAULT',
    contextMetadataSnapshot: Object.freeze({
      targetEntityIdentifierLiteral: evaluatedEntityIdentifierLiteral,
      operationalErrorCodeLiteral: normalizedException.operationalErrorCodeLiteral,
      errorTraceLiteral: errorDescriptionLiteral,
    }),
  });

  ReportForensicException(normalizedException, correlationIdentifier);
  return normalizedException;
};

/**
 * Procesa un conjunto de evaluaciones ciudadanas para generar el indicador bayesiano
 * de aceptación popular con trazabilidad forense completa.
 *
 * @param evaluatedEntityIdentifierLiteral - Identificador nominal de la entidad auditada.
 * @param evaluationPulsesCollection - Colección agnóstica de pulsos de interacción.
 * @param correlationIdentifierFallback - Identificador UUID v4 opcional para trazabilidad.
 * @returns {Promise<IPopularAcceptanceIndicator>} Indicador validado, auditado e inmutable.
 * @throws {GlobalBaseException} Si los parámetros o el procesamiento incumplen el contrato.
 */
export const AggregateBayesianImpactMetrics = async (
  evaluatedEntityIdentifierLiteral: EvaluatedEntityIdentifier,
  evaluationPulsesCollection: readonly IEvaluationInput[],
  correlationIdentifierFallback?: string,
): Promise<IPopularAcceptanceIndicator> => {
  const correlationIdentifier: CorrelationIdentifier = ResolveCorrelationIdentifier(
    correlationIdentifierFallback,
  );

  return await TraceExecutionTime(
    IMPACT_ORCHESTRATOR_IDENTIFIER,
    AGGREGATION_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<IPopularAcceptanceIndicator> => {
      try {
        const {
          weightedTrustScoreSumAccumulator,
          totalTrustWeightAccumulator,
          distributionMetadata,
        } = AccumulatePulseMetrics(evaluationPulsesCollection);

        const calculatedWeightedTrustScoreNumeric = CalculateWeightedBayesianScore({
          currentEntityWeightedSum: weightedTrustScoreSumAccumulator,
          currentEntityTotalWeight: totalTrustWeightAccumulator,
          globalSystemMeanScore: BAYESIAN_ALGORITHM_CONFIGURATION.SYSTEM_GLOBAL_MEAN_SCORE_NUMERIC,
          confidenceThresholdConstant:
            BAYESIAN_ALGORITHM_CONFIGURATION.CONFIDENCE_THRESHOLD_WEIGHT_QUANTITY,
        });

        const sealedIndicatorSnapshot = AssemblePopularAcceptanceIndicator(
          {
            targetEntityIdentifier: evaluatedEntityIdentifierLiteral,
            weightedTrustScoreNumeric: calculatedWeightedTrustScoreNumeric,
            totalTrustWeightAccumulator,
            participantQuantity: evaluationPulsesCollection.length,
            distributionMetadata,
          },
          correlationIdentifier,
        );

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: IMPACT_ORCHESTRATOR_IDENTIFIER,
          operationCodeLiteral: INDICATOR_GENERATED_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: 'Indicador bayesiano de aceptación popular generado nominalmente.',
          semanticIntentTag: 'DATA_DRIVEN_IMPACT_CALCULATION',
          contextMetadataSnapshot: Object.freeze({
            targetEntity: evaluatedEntityIdentifierLiteral,
            finalScoreNumeric: calculatedWeightedTrustScoreNumeric,
            confidenceLevelNumeric: sealedIndicatorSnapshot.statisticalConfidenceLevelNumeric,
          }),
        });

        return sealedIndicatorSnapshot;
      } catch (caughtExecutionError: unknown) {
        if (caughtExecutionError instanceof GlobalBaseException) {
          throw caughtExecutionError;
        }

        throw handleUnexpectedAggregationFailureAction(
          caughtExecutionError,
          evaluatedEntityIdentifierLiteral,
          correlationIdentifier,
        );
      }
    },
  );
};
