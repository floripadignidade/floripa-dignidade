/**
 * @file libs/modules/messaging-engine/src/lib/logic/mutators/DelegateVotingAuthority.ts
 * @section Messaging Logic - Voting Authority Delegator
 * @description Orquestador encargado de ceder la representación de voto a un mandatario
 * dentro de un círculo de comunicación, validando UUIDs, impidiendo auto-delegación y
 * verificando filas modificadas mediante `Prefer: return=representation`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import { MapHttpErrorToException, ValidationException } from '@floripa-dignidade/exceptions';
import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import {
  createMessagingTimeoutSignalAction,
  maskOpaqueUuidLiteral,
  normalizeAndReportMessagingErrorAction,
  reportMessagingExceptionOnceAction,
  resolveSupabaseRestCredentialsAction,
} from '../atomic/MessagingOrchestrationHelpers';
import { CreatePrimaryDatabaseHeaders } from '../dispatchers/CreatePrimaryDatabaseHeaders';

const DELEGATION_ORCHESTRATOR_IDENTIFIER = ModuleIdentifierSchema.parse(
  'VOTING_AUTHORITY_DELEGATOR_ORCHESTRATOR',
);
const DELEGATION_TRACE_OPERATION_CODE = OperationCodeSchema.parse(
  'EXECUTE_VOTING_AUTHORITY_DELEGATION_PIPELINE',
);
const DELEGATION_SUCCESS_OPERATION_CODE = OperationCodeSchema.parse('VOTING_AUTHORITY_DELEGATED');
const DELEGATION_COLLAPSE_OPERATION_CODE = OperationCodeSchema.parse('VOTING_DELEGATION_COLLAPSE');
const DELEGATION_TIMEOUT_IN_MILLISECONDS_QUANTITY = 10_000;

const DelegateVotingInputSchema = z
  .object({
    citizenIdentifierLiteral: z.string().trim().uuid(),
    groupIdentifierLiteral: z.string().trim().uuid(),
    mandataryIdentifierLiteral: z.string().trim().uuid(),
    securityChallengeSecret: z.string().trim().min(4),
  })
  .refine(
    (payloadSnapshot) =>
      payloadSnapshot.citizenIdentifierLiteral !== payloadSnapshot.mandataryIdentifierLiteral,
    {
      message: 'AUTO_DELEGATION_PROHIBITED',
      path: ['mandataryIdentifierLiteral'],
    },
  )
  .readonly();

/**
 * Delega la representación de voto de un ciudadano hacia un mandatario válido en un grupo.
 */
export const DelegateVotingAuthority = async (
  citizenIdentifierLiteral: string,
  groupIdentifierLiteral: string,
  mandataryIdentifierLiteral: string,
  securityChallengeSecret: string,
  correlationIdentifierFallback?: string,
): Promise<boolean> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);

  return await TraceExecutionTime(
    DELEGATION_ORCHESTRATOR_IDENTIFIER,
    DELEGATION_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<boolean> => {
      try {
        const validationResult = DelegateVotingInputSchema.safeParse({
          citizenIdentifierLiteral,
          groupIdentifierLiteral,
          mandataryIdentifierLiteral,
          securityChallengeSecret,
        });

        if (!validationResult.success) {
          throw reportMessagingExceptionOnceAction(
            new ValidationException('PARAMETROS_DELEGACION_VOTO_INVALIDOS', {
              issuesCollection: validationResult.error.flatten(),
              correlationIdentifier,
            }),
            correlationIdentifier,
          );
        }

        const validatedData = validationResult.data;
        const { supabaseBaseUrlLiteral, serviceRoleKeySecret } =
          await resolveSupabaseRestCredentialsAction(correlationIdentifier);

        const securityHeadersSnapshot = CreatePrimaryDatabaseHeaders(
          serviceRoleKeySecret,
          'representation',
        );
        const timeoutSignal = createMessagingTimeoutSignalAction(
          DELEGATION_TIMEOUT_IN_MILLISECONDS_QUANTITY,
        );
        const targetUrlLiteral =
          `${supabaseBaseUrlLiteral}/rest/v1/group_memberships_ledger` +
          `?citizen_id=eq.${encodeURIComponent(validatedData.citizenIdentifierLiteral)}` +
          `&group_id=eq.${encodeURIComponent(validatedData.groupIdentifierLiteral)}`;

        const cloudPersistenceResponse = await fetch(targetUrlLiteral, {
          method: 'PATCH',
          headers: {
            ...securityHeadersSnapshot,
            'X-Floripa-Correlation-ID': correlationIdentifier,
          },
          body: JSON.stringify({
            membership_status: 'REPRESENTED',
            delegated_mandatary_id: validatedData.mandataryIdentifierLiteral,
            updated_at: new Date().toISOString(),
            delegation_correlation_id: correlationIdentifier,
          }),
          ...(timeoutSignal !== undefined && { signal: timeoutSignal }),
        });

        if (!cloudPersistenceResponse.ok) {
          throw reportMessagingExceptionOnceAction(
            MapHttpErrorToException(
              cloudPersistenceResponse.status,
              'CLOUD_DELEGATION_PERSISTENCE_REJECTED',
              { httpStatusCodeNumeric: cloudPersistenceResponse.status, correlationIdentifier },
            ),
            correlationIdentifier,
          );
        }

        const updatedRowsCollection = (await cloudPersistenceResponse.json()) as unknown[];
        if (!Array.isArray(updatedRowsCollection) || updatedRowsCollection.length === 0) {
          throw reportMessagingExceptionOnceAction(
            MapHttpErrorToException(404, 'MEMBERSHIP_NOT_FOUND_FOR_DELEGATION', {
              groupIdentifier: validatedData.groupIdentifierLiteral,
              correlationIdentifier,
            }),
            correlationIdentifier,
          );
        }

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: DELEGATION_ORCHESTRATOR_IDENTIFIER,
          operationCodeLiteral: DELEGATION_SUCCESS_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: 'Representación de voto delegada exitosamente en el grupo.',
          semanticIntentTag: 'LIQUID_DEMOCRACY_VOTE_DELEGATED',
          contextMetadataSnapshot: Object.freeze({
            citizenMaskLiteral: maskOpaqueUuidLiteral(validatedData.citizenIdentifierLiteral),
            mandataryMaskLiteral: maskOpaqueUuidLiteral(validatedData.mandataryIdentifierLiteral),
            groupIdentifier: validatedData.groupIdentifierLiteral,
          }),
        });

        return true;
      } catch (caughtExecutionError: unknown) {
        throw normalizeAndReportMessagingErrorAction(
          caughtExecutionError,
          DELEGATION_ORCHESTRATOR_IDENTIFIER,
          DELEGATION_COLLAPSE_OPERATION_CODE,
          'FALLO_EN_PROCESO_DE_DELEGACION_SRE',
          correlationIdentifier,
        );
      }
    },
  );
};
