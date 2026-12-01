/**
 * @file libs/modules/interaction-engine/src/lib/logic/ProcessPublicReactionTransaction.ts
 * @section Interaction Logic - Public Reaction Processor (Orchestrator)
 * @description Orquestador atómico encargado de validar una reacción contra `PublicReactionSchema`,
 * ponderar su peso responsable bajo ISO 20488 (`0.1` anónimo; `1.0 + trustScore` identificado)
 * y emitir una señal localizada conforme a `TelemetrySignalSchema`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO 20488.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { IUserIdentity } from '@floripa-dignidade/contracts';
import { ValidationException } from '@floripa-dignidade/exceptions';
import {
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ReportForensicException,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { ResolveInteractionDictionary } from '../i18n/ResolveInteractionDictionary';
import { type IPublicReaction, PublicReactionSchema } from '../schemas/PublicReaction.schema';

const INTERACTION_PROCESSOR_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'INTERACTION_TRANSACTION_PROCESSOR',
);
const INGESTION_TRACE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EXECUTE_REACTION_INGESTION_TRANSACTION',
);
const REACTION_PROCESSED_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'PUBLIC_REACTION_PROCESSED',
);

const ANONYMOUS_IMPACT_WEIGHT_NUMERIC = 0.1;
const IDENTIFIED_BASE_AUTHORITY_NUMERIC = 1.0;
const WEIGHT_PRECISION_FACTOR_NUMERIC = 10_000;

/**
 * Reacción pública validada y enriquecida con el peso estadístico calculado.
 */
export type IProcessedPublicReaction = IPublicReaction & {
  readonly calculatedImpactWeightNumeric: number;
};

const resolveBayesianImpactWeightNumeric = (
  activeCitizenIdentitySnapshot?: IUserIdentity,
): number => {
  if (!activeCitizenIdentitySnapshot) {
    return ANONYMOUS_IMPACT_WEIGHT_NUMERIC;
  }

  const candidateTrustScoreNumeric = activeCitizenIdentitySnapshot.identityTrustWeightScoreNumeric;
  const hasValidTrustScoreBoolean =
    typeof candidateTrustScoreNumeric === 'number' &&
    Number.isFinite(candidateTrustScoreNumeric) &&
    candidateTrustScoreNumeric >= 0 &&
    candidateTrustScoreNumeric <= 1;

  const effectiveTrustScoreNumeric = hasValidTrustScoreBoolean
    ? candidateTrustScoreNumeric
    : ANONYMOUS_IMPACT_WEIGHT_NUMERIC;

  return (
    Math.round(
      (IDENTIFIED_BASE_AUTHORITY_NUMERIC + effectiveTrustScoreNumeric) *
        WEIGHT_PRECISION_FACTOR_NUMERIC,
    ) / WEIGHT_PRECISION_FACTOR_NUMERIC
  );
};

/**
 * Procesa una reacción pública, calcula su peso de impacto bajo ISO 20488 y emite trazabilidad SRE.
 *
 * @param unvalidatedReactionPayload - Datos crudos de la interacción ciudadana.
 * @param activeCitizenIdentitySnapshot - Perfil ciudadano opcional (`IUserIdentity`).
 * @param correlationIdentifierFallback - UUID v4 opcional de trazabilidad distribuida.
 * @param localeIdentifier - Código BCP 47 opcional para el mensaje telemétrico.
 * @returns {Promise<IProcessedPublicReaction>} Reacción inmutable con peso calculado.
 * @throws {ValidationException} Si el payload incumple `PublicReactionSchema`.
 */
export const ProcessPublicReactionTransaction = async (
  unvalidatedReactionPayload: unknown,
  activeCitizenIdentitySnapshot?: IUserIdentity,
  correlationIdentifierFallback?: string,
  localeIdentifier?: string,
): Promise<IProcessedPublicReaction> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);

  return await TraceExecutionTime(
    INTERACTION_PROCESSOR_IDENTIFIER,
    INGESTION_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<IProcessedPublicReaction> => {
      try {
        const validationResult = PublicReactionSchema.safeParse(unvalidatedReactionPayload);

        if (!validationResult.success) {
          throw new ValidationException('INTERACTION_REACTION_CONTRACT_VIOLATION', {
            structuralIssuesCollection: validationResult.error.flatten(),
            correlationIdentifier,
          });
        }

        const validatedReaction: IPublicReaction = validationResult.data;
        const calculatedImpactWeightNumeric = resolveBayesianImpactWeightNumeric(
          activeCitizenIdentitySnapshot,
        );
        const isAnonymousBoolean = !activeCitizenIdentitySnapshot;
        const dictionarySnapshot = ResolveInteractionDictionary(localeIdentifier);

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: INTERACTION_PROCESSOR_IDENTIFIER,
          operationCodeLiteral: REACTION_PROCESSED_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: isAnonymousBoolean
            ? dictionarySnapshot.logs.ANONYMOUS_REACTION_PONDERED
            : dictionarySnapshot.logs.REACTION_RECEIVED,
          semanticIntentTag: isAnonymousBoolean
            ? 'ANONYMOUS_CIVIC_INTERACTION_PROCESSED'
            : 'VERIFIED_CIVIC_INTERACTION_PROCESSED',
          contextMetadataSnapshot: Object.freeze({
            targetEntityIdentifier: validatedReaction.targetEntityIdentifier,
            impactWeightNumeric: calculatedImpactWeightNumeric,
            isAnonymousBoolean,
            polarityNumeric: validatedReaction.interactionPolarityNumeric,
          }),
        });

        return Object.freeze({
          ...validatedReaction,
          calculatedImpactWeightNumeric,
        });
      } catch (caughtExecutionError: unknown) {
        const normalizedValidationException =
          caughtExecutionError instanceof ValidationException
            ? caughtExecutionError
            : new ValidationException('COLLAPSE_IN_REACTION_PROCESSOR', {
                originalErrorLiteral:
                  caughtExecutionError instanceof Error
                    ? caughtExecutionError.message
                    : String(caughtExecutionError),
                correlationIdentifier,
              });

        ReportForensicException(normalizedValidationException, correlationIdentifier);
        throw normalizedValidationException;
      }
    },
  );
};
