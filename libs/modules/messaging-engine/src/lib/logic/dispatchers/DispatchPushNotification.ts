/**
 * @file libs/modules/messaging-engine/src/lib/logic/dispatchers/DispatchPushNotification.ts
 * @section Messaging Logic - Push Notification Orchestrator
 * @description Orquestador encargado de validar cargas Web Push, verificar disponibilidad
 * de hardware, proteger UUIDs en telemetría (LGPD) y despachar notificaciones sin duplicar
 * reportes forenses.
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
import { type IPushPayload, PushPayloadSchema } from '../../schemas/PushPayload.schema';
import {
  maskOpaqueUuidLiteral,
  normalizeAndReportMessagingErrorAction,
  reportMessagingExceptionOnceAction,
  resolveSupabaseRestCredentialsAction,
} from '../atomic/MessagingOrchestrationHelpers';
import { VerifyCitizenPushReachability } from './atoms/VerifyCitizenPushReachability';
import { CreatePrimaryDatabaseHeaders } from './CreatePrimaryDatabaseHeaders';
import { TransmitPushSignal } from './TransmitPushSignal';

const PUSH_ORCHESTRATOR_IDENTIFIER = ModuleIdentifierSchema.parse('WEB_PUSH_GATEWAY_ORCHESTRATOR');
const PUSH_FLOW_TRACE_OPERATION_CODE = OperationCodeSchema.parse('EXECUTE_PUSH_NOTIFICATION_FLOW');
const CITIZEN_UNREACHABLE_OPERATION_CODE = OperationCodeSchema.parse(
  'CITIZEN_HARDWARE_UNREACHABLE',
);
const PUSH_DISPATCHED_OPERATION_CODE = OperationCodeSchema.parse('PUSH_SIGNAL_DISPATCHED_NOMINAL');
const PUSH_COLLAPSE_OPERATION_CODE = OperationCodeSchema.parse('PUSH_ORCHESTRATION_COLLAPSE');

/**
 * Ejecuta el despacho integral de una notificación Web Push al dispositivo del ciudadano.
 */
export const DispatchPushNotification = async (
  targetCitizenIdentifier: string,
  unvalidatedPushPayloadSnapshot: unknown,
  correlationIdentifierFallback?: string,
  localeIdentifier?: string,
): Promise<boolean> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);

  return await TraceExecutionTime(
    PUSH_ORCHESTRATOR_IDENTIFIER,
    PUSH_FLOW_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<boolean> => {
      const maskedRecipientIdLiteral = maskOpaqueUuidLiteral(targetCitizenIdentifier);
      const dictionarySnapshot = ResolveMessagingDictionary(localeIdentifier);

      try {
        const validationResult = PushPayloadSchema.safeParse(unvalidatedPushPayloadSnapshot);
        if (!validationResult.success) {
          throw reportMessagingExceptionOnceAction(
            new ValidationException('ADN_DE_NOTIFICACION_PUSH_CORRUPTO', {
              issuesCollection: validationResult.error.flatten(),
              correlationIdentifier,
            }),
            correlationIdentifier,
          );
        }

        const validatedPayload: IPushPayload = validationResult.data;
        const { supabaseBaseUrlLiteral, serviceRoleKeySecret } =
          await resolveSupabaseRestCredentialsAction(correlationIdentifier);

        const { isReachableBoolean, pushTokenSecret } = await VerifyCitizenPushReachability(
          targetCitizenIdentifier,
          supabaseBaseUrlLiteral,
          serviceRoleKeySecret,
        );

        if (!isReachableBoolean || !pushTokenSecret) {
          void EmitTelemetrySignal({
            occurrenceTimestampISO: new Date().toISOString(),
            severityLevelLiteral: 'INFO',
            moduleIdentifierLiteral: PUSH_ORCHESTRATOR_IDENTIFIER,
            operationCodeLiteral: CITIZEN_UNREACHABLE_OPERATION_CODE,
            correlationIdentifier,
            messageContentLiteral:
              'Despacho cancelado: El ciudadano no posee suscripción Web Push.',
            semanticIntentTag: 'PUSH_TARGET_UNREACHABLE',
            contextMetadataSnapshot: Object.freeze({
              recipientMaskLiteral: maskedRecipientIdLiteral,
            }),
          });
          return false;
        }

        const securityHeadersSnapshot = CreatePrimaryDatabaseHeaders(
          serviceRoleKeySecret,
          'minimal',
        );

        await TransmitPushSignal(
          supabaseBaseUrlLiteral,
          securityHeadersSnapshot,
          pushTokenSecret,
          validatedPayload,
          correlationIdentifier,
        );

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: PUSH_ORCHESTRATOR_IDENTIFIER,
          operationCodeLiteral: PUSH_DISPATCHED_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: dictionarySnapshot.logs.NOTIFICATION_BROADCAST_SUCCESS,
          semanticIntentTag: 'PUSH_NOTIFICATION_DISPATCHED',
          contextMetadataSnapshot: Object.freeze({
            recipientMaskLiteral: maskedRecipientIdLiteral,
            tagIdentifier: validatedPayload.notificationTagIdentifier,
          }),
        });

        return true;
      } catch (caughtExecutionError: unknown) {
        throw normalizeAndReportMessagingErrorAction(
          caughtExecutionError,
          PUSH_ORCHESTRATOR_IDENTIFIER,
          PUSH_COLLAPSE_OPERATION_CODE,
          'FALLO_EN_DESPACHO_PUSH_SRE',
          correlationIdentifier,
          { recipientMaskLiteral: maskedRecipientIdLiteral },
        );
      }
    },
  );
};
