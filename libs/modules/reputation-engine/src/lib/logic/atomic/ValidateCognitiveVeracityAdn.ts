/**
 * @file libs/modules/reputation-engine/src/lib/logic/atomic/ValidateCognitiveVeracityAdn.ts
 * @section Reputation Logic - Cognitive Veracity Contract Validator (Atom)
 * @description Átomo encargado de extraer respuestas estructuradas desde `IInferenceResponse`
 * (`structuredJsonOutput` o JSON en `observation`) y certificarlas contra
 * `VeracityAnalysisSchema`. Ante desviaciones o respuestas degradadas, activa contingencia
 * hacia revisión manual (`FLAG_FOR_REVIEW`) con telemetría SRE.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 (Confiabilidad y Seguridad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { IInferenceResponse } from '@floripa-dignidade/health-analysis-engine';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

import {
  type IVeracityAnalysis,
  VeracityAnalysisSchema,
} from '../../schemas/VeracityAnalysis.schema';

const VERACITY_VALIDATOR_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'REPUTATION_VERACITY_VALIDATOR',
);
const COGNITIVE_INCONSISTENCY_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'COGNITIVE_CONTRACT_INCONSISTENCY',
);

const MANUAL_REVIEW_CONTINGENCY_VERACITY_FALLBACK: IVeracityAnalysis = Object.freeze(
  VeracityAnalysisSchema.parse({
    veracityConfidenceScoreNumeric: 0.5,
    semanticFlagsCollection: Object.freeze(['LOGICAL_INCONSISTENCY']),
    moderationActionSuggestion: 'FLAG_FOR_REVIEW',
    inferenceReasoningLiteral:
      'Auditoría automática inconsistente; activada contingencia de auditoría manual.',
  }),
);

/**
 * Extrae el payload JSON estructurado desde `metadata.structuredJsonOutput` o `observation`.
 */
export const ExtractStructuredVeracityOutputAction = (
  inferenceResponseSnapshot: IInferenceResponse,
): unknown => {
  const isFaultyProviderBoolean =
    inferenceResponseSnapshot.metadata['isFaultyBoolean'] === true ||
    inferenceResponseSnapshot.confidenceScore === 0;

  if (isFaultyProviderBoolean) {
    return undefined;
  }

  const structuredCandidate = inferenceResponseSnapshot.metadata['structuredJsonOutput'];
  if (typeof structuredCandidate === 'object' && structuredCandidate !== null) {
    return structuredCandidate;
  }

  const normalizedObservationLiteral = inferenceResponseSnapshot.observation
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  if (!normalizedObservationLiteral.startsWith('{')) {
    return undefined;
  }

  try {
    return JSON.parse(normalizedObservationLiteral) as unknown;
  } catch {
    return undefined;
  }
};

/**
 * Valida la respuesta cognitiva contra `VeracityAnalysisSchema` y aplica contingencia
 * hacia revisión humana manual si la salida presenta inconsistencias estructurales.
 */
export const ValidateCognitiveVeracityContract = (
  unvalidatedAuditOutput: unknown,
  correlationIdentifierFallback?: string,
): IVeracityAnalysis => {
  const correlationIdentifier: CorrelationIdentifier = ResolveCorrelationIdentifier(
    correlationIdentifierFallback,
  );
  const veracityValidationResult = VeracityAnalysisSchema.safeParse(unvalidatedAuditOutput);

  if (!veracityValidationResult.success) {
    void EmitTelemetrySignal({
      occurrenceTimestampISO: new Date().toISOString(),
      severityLevelLiteral: 'WARNING',
      moduleIdentifierLiteral: VERACITY_VALIDATOR_MODULE_IDENTIFIER,
      operationCodeLiteral: COGNITIVE_INCONSISTENCY_OPERATION_CODE,
      correlationIdentifier,
      messageContentLiteral:
        'Fallo estructural en la respuesta de la IA. Aplicando contingencia de revisión manual.',
      semanticIntentTag: 'AI_VERACITY_CONTRACT_FALLBACK',
      contextMetadataSnapshot: Object.freeze({
        structuralIssuesCollection: veracityValidationResult.error.flatten(),
        rawPayloadTypeLiteral: typeof unvalidatedAuditOutput,
        fallbackModerationActionLiteral:
          MANUAL_REVIEW_CONTINGENCY_VERACITY_FALLBACK.moderationActionSuggestion,
      }),
    });

    return MANUAL_REVIEW_CONTINGENCY_VERACITY_FALLBACK;
  }

  return Object.freeze(veracityValidationResult.data);
};

/**
 * @deprecated Utilizar canónicamente `ValidateCognitiveVeracityContract`.
 */
export const ValidateCognitiveVeracityAdn = ValidateCognitiveVeracityContract;
