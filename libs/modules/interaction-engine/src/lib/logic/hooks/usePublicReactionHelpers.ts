/**
 * @file libs/modules/interaction-engine/src/lib/logic/hooks/usePublicReactionHelpers.ts
 * @section Interaction Logic - Hook Score Normalization & Telemetry Helpers
 * @description Normaliza el coeficiente optimista al intervalo `[0, 1]` exigido por
 * `ImpactCacheStateSchema` en `@floripa-dignidade/shared-state-store` y emite trazabilidad
 * localizada para `usePublicReaction`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
} from '@floripa-dignidade/telemetry';

import { ResolveInteractionDictionary } from '../../i18n/ResolveInteractionDictionary';

const HOOK_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'PUBLIC_REACTION_CONNECTOR_HOOK',
);
const REACTION_COMMITTED_OPERATION_CODE: OperationCode =
  OperationCodeSchema.parse('UI_REACTION_COMMITTED');
const REACTION_ROLLBACK_OPERATION_CODE: OperationCode =
  OperationCodeSchema.parse('UI_REACTION_ROLLBACK');

const MAXIMUM_REACTION_WEIGHT_NUMERIC = 2.0;
const FALLBACK_UNIT_SCORE_NUMERIC = 0.05;
const SCORE_ROUNDING_FACTOR_NUMERIC = 10_000;

/**
 * Normaliza el peso de impacto calculado (`[0.1..2.0]`) al intervalo `[0, 1]` para evitar
 * corrupción de caché persistida (`ImpactCacheStateSchema`) en `shared-state-store`.
 *
 * @param rawImpactWeightNumeric - Peso bruto devuelto por `ProcessPublicReactionTransaction`.
 * @returns {number} Puntuación acotada estrictamente en `[0, 1]`.
 */
export const NormalizeOptimisticImpactScore = (rawImpactWeightNumeric: number): number => {
  if (!Number.isFinite(rawImpactWeightNumeric)) {
    return FALLBACK_UNIT_SCORE_NUMERIC;
  }

  const normalizedScoreNumeric = Math.min(
    1,
    Math.max(0, rawImpactWeightNumeric / MAXIMUM_REACTION_WEIGHT_NUMERIC),
  );

  return (
    Math.round(normalizedScoreNumeric * SCORE_ROUNDING_FACTOR_NUMERIC) /
    SCORE_ROUNDING_FACTOR_NUMERIC
  );
};

/**
 * Emite señal telemétrica localizada tras confirmación optimista o diferida de una reacción.
 */
export const emitReactionCommittedTelemetryAction = (
  correlationIdentifier: CorrelationIdentifier,
  targetEntityIdentifier: string,
  interactionPolarityNumeric: number,
  normalizedTrustScoreNumeric: number,
  projectedConsensusIndexNumeric: number,
  localeIdentifier?: string,
): void => {
  const dictionarySnapshot = ResolveInteractionDictionary(localeIdentifier);

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'INFO',
    moduleIdentifierLiteral: HOOK_MODULE_IDENTIFIER,
    operationCodeLiteral: REACTION_COMMITTED_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral: dictionarySnapshot.logs.REACTION_RECEIVED,
    semanticIntentTag: 'UI_INTERACTION_SUCCESS',
    contextMetadataSnapshot: Object.freeze({
      targetEntityIdentifier,
      interactionPolarityNumeric,
      normalizedTrustScoreNumeric,
      projectedConsensusIndexNumeric,
    }),
  });
};

/**
 * Emite señal telemétrica localizada tras revertir la UI optimista ante un fallo.
 */
export const emitReactionRollbackTelemetryAction = (
  correlationIdentifier: CorrelationIdentifier,
  targetEntityIdentifier: string,
  errorDescriptionLiteral: string,
  localeIdentifier?: string,
): void => {
  const dictionarySnapshot = ResolveInteractionDictionary(localeIdentifier);

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'ERROR',
    moduleIdentifierLiteral: HOOK_MODULE_IDENTIFIER,
    operationCodeLiteral: REACTION_ROLLBACK_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral: dictionarySnapshot.errors.CLOUD_TRANSMISSION_FAILED,
    semanticIntentTag: 'UI_INTERACTION_ROLLBACK',
    contextMetadataSnapshot: Object.freeze({
      errorTraceLiteral: errorDescriptionLiteral,
      targetEntityIdentifier,
    }),
  });
};
