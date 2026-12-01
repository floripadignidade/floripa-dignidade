/**
 * @file libs/modules/messaging-engine/src/lib/logic/mutators/UpdateUserPresence.ts
 * @section Messaging Logic - User Presence Heartbeat Mutator (Orchestrator)
 * @description Orquestador encargado de validar el pulso de presencia contra
 * `UserPresenceSchema`, resolver credenciales vía `ValidateEnvironmentContract`, ejecutar
 * upsert idempotente (`?on_conflict=citizen_id`) en `user_presence_ledger` y proteger
 * la privacidad LGPD de UUIDs en telemetría.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { MapHttpErrorToException, ValidationException } from '@floripa-dignidade/exceptions';
import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { ResolveMessagingDictionary } from '../../i18n/ResolveMessagingDictionary';
import { UserPresenceSchema } from '../../schemas/UserPresence.schema';
import {
  createMessagingTimeoutSignalAction,
  maskOpaqueUuidLiteral,
  normalizeAndReportMessagingErrorAction,
  reportMessagingExceptionOnceAction,
  resolveSupabaseRestCredentialsAction,
} from '../atomic/MessagingOrchestrationHelpers';
import { CreatePrimaryDatabaseHeaders } from '../dispatchers/CreatePrimaryDatabaseHeaders';
import { MapPresenceToLedgerSnapshot } from '../mappers/MapPresenceToLedgerSnapshot';

const PRESENCE_MUTATOR_IDENTIFIER = ModuleIdentifierSchema.parse(
  'CITIZEN_PRESENCE_HEARTBEAT_MUTATOR',
);
const TRACE_OPERATION_CODE = OperationCodeSchema.parse('EXECUTE_PRESENCE_HEARTBEAT_ORCHESTRATION');
const HEARTBEAT_NOMINAL_CODE = OperationCodeSchema.parse('HEARTBEAT_SYNC_NOMINAL');
const PRESENCE_COLLAPSE_CODE = OperationCodeSchema.parse('PRESENCE_SYNC_COLLAPSE');
const PRESENCE_TIMEOUT_IN_MILLISECONDS_QUANTITY = 5_000;

/**
 * Actualiza de forma idempotente la presencia de un ciudadano en `public.user_presence_ledger`.
 */
export const UpdateUserPresence = async (
  unvalidatedPayloadSnapshot: unknown,
  correlationIdentifierFallback?: string,
  localeIdentifier?: string,
): Promise<boolean> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);

  return await TraceExecutionTime(
    PRESENCE_MUTATOR_IDENTIFIER,
    TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<boolean> => {
      const dictionarySnapshot = ResolveMessagingDictionary(localeIdentifier);

      try {
        const validationResult = UserPresenceSchema.safeParse(unvalidatedPayloadSnapshot);
        if (!validationResult.success) {
          throw reportMessagingExceptionOnceAction(
            new ValidationException('PRESENCE_DNA_VIOLATION', {
              structuralIssuesCollection: validationResult.error.flatten(),
              correlationIdentifier,
            }),
            correlationIdentifier,
          );
        }

        const validatedPresenceData = validationResult.data;
        const { supabaseBaseUrlLiteral, serviceRoleKeySecret } =
          await resolveSupabaseRestCredentialsAction(correlationIdentifier);

        const ledgerPayloadSnapshot = MapPresenceToLedgerSnapshot(
          validatedPresenceData,
          correlationIdentifier,
        );
        const timeoutSignal = createMessagingTimeoutSignalAction(
          PRESENCE_TIMEOUT_IN_MILLISECONDS_QUANTITY,
        );

        const cloudPersistenceResponse = await fetch(
          `${supabaseBaseUrlLiteral}/rest/v1/user_presence_ledger?on_conflict=citizen_id`,
          {
            method: 'POST',
            headers: {
              ...CreatePrimaryDatabaseHeaders(serviceRoleKeySecret, 'minimal'),
              Prefer: 'return=minimal, resolution=merge-duplicates',
              'X-Floripa-Correlation-ID': correlationIdentifier,
            },
            body: JSON.stringify(ledgerPayloadSnapshot),
            ...(timeoutSignal !== undefined && { signal: timeoutSignal }),
          },
        );

        if (!cloudPersistenceResponse.ok) {
          throw reportMessagingExceptionOnceAction(
            MapHttpErrorToException(
              cloudPersistenceResponse.status,
              'CLOUD_LEDGER_PRESENCE_UPSERT_REJECTED',
              { httpStatusNumeric: cloudPersistenceResponse.status, correlationIdentifier },
            ),
            correlationIdentifier,
          );
        }

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: PRESENCE_MUTATOR_IDENTIFIER,
          operationCodeLiteral: HEARTBEAT_NOMINAL_CODE,
          correlationIdentifier,
          messageContentLiteral: dictionarySnapshot.logs.HEARTBEAT_NOMINAL,
          semanticIntentTag: 'CITIZEN_HEARTBEAT_SYNC',
          contextMetadataSnapshot: Object.freeze({
            citizenMaskLiteral: maskOpaqueUuidLiteral(validatedPresenceData.citizenIdentifier),
            availabilityStatusLiteral: validatedPresenceData.currentAvailabilityStatus,
          }),
        });

        return true;
      } catch (caughtExecutionError: unknown) {
        throw normalizeAndReportMessagingErrorAction(
          caughtExecutionError,
          PRESENCE_MUTATOR_IDENTIFIER,
          PRESENCE_COLLAPSE_CODE,
          'FALLO_EN_SINCRONIZACION_DE_PRESENCIA_SRE',
          correlationIdentifier,
        );
      }
    },
  );
};
