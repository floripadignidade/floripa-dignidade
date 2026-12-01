/**
 * @file libs/modules/reputation-engine/src/lib/logic/atomic/ReportReputationSubmissionOutcome.ts
 * @section Reputation Logic - Submission Outcome Reporter (Atom)
 * @description Átomo encargado de emitir la señal telemétrica localizada de resultado
 * tras la ingesta de reputación conforme a `TelemetrySignalSchema`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Observabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

import { ResolveReputationDictionary } from '../../i18n/ResolveReputationDictionary';
import type { IPublicEvaluationPulse } from '../../schemas/PublicEvaluationPulse.schema';
import type { IVeracityAnalysis } from '../../schemas/VeracityAnalysis.schema';

const ATOM_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'REPUTATION_OUTCOME_REPORTER_ATOM',
);
const INGESTION_NOMINAL_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EVALUATION_INGESTION_NOMINAL',
);

/**
 * Contrato inmutable para la emisión de señales de resultado.
 */
export interface IReportOutcomeParameters {
  readonly validatedPulseSnapshot: IPublicEvaluationPulse;
  readonly veracityAuditMetadata: IVeracityAnalysis | undefined;
  readonly correlationIdentifier: string;
  readonly localeIdentifier?: string;
}

/**
 * Clasifica y despacha de forma no bloqueante el reporte final de la transacción de reputación.
 *
 * @param parametersSnapshot - Pulso validado, auditoría de veracidad, correlación e idioma.
 */
export const ReportReputationSubmissionOutcome = (
  parametersSnapshot: IReportOutcomeParameters,
): void => {
  const { validatedPulseSnapshot, veracityAuditMetadata, correlationIdentifier, localeIdentifier } =
    parametersSnapshot;

  const resolvedCorrelationIdentifier = ResolveCorrelationIdentifier(correlationIdentifier);
  const dictionarySnapshot = ResolveReputationDictionary(localeIdentifier);
  const isRejectionRecommendedBoolean =
    veracityAuditMetadata?.moderationActionSuggestion === 'REJECT';

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: isRejectionRecommendedBoolean ? 'WARNING' : 'INFO',
    moduleIdentifierLiteral: ATOM_MODULE_IDENTIFIER,
    operationCodeLiteral: INGESTION_NOMINAL_OPERATION_CODE,
    correlationIdentifier: resolvedCorrelationIdentifier,
    messageContentLiteral: dictionarySnapshot.logs.SUBMISSION_NOMINAL,
    semanticIntentTag: 'REPUTATION_TRUST_INGESTION',
    contextMetadataSnapshot: Object.freeze({
      targetEntityTypeLiteral: validatedPulseSnapshot.targetEntityType,
      veracityScoreNumeric: veracityAuditMetadata?.veracityConfidenceScoreNumeric ?? 1.0,
      moderationActionLiteral: veracityAuditMetadata?.moderationActionSuggestion ?? 'APPROVE',
    }),
  });
};
