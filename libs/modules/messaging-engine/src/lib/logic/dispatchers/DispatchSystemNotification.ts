/**
 * @file libs/modules/messaging-engine/src/lib/logic/dispatchers/DispatchSystemNotification.ts
 * @section Messaging Logic - System Notification Dispatcher
 * @description Orquestador encargado de validar alertas institucionales contra
 * `SystemNotificationSchema`, mapear al registro SQL y persistir en
 * `system_notifications_ledger` con privacidad LGPD y reporte forense único.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y LGPD (Lei 13.709/2018).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { ValidationException } from '@floripa-dignidade/exceptions';
import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { ResolveMessagingDictionary } from '../../i18n/ResolveMessagingDictionary';
import {
  type ISystemNotification,
  SystemNotificationSchema,
} from '../../schemas/SystemNotification.schema';
import {
  maskOpaqueUuidLiteral,
  normalizeAndReportMessagingErrorAction,
  reportMessagingExceptionOnceAction,
  resolveSupabaseRestCredentialsAction,
} from '../atomic/MessagingOrchestrationHelpers';
import { MapNotificationToLedgerRecord } from '../mappers/MapNotificationToLedgerRecord';
import { PersistNotificationToCloud } from './atomic/PersistNotificationToCloud';
import { CreatePrimaryDatabaseHeaders } from './CreatePrimaryDatabaseHeaders';

const NOTIFICATION_DISPATCHER_IDENTIFIER = ModuleIdentifierSchema.parse(
  'SYSTEM_NOTIFICATION_DISPATCHER',
);
const DISPATCH_TRACE_OPERATION_CODE = OperationCodeSchema.parse(
  'EXECUTE_NOTIFICATION_DISPATCH_ORCHESTRATION',
);
const NOTIFICATION_SUCCESS_OPERATION_CODE = OperationCodeSchema.parse(
  'NOTIFICATION_DISPATCH_SUCCESS',
);
const NOTIFICATION_COLLAPSE_OPERATION_CODE = OperationCodeSchema.parse(
  'NOTIFICATION_DISPATCH_COLLAPSE',
);

/**
 * Emite, valida y persiste una alerta institucional en `system_notifications_ledger`.
 */
export const DispatchSystemNotification = async (
  unvalidatedNotificationPayloadSnapshot: unknown,
  correlationIdentifierFallback?: string,
  localeIdentifier?: string,
): Promise<ISystemNotification> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);

  return await TraceExecutionTime(
    NOTIFICATION_DISPATCHER_IDENTIFIER,
    DISPATCH_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<ISystemNotification> => {
      const dictionarySnapshot = ResolveMessagingDictionary(localeIdentifier);

      try {
        const validationResult = SystemNotificationSchema.safeParse(
          unvalidatedNotificationPayloadSnapshot,
        );

        if (!validationResult.success) {
          throw reportMessagingExceptionOnceAction(
            new ValidationException('CONTRATO_DE_NOTIFICACION_VIOLADO', {
              issuesCollection: validationResult.error.flatten(),
              correlationIdentifier,
            }),
            correlationIdentifier,
          );
        }

        const validatedNotification: ISystemNotification = validationResult.data;
        const { supabaseBaseUrlLiteral, serviceRoleKeySecret } =
          await resolveSupabaseRestCredentialsAction(correlationIdentifier);

        const securityHeadersSnapshot = CreatePrimaryDatabaseHeaders(
          serviceRoleKeySecret,
          'representation',
        );
        const ledgerRecordSnapshot = MapNotificationToLedgerRecord(
          validatedNotification,
          correlationIdentifier,
        );

        await PersistNotificationToCloud(
          supabaseBaseUrlLiteral,
          securityHeadersSnapshot,
          ledgerRecordSnapshot,
          correlationIdentifier,
        );

        const recipientTelemetryTargetLiteral =
          validatedNotification.targetRecipientIdentifierLiteral === 'GLOBAL_BROADCAST'
            ? 'GLOBAL_BROADCAST'
            : maskOpaqueUuidLiteral(validatedNotification.targetRecipientIdentifierLiteral);

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: NOTIFICATION_DISPATCHER_IDENTIFIER,
          operationCodeLiteral: NOTIFICATION_SUCCESS_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: dictionarySnapshot.logs.NOTIFICATION_BROADCAST_SUCCESS,
          semanticIntentTag: 'SYSTEM_NOTIFICATION_DISPATCHED',
          contextMetadataSnapshot: Object.freeze({
            recipientTargetLiteral: recipientTelemetryTargetLiteral,
            categoryLiteral: validatedNotification.notificationCategoryLiteral,
          }),
        });

        return Object.freeze(validatedNotification);
      } catch (caughtExecutionError: unknown) {
        throw normalizeAndReportMessagingErrorAction(
          caughtExecutionError,
          NOTIFICATION_DISPATCHER_IDENTIFIER,
          NOTIFICATION_COLLAPSE_OPERATION_CODE,
          'FALLO_EN_DESPACHO_DE_NOTIFICACION_SRE',
          correlationIdentifier,
        );
      }
    },
  );
};
