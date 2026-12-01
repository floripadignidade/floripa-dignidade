/**
 * @file libs/modules/messaging-engine/src/lib/logic/dispatchers/SendDirectMessage.ts
 * @section Messaging Logic - Direct Message Orchestrator
 * @description Orquestador encargado de validar mensajes directos P2P contra
 * `DirectMessageSchema`, enmascarar UUIDs en telemetría (LGPD), mapear y persistir
 * en `direct_messages_ledger` con reporte forense único.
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
import { DirectMessageSchema, type IDirectMessage } from '../../schemas/DirectMessage.schema';
import {
  maskOpaqueUuidLiteral,
  normalizeAndReportMessagingErrorAction,
  reportMessagingExceptionOnceAction,
  resolveSupabaseRestCredentialsAction,
} from '../atomic/MessagingOrchestrationHelpers';
import { MapDirectMessageToPersistence } from '../mappers/MapDirectMessageToPersistence';
import { CreatePrimaryDatabaseHeaders } from './CreatePrimaryDatabaseHeaders';
import { PersistDirectMessageTransaction } from './PersistDirectMessageTransaction';

const MESSAGE_DISPATCHER_IDENTIFIER = ModuleIdentifierSchema.parse(
  'DIRECT_MESSAGE_TRANSACTION_ORCHESTRATOR',
);
const DIRECT_MESSAGE_TRACE_OPERATION_CODE = OperationCodeSchema.parse('EXECUTE_P2P_MESSAGE_FLOW');
const MESSAGE_SENT_OPERATION_CODE = OperationCodeSchema.parse('DIRECT_MESSAGE_SENT_SUCCESSFULLY');
const MESSAGE_COLLAPSE_OPERATION_CODE = OperationCodeSchema.parse('MESSAGE_DISPATCH_COLLAPSE');

/**
 * Ejecuta el envío integral de un mensaje directo enhebrado hacia `direct_messages_ledger`.
 */
export const SendDirectMessage = async (
  unvalidatedMessagePayloadSnapshot: unknown,
  correlationIdentifierFallback?: string,
  localeIdentifier?: string,
): Promise<IDirectMessage> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);

  return await TraceExecutionTime(
    MESSAGE_DISPATCHER_IDENTIFIER,
    DIRECT_MESSAGE_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<IDirectMessage> => {
      const dictionarySnapshot = ResolveMessagingDictionary(localeIdentifier);

      try {
        const validationResult = DirectMessageSchema.safeParse(unvalidatedMessagePayloadSnapshot);
        if (!validationResult.success) {
          throw reportMessagingExceptionOnceAction(
            new ValidationException('ESTRUCTURA_DE_MENSAJE_INVALIDA', {
              issuesCollection: validationResult.error.flatten(),
              correlationIdentifier,
            }),
            correlationIdentifier,
          );
        }

        const validatedMessage: IDirectMessage = validationResult.data;
        const { supabaseBaseUrlLiteral, serviceRoleKeySecret } =
          await resolveSupabaseRestCredentialsAction(correlationIdentifier);

        const databaseHeadersSnapshot = CreatePrimaryDatabaseHeaders(
          serviceRoleKeySecret,
          'representation',
        );
        const databasePayloadSnapshot = MapDirectMessageToPersistence(
          validatedMessage,
          correlationIdentifier,
        );

        await PersistDirectMessageTransaction(
          supabaseBaseUrlLiteral,
          databaseHeadersSnapshot,
          databasePayloadSnapshot,
          correlationIdentifier,
        );

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: MESSAGE_DISPATCHER_IDENTIFIER,
          operationCodeLiteral: MESSAGE_SENT_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: dictionarySnapshot.logs.DIRECT_MESSAGE_DISPATCHED,
          semanticIntentTag: 'DIRECT_MESSAGE_DISPATCHED',
          contextMetadataSnapshot: Object.freeze({
            senderMaskLiteral: maskOpaqueUuidLiteral(validatedMessage.senderIdentityIdentifier),
            recipientMaskLiteral: maskOpaqueUuidLiteral(
              validatedMessage.recipientIdentityIdentifier,
            ),
            isSensitiveBoolean: validatedMessage.containsSensitiveInformationBoolean,
            ...(!validatedMessage.containsSensitiveInformationBoolean && {
              attachmentsQuantity: validatedMessage.attachedMediaIdentifiersCollection.length,
            }),
          }),
        });

        return Object.freeze(validatedMessage);
      } catch (caughtExecutionError: unknown) {
        throw normalizeAndReportMessagingErrorAction(
          caughtExecutionError,
          MESSAGE_DISPATCHER_IDENTIFIER,
          MESSAGE_COLLAPSE_OPERATION_CODE,
          'FALLO_EN_PERSISTENCIA_DE_MENSAJERIA_SRE',
          correlationIdentifier,
        );
      }
    },
  );
};
