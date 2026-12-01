/**
 * @file libs/modules/messaging-engine/src/lib/logic/mutators/UpdateMessageThreadStatus.ts
 * @section Messaging Logic - Thread Status Persistence Atom
 * @description Átomo encargado del `PATCH` anti-IDOR sobre `direct_messages_ledger` filtrando
 * por `thread_id` y participación del actor (`sender_id` o `recipient_id`), con timeout SRE
 * (`8_000 ms`) y reporte forense único.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { MapHttpErrorToException } from '@floripa-dignidade/exceptions';
import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import {
  createMessagingTimeoutSignalAction,
  normalizeAndReportMessagingErrorAction,
  reportMessagingExceptionOnceAction,
} from '../atomic/MessagingOrchestrationHelpers';
import type { IPrimaryDatabaseHeadersResult } from '../dispatchers/CreatePrimaryDatabaseHeaders';

const PERSISTENCE_ATOM_IDENTIFIER = ModuleIdentifierSchema.parse(
  'MESSAGE_THREAD_STATUS_MUTATOR_ATOM',
);
const PATCH_TRACE_OPERATION_CODE = OperationCodeSchema.parse(
  'EXECUTE_PHYSICAL_THREAD_PATCH_TRANSACTION',
);
const PATCH_SUCCESS_OPERATION_CODE = OperationCodeSchema.parse('THREAD_STATUS_MUTATED_IN_CLOUD');
const PATCH_FAULT_OPERATION_CODE = OperationCodeSchema.parse('PHYSICAL_PATCH_FAULT');
const PATCH_TIMEOUT_IN_MILLISECONDS_QUANTITY = 8_000;

/**
 * Actualiza el estado de un hilo de mensajes verificando pertenencia del actor solicitante.
 */
export const UpdateMessageThreadStatus = async (
  cloudProviderEndpointLiteral: string,
  securityHeadersSnapshot: IPrimaryDatabaseHeadersResult,
  targetThreadIdentifierLiteral: string,
  activeActorIdentifierLiteral: string,
  targetStatusLiteral: string,
  correlationIdentifierFallback?: string,
): Promise<void> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);

  return await TraceExecutionTime(
    PERSISTENCE_ATOM_IDENTIFIER,
    PATCH_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<void> => {
      const normalizedEndpointLiteral = cloudProviderEndpointLiteral.trim().replace(/\/+$/, '');
      const encodedThreadIdLiteral = encodeURIComponent(targetThreadIdentifierLiteral.trim());
      const encodedActorIdLiteral = encodeURIComponent(activeActorIdentifierLiteral.trim());
      const queryFilterLiteral =
        `thread_id=eq.${encodedThreadIdLiteral}` +
        `&or=(sender_id.eq.${encodedActorIdLiteral},recipient_id.eq.${encodedActorIdLiteral})`;
      const targetRequestUrlLiteral = `${normalizedEndpointLiteral}/rest/v1/direct_messages_ledger?${queryFilterLiteral}`;
      const timeoutSignal = createMessagingTimeoutSignalAction(
        PATCH_TIMEOUT_IN_MILLISECONDS_QUANTITY,
      );

      try {
        const networkResponse = await fetch(targetRequestUrlLiteral, {
          method: 'PATCH',
          headers: {
            ...securityHeadersSnapshot,
            'X-Floripa-Correlation-ID': correlationIdentifier,
          },
          body: JSON.stringify({
            current_status: targetStatusLiteral,
            mutation_correlation_id: correlationIdentifier,
            updated_at: new Date().toISOString(),
          }),
          ...(timeoutSignal !== undefined && { signal: timeoutSignal }),
        });

        if (!networkResponse.ok) {
          throw reportMessagingExceptionOnceAction(
            MapHttpErrorToException(networkResponse.status, 'LEDGER_MUTATION_REJECTED', {
              targetThread: targetThreadIdentifierLiteral,
              httpStatusNumeric: networkResponse.status,
              correlationIdentifier,
            }),
            correlationIdentifier,
          );
        }

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: PERSISTENCE_ATOM_IDENTIFIER,
          operationCodeLiteral: PATCH_SUCCESS_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: 'Mutación física de estado de hilo consolidada en el Ledger.',
          semanticIntentTag: 'MESSAGE_THREAD_STATUS_UPDATED',
          contextMetadataSnapshot: Object.freeze({
            threadIdentifier: targetThreadIdentifierLiteral,
            newStatusLiteral: targetStatusLiteral,
          }),
        });
      } catch (caughtExecutionError: unknown) {
        throw normalizeAndReportMessagingErrorAction(
          caughtExecutionError,
          PERSISTENCE_ATOM_IDENTIFIER,
          PATCH_FAULT_OPERATION_CODE,
          'FALLO_FISICO_MUTACION_HILO',
          correlationIdentifier,
          { threadIdentifier: targetThreadIdentifierLiteral },
        );
      }
    },
  );
};
