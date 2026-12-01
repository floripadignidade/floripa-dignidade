/**
 * @file libs/modules/messaging-engine/src/lib/logic/mutators/MarkNotificationAsRead.ts
 * @section Messaging Logic - Notification Read Receipt Mutator
 * @description Orquestador encargado de marcar una alerta institucional como leída
 * (`ACKNOWLEDGED_READ`) validando propiedad del receptor (anti-IDOR), codificando parámetros
 * de URL, enmascarando UUID en telemetría (LGPD) y propagando `X-Floripa-Correlation-ID`.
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

const MarkAsReadRequestSchema = z
  .object({
    notificationIdentifier: z.string().trim().uuid(),
    recipientIdentifier: z.string().trim().uuid(),
  })
  .readonly();

const NOTIFICATION_MUTATOR_IDENTIFIER = ModuleIdentifierSchema.parse(
  'MARK_NOTIFICATION_READ_MUTATOR',
);
const ACKNOWLEDGE_TRACE_OPERATION_CODE = OperationCodeSchema.parse(
  'EXECUTE_NOTIFICATION_ACKNOWLEDGE_TRANSACTION',
);
const ACKNOWLEDGE_SUCCESS_OPERATION_CODE = OperationCodeSchema.parse(
  'NOTIFICATION_MARKED_AS_READ_NOMINAL',
);
const ACKNOWLEDGE_COLLAPSE_OPERATION_CODE = OperationCodeSchema.parse('MARK_READ_PROCESS_COLLAPSE');
const PATCH_TIMEOUT_IN_MILLISECONDS_QUANTITY = 8_000;

/**
 * Marca una notificación del sistema como leída (`ACKNOWLEDGED_READ`) verificando receptor.
 */
export const MarkNotificationAsRead = async (
  unvalidatedRequestSnapshot: unknown,
  correlationIdentifierFallback?: string,
): Promise<boolean> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);

  return await TraceExecutionTime(
    NOTIFICATION_MUTATOR_IDENTIFIER,
    ACKNOWLEDGE_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<boolean> => {
      try {
        const validationResult = MarkAsReadRequestSchema.safeParse(unvalidatedRequestSnapshot);
        if (!validationResult.success) {
          throw reportMessagingExceptionOnceAction(
            new ValidationException('DATOS_DE_LECTURA_INVALIDOS', {
              issuesCollection: validationResult.error.flatten(),
              correlationIdentifier,
            }),
            correlationIdentifier,
          );
        }

        const { notificationIdentifier, recipientIdentifier } = validationResult.data;
        const { supabaseBaseUrlLiteral, serviceRoleKeySecret } =
          await resolveSupabaseRestCredentialsAction(correlationIdentifier);

        const timeoutSignal = createMessagingTimeoutSignalAction(
          PATCH_TIMEOUT_IN_MILLISECONDS_QUANTITY,
        );
        const targetUrlLiteral =
          `${supabaseBaseUrlLiteral}/rest/v1/system_notifications_ledger` +
          `?notification_id=eq.${encodeURIComponent(notificationIdentifier)}` +
          `&recipient_id=eq.${encodeURIComponent(recipientIdentifier)}`;

        const cloudPersistenceResponse = await fetch(targetUrlLiteral, {
          method: 'PATCH',
          headers: {
            ...CreatePrimaryDatabaseHeaders(serviceRoleKeySecret, 'minimal'),
            'X-Floripa-Correlation-ID': correlationIdentifier,
          },
          body: JSON.stringify({
            interaction_status: 'ACKNOWLEDGED_READ',
            acknowledged_at: new Date().toISOString(),
            mutation_correlation_id: correlationIdentifier,
          }),
          ...(timeoutSignal !== undefined && { signal: timeoutSignal }),
        });

        if (!cloudPersistenceResponse.ok) {
          throw reportMessagingExceptionOnceAction(
            MapHttpErrorToException(
              cloudPersistenceResponse.status,
              'CLOUD_DATABASE_READ_RECEIPT_REJECTED',
              { httpStatusCodeNumeric: cloudPersistenceResponse.status, correlationIdentifier },
            ),
            correlationIdentifier,
          );
        }

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: NOTIFICATION_MUTATOR_IDENTIFIER,
          operationCodeLiteral: ACKNOWLEDGE_SUCCESS_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral:
            'Notificación reconocida y sincronizada exitosamente con el Ledger.',
          semanticIntentTag: 'NOTIFICATION_READ_ACKNOWLEDGED',
          contextMetadataSnapshot: Object.freeze({
            notificationIdentifier,
            recipientMaskLiteral: maskOpaqueUuidLiteral(recipientIdentifier),
          }),
        });

        return true;
      } catch (caughtExecutionError: unknown) {
        throw normalizeAndReportMessagingErrorAction(
          caughtExecutionError,
          NOTIFICATION_MUTATOR_IDENTIFIER,
          ACKNOWLEDGE_COLLAPSE_OPERATION_CODE,
          'FALLO_EN_PERSISTENCIA_DE_LECTURA_SRE',
          correlationIdentifier,
        );
      }
    },
  );
};
