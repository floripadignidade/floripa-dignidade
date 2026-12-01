/**
 * @file libs/modules/messaging-engine/src/lib/logic/queries/GetUnreadNotificationsCount.ts
 * @section Messaging Logic - Unread Notifications Sensor
 * @description Orquestador encargado de obtener la cantidad de alertas pendientes
 * (No leídas) en el Ledger institucional con trazabilidad SRE y protección LGPD.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y LGPD.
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
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import {
  maskOpaqueUuidLiteral,
  normalizeAndReportMessagingErrorAction,
  resolveSupabaseRestCredentialsAction,
} from '../atomic/MessagingOrchestrationHelpers';
import { FetchLedgerCount } from './FetchLedgerCount';

const NOTIFICATION_QUERY_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'UNREAD_NOTIFICATIONS_COUNTER_ORCHESTRATOR',
);
const COUNT_TRACE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EXECUTE_UNREAD_NOTIFICATIONS_COUNT_TRANSACTION',
);
const COUNT_SYNCED_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'NOTIFICATIONS_COUNT_SYNCHRONIZED',
);
const COUNT_FAULT_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'NOTIFICATIONS_COUNT_FAULT',
);

const resolveRecipientTelemetryTargetLiteral = (
  targetRecipientIdentifierLiteral: string,
): string =>
  targetRecipientIdentifierLiteral === 'GLOBAL_BROADCAST'
    ? 'GLOBAL_BROADCAST'
    : maskOpaqueUuidLiteral(targetRecipientIdentifierLiteral);

/**
 * Recupera el número total de notificaciones no leídas para un ciudadano.
 *
 * @param targetRecipientIdentifierLiteral - UUID del ciudadano o canal global bajo consulta.
 * @param correlationIdentifierFallback - Identificador UUID v4 opcional de trazabilidad.
 * @returns {Promise<number>} Cantidad de mensajes pendientes (0 a N).
 */
export const GetUnreadNotificationsCount = async (
  targetRecipientIdentifierLiteral: string,
  correlationIdentifierFallback?: string,
): Promise<number> => {
  const correlationIdentifier: CorrelationIdentifier = ResolveCorrelationIdentifier(
    correlationIdentifierFallback,
  );

  return await TraceExecutionTime(
    NOTIFICATION_QUERY_IDENTIFIER,
    COUNT_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<number> => {
      const recipientTelemetryTargetLiteral = resolveRecipientTelemetryTargetLiteral(
        targetRecipientIdentifierLiteral,
      );

      try {
        const { supabaseBaseUrlLiteral, serviceRoleKeySecret } =
          await resolveSupabaseRestCredentialsAction(correlationIdentifier);

        const encodedRecipientIdLiteral = encodeURIComponent(
          targetRecipientIdentifierLiteral.trim(),
        );

        const unreadMessagesQuantityNumeric = await FetchLedgerCount(
          'system_notifications_ledger',
          `recipient_id=eq.${encodedRecipientIdLiteral}&interaction_status=eq.DELIVERED_UNREAD`,
          supabaseBaseUrlLiteral,
          serviceRoleKeySecret,
          correlationIdentifier,
        );

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'DEBUG',
          moduleIdentifierLiteral: NOTIFICATION_QUERY_IDENTIFIER,
          operationCodeLiteral: COUNT_SYNCED_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: 'Sincronización del contador de alertas ciudadanas finalizada.',
          semanticIntentTag: 'UNREAD_NOTIFICATIONS_COUNT_SYNCED',
          contextMetadataSnapshot: Object.freeze({
            recipientTargetLiteral: recipientTelemetryTargetLiteral,
            unreadQuantity: unreadMessagesQuantityNumeric,
          }),
        });

        return unreadMessagesQuantityNumeric;
      } catch (caughtExecutionError: unknown) {
        throw normalizeAndReportMessagingErrorAction(
          caughtExecutionError,
          NOTIFICATION_QUERY_IDENTIFIER,
          COUNT_FAULT_OPERATION_CODE,
          'FALLO_EN_CONSULTA_DE_NOTIFICACIONES_SRE',
          correlationIdentifier,
          { recipientTargetLiteral: recipientTelemetryTargetLiteral },
        );
      }
    },
  );
};
