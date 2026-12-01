/**
 * @file libs/modules/whatsapp/communication-service/src/lib/logic/orchestrators/ProcessWhatsAppChangeValue.ts
 * @section WhatsApp Logic - Change Value Concurrent Dispatcher (Atom)
 * @description Átomo encargado de despachar concurrentemente (`Promise.allSettled`) los
 * mensajes entrantes (`messages[]`) y actualizaciones de entrega (`statuses[]`) de un
 * bloque `changes[].value`, reportando fallos individuales sin descarte silencioso.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Isomorphic).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad y Rendimiento).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
} from '@floripa-dignidade/telemetry';

import type { IWhatsAppMessage } from '../../schemas/WhatsAppWebhook.schema';
import { HandleIndividualWhatsAppMessage } from '../atomic/HandleIndividualWhatsAppMessage';
import { UpdateMessageTraceStatus } from '../atomic/UpdateMessageTraceStatus';

const ATOM_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('WHATSAPP_CHANGE_VALUE_PROCESSOR');
const ITEM_DISPATCH_FAULT_OPERATION_CODE = OperationCodeSchema.parse(
  'WHATSAPP_ITEM_DISPATCH_FAULT',
);

/**
 * Métricas consolidadas del despacho concurrente de mensajes y estados.
 */
export interface IChangeValueProcessingMetrics {
  readonly processedMessagesQuantity: number;
  readonly processedStatusesQuantity: number;
  readonly failedItemsQuantity: number;
}

/**
 * Procesa concurrentemente los mensajes y estados de un bloque `changes[].value`.
 */
export const ProcessWhatsAppChangeValue = async (
  incomingChangeValue: {
    readonly messages?: readonly IWhatsAppMessage[];
    readonly statuses?: readonly unknown[];
  },
  correlationIdentifier: CorrelationIdentifier,
  localeIdentifier?: string,
): Promise<IChangeValueProcessingMetrics> => {
  const messagesCollection = incomingChangeValue.messages ?? [];
  const rawStatusesCollection = incomingChangeValue.statuses ?? [];

  const messageTasksCollection = messagesCollection.map((messageItem) =>
    HandleIndividualWhatsAppMessage(messageItem, correlationIdentifier, localeIdentifier),
  );

  const statusTasksCollection = rawStatusesCollection.map((rawStatusItem) =>
    UpdateMessageTraceStatus(rawStatusItem, correlationIdentifier),
  );

  const settledResultsCollection = await Promise.allSettled([
    ...messageTasksCollection,
    ...statusTasksCollection,
  ]);

  let failedItemsQuantity = 0;
  for (const settledResult of settledResultsCollection) {
    if (settledResult.status === 'rejected') {
      failedItemsQuantity += 1;
      const errorDescriptionLiteral =
        settledResult.reason instanceof Error
          ? settledResult.reason.message
          : String(settledResult.reason);

      void EmitTelemetrySignal({
        occurrenceTimestampISO: new Date().toISOString(),
        severityLevelLiteral: 'WARNING',
        moduleIdentifierLiteral: ATOM_MODULE_IDENTIFIER,
        operationCodeLiteral: ITEM_DISPATCH_FAULT_OPERATION_CODE,
        correlationIdentifier,
        messageContentLiteral: `Fallo aislado al procesar elemento individual de WhatsApp: ${errorDescriptionLiteral}`,
        semanticIntentTag: 'WHATSAPP_ITEM_DISPATCH_FAILURE',
        contextMetadataSnapshot: Object.freeze({ errorDescriptionLiteral }),
      });
    }
  }

  return Object.freeze({
    processedMessagesQuantity: messagesCollection.length,
    processedStatusesQuantity: rawStatusesCollection.length,
    failedItemsQuantity,
  });
};
