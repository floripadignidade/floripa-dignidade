/**
 * @file libs/modules/whatsapp/communication-service/src/lib/logic/orchestrators/ProcessIncomingWhatsAppEvent.ts
 * @section WhatsApp Logic - Incoming Event Orchestrator
 * @description Orquestador perimetral para webhooks de Meta WhatsApp Cloud API.
 * Valida la estructura completa (`whatsapp_business_account`), resuelve diccionarios
 * localizados, delega en `ProcessWhatsAppChangeValue` y emite trazabilidad SRE.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Isomorphic).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 (Confiabilidad y Rendimiento).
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

import { ResolveWhatsAppDictionary } from '../../i18n/ResolveWhatsAppDictionary';
import {
  type IWhatsAppWebhookPayload,
  WhatsAppWebhookPayloadSchema,
} from '../../schemas/WhatsAppWebhook.schema';
import { ProcessWhatsAppChangeValue } from './ProcessWhatsAppChangeValue';

const WHATSAPP_ORCHESTRATOR_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse(
  'WHATSAPP_EVENT_ORCHESTRATOR',
);
const ORCHESTRATION_TRACE_OPERATION_CODE = OperationCodeSchema.parse(
  'EXECUTE_WEBHOOK_EVENT_ORCHESTRATION',
);
const CONTRACT_VIOLATION_OPERATION_CODE = OperationCodeSchema.parse(
  'INVALID_WEBHOOK_PAYLOAD_STRUCTURE',
);
const ORCHESTRATION_COMPLETED_OPERATION_CODE = OperationCodeSchema.parse(
  'WEBHOOK_ORCHESTRATION_COMPLETED',
);

/**
 * Valida la estructura del webhook de Meta y orquesta el procesamiento concurrente de eventos.
 *
 * @param rawWebhookEventPayload - Objeto JSON entrante capturado por el Route Handler.
 * @param correlationIdentifierFallback - Identificador UUID v4 opcional de trazabilidad.
 * @param localeIdentifier - Código BCP 47 opcional para mensajes localizados.
 */
export const ProcessIncomingWhatsAppEvent = async (
  rawWebhookEventPayload: unknown,
  correlationIdentifierFallback?: string,
  localeIdentifier?: string,
): Promise<void> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);
  const dictionarySnapshot = ResolveWhatsAppDictionary(localeIdentifier);

  return await TraceExecutionTime(
    WHATSAPP_ORCHESTRATOR_MODULE_IDENTIFIER,
    ORCHESTRATION_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<void> => {
      const payloadValidationResult =
        WhatsAppWebhookPayloadSchema.safeParse(rawWebhookEventPayload);

      if (!payloadValidationResult.success) {
        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'CRITICAL',
          moduleIdentifierLiteral: WHATSAPP_ORCHESTRATOR_MODULE_IDENTIFIER,
          operationCodeLiteral: CONTRACT_VIOLATION_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: dictionarySnapshot.errors.CORRUPT_WEBHOOK_PAYLOAD,
          semanticIntentTag: 'WHATSAPP_WEBHOOK_CONTRACT_VIOLATION',
          contextMetadataSnapshot: Object.freeze({
            validationIssuesCollection: payloadValidationResult.error.flatten(),
          }),
        });

        throw new ValidationException(dictionarySnapshot.errors.CORRUPT_WEBHOOK_PAYLOAD, {
          structuralIssuesCollection: payloadValidationResult.error.flatten(),
          correlationIdentifier,
        });
      }

      const validatedPayload: IWhatsAppWebhookPayload = payloadValidationResult.data;

      let totalMessagesCountQuantity = 0;
      let totalStatusesCountQuantity = 0;
      let totalFailedItemsCountQuantity = 0;

      for (const entrySnapshot of validatedPayload.entry) {
        for (const changeSnapshot of entrySnapshot.changes) {
          const metricsSnapshot = await ProcessWhatsAppChangeValue(
            changeSnapshot.value,
            correlationIdentifier,
            localeIdentifier,
          );

          totalMessagesCountQuantity += metricsSnapshot.processedMessagesQuantity;
          totalStatusesCountQuantity += metricsSnapshot.processedStatusesQuantity;
          totalFailedItemsCountQuantity += metricsSnapshot.failedItemsQuantity;
        }
      }

      const isPartiallyFailedBoolean = totalFailedItemsCountQuantity > 0;

      void EmitTelemetrySignal({
        occurrenceTimestampISO: new Date().toISOString(),
        severityLevelLiteral: isPartiallyFailedBoolean ? 'WARNING' : 'INFO',
        moduleIdentifierLiteral: WHATSAPP_ORCHESTRATOR_MODULE_IDENTIFIER,
        operationCodeLiteral: ORCHESTRATION_COMPLETED_OPERATION_CODE,
        correlationIdentifier,
        messageContentLiteral:
          `${dictionarySnapshot.logs.TRIAGE_SEQUENCE_STARTED} ` +
          `[${totalMessagesCountQuantity}] mensajes, [${totalStatusesCountQuantity}] estados.`,
        semanticIntentTag: 'WHATSAPP_WEBHOOK_BATCH_PROCESSED',
        contextMetadataSnapshot: Object.freeze({
          totalMessagesCountQuantity,
          totalStatusesCountQuantity,
          totalFailedItemsCountQuantity,
        }),
      });
    },
  );
};
