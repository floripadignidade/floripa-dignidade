/**
 * @file libs/engines/impact-analytics-engine/src/lib/logic/atomic/DetectSocialAnomaly.ts
 * @section Impact Analytics - Holistic Social Anomaly Detector (Atom)
 * @description Átomo encargado de inferir irregularidades sociales cruzando inversión
 * pública, confianza bayesiana, consenso y certidumbre estadística contra los umbrales
 * SSOT de `BAYESIAN_ALGORITHM_CONFIGURATION`, bajo `TraceExecutionTime` y telemetría SRE.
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

import { BAYESIAN_ALGORITHM_CONFIGURATION } from '../../constants/BayesianAlgorithm.config';
import {
  type ISocialAnomalyVerdict,
  SocialAnomalyVerdictSchema,
  type TAnomalySeverity,
} from '../../schemas/SocialAnomalyVerdict.schema';

/**
 * @interface IAnomalyDetectionParameters
 * @description Snapshot inmutable de las métricas requeridas para la inferencia.
 */
export interface IAnomalyDetectionParameters {
  readonly totalExecutedAmountNumeric: number;
  readonly weightedTrustScoreNumeric: number;
  readonly communityConsensusIndexNumeric: number;
  readonly statisticalConfidenceLevelNumeric: number;
  readonly correlationIdentifier?: string;
}

interface IAnomalyVerdictCandidate {
  readonly isAnomalyDetectedBoolean: boolean;
  readonly anomalySeverityLiteral: TAnomalySeverity;
  readonly anomalyProbabilityNumeric: number;
  readonly inferenceReasoningLiteral: string;
}

const ATOM_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'SOCIAL_ANOMALY_DETECTOR_ATOM',
);
const ANOMALY_TRACE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EXECUTE_SOCIAL_ANOMALY_DETECTION',
);
const ANOMALY_COMPLETED_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'ANOMALY_DETECTION_COMPLETED',
);
const ANOMALY_FAULT_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'SOCIAL_ANOMALY_DETECTION_FAULT',
);

const resolveSocialAnomalyVerdictCandidate = (
  parametersSnapshot: IAnomalyDetectionParameters,
): IAnomalyVerdictCandidate => {
  const {
    CRITICAL_SPENDING_THRESHOLD_NUMERIC,
    CRITICAL_TRUST_LIMIT_NUMERIC,
    CRITICAL_CONSENSUS_LIMIT_NUMERIC,
    MINIMUM_RELIABLE_CONFIDENCE_NUMERIC,
    MINIMUM_PARTICIPATION_CONFIDENCE_NUMERIC,
  } = BAYESIAN_ALGORITHM_CONFIGURATION.ANOMALY_THRESHOLDS;

  const isMassiveSpendingBoolean =
    parametersSnapshot.totalExecutedAmountNumeric > CRITICAL_SPENDING_THRESHOLD_NUMERIC;

  if (
    isMassiveSpendingBoolean &&
    parametersSnapshot.weightedTrustScoreNumeric < CRITICAL_TRUST_LIMIT_NUMERIC
  ) {
    return {
      isAnomalyDetectedBoolean: true,
      anomalySeverityLiteral: 'CRITICAL_DISCREPANCY',
      anomalyProbabilityNumeric: 0.95,
      inferenceReasoningLiteral: 'IMPACT_ANALYTICS.ANOMALIES.CRITICAL_DISCREPANCY_REASON',
    };
  }

  if (
    parametersSnapshot.communityConsensusIndexNumeric < CRITICAL_CONSENSUS_LIMIT_NUMERIC &&
    parametersSnapshot.statisticalConfidenceLevelNumeric > MINIMUM_RELIABLE_CONFIDENCE_NUMERIC
  ) {
    return {
      isAnomalyDetectedBoolean: true,
      anomalySeverityLiteral: 'HIGH_POLARIZATION',
      anomalyProbabilityNumeric: 0.8,
      inferenceReasoningLiteral: 'IMPACT_ANALYTICS.ANOMALIES.HIGH_POLARIZATION_REASON',
    };
  }

  if (
    isMassiveSpendingBoolean &&
    parametersSnapshot.statisticalConfidenceLevelNumeric < MINIMUM_PARTICIPATION_CONFIDENCE_NUMERIC
  ) {
    return {
      isAnomalyDetectedBoolean: true,
      anomalySeverityLiteral: 'LOW_PARTICIPATION',
      anomalyProbabilityNumeric: 0.7,
      inferenceReasoningLiteral: 'IMPACT_ANALYTICS.ANOMALIES.LOW_PARTICIPATION_REASON',
    };
  }

  return {
    isAnomalyDetectedBoolean: false,
    anomalySeverityLiteral: 'NOMINAL_HEALTH',
    anomalyProbabilityNumeric: 0,
    inferenceReasoningLiteral: 'IMPACT_ANALYTICS.ANOMALIES.NOMINAL_HEALTH_REASON',
  };
};

/**
 * Ejecuta la detección multidimensional de anomalías sociales con veredicto justificado.
 *
 * @param parameters - Métricas de ejecución financiera y percepción ciudadana.
 * @returns {Promise<ISocialAnomalyVerdict>} Veredicto validado, inmutable y sellado.
 * @throws {InternalSystemException} Si falla la validación estructural del veredicto.
 */
export const DetectSocialAnomaly = async (
  parameters: IAnomalyDetectionParameters,
): Promise<ISocialAnomalyVerdict> => {
  const correlationIdentifier: CorrelationIdentifier = ResolveCorrelationIdentifier(
    parameters?.correlationIdentifier,
  );

  return await TraceExecutionTime(
    ATOM_IDENTIFIER,
    ANOMALY_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<ISocialAnomalyVerdict> => {
      try {
        const finalVerdictSnapshot = Object.freeze(
          SocialAnomalyVerdictSchema.parse({
            ...resolveSocialAnomalyVerdictCandidate(parameters),
            algorithmVersionLiteral: 'HOLISTIC_SRE_V1.0',
          }),
        );

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: finalVerdictSnapshot.isAnomalyDetectedBoolean ? 'WARNING' : 'INFO',
          moduleIdentifierLiteral: ATOM_IDENTIFIER,
          operationCodeLiteral: ANOMALY_COMPLETED_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: `Detección finalizada. Anomalía: [${finalVerdictSnapshot.isAnomalyDetectedBoolean}]. Severidad: [${finalVerdictSnapshot.anomalySeverityLiteral}].`,
          semanticIntentTag: 'SOCIAL_ANOMALY_INFERENCE',
          contextMetadataSnapshot: Object.freeze({
            amountNumeric: parameters.totalExecutedAmountNumeric,
            probabilityNumeric: finalVerdictSnapshot.anomalyProbabilityNumeric,
            anomalySeverityLiteral: finalVerdictSnapshot.anomalySeverityLiteral,
          }),
        });

        return finalVerdictSnapshot;
      } catch (caughtExecutionError: unknown) {
        if (caughtExecutionError instanceof GlobalBaseException) {
          throw caughtExecutionError;
        }

        const errorDescriptionLiteral =
          caughtExecutionError instanceof Error
            ? caughtExecutionError.message
            : String(caughtExecutionError);

        const normalizedException = new InternalSystemException(
          'FALLO_EN_DETECCION_DE_ANOMALIAS_SOCIALES_SRE',
          Object.freeze({ originalErrorLiteral: errorDescriptionLiteral, correlationIdentifier }),
        );

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'CRITICAL',
          moduleIdentifierLiteral: ATOM_IDENTIFIER,
          operationCodeLiteral: ANOMALY_FAULT_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral:
            'Fallo crítico durante la inferencia multidimensional de anomalías sociales.',
          semanticIntentTag: 'SOCIAL_ANOMALY_DETECTION_FAULT',
          contextMetadataSnapshot: Object.freeze({
            errorTraceLiteral: errorDescriptionLiteral,
            operationalErrorCodeLiteral: normalizedException.operationalErrorCodeLiteral,
          }),
        });

        ReportForensicException(normalizedException, correlationIdentifier);
        throw normalizedException;
      }
    },
  );
};
