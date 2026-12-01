/**
 * @file libs/modules/whatsapp/communication-service/src/lib/logic/atomic/UpdateMessageTraceStatus.ts
 * @section WhatsApp Logic - Message Delivery Trace Status Orchestrator
 * @description Orquestador encargado de validar y procesar actualizaciones de entrega
 * (`sent`, `delivered`, `read`, `failed`, `deleted`), enmascarar destinatarios E.164 vía
 * `MaskSensitivePhoneIdentifier` (LGPD) y emitir telemetría SRE con correlación propagada.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y LGPD (Lei 13.709/2018).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { MaskSensitivePhoneIdentifier } from './MaskSensitivePhoneIdentifier';
import { NormalizeWhatsAppDeliveryStatus } from './NormalizeWhatsAppDeliveryStatus';
import type { IWhatsAppStatusUpdate } from './schemas/WhatsAppStatusUpdate.schema';

export type { IWhatsAppStatusUpdate };

const STATUS_ORCHESTRATOR_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse(
  'WHATSAPP_STATUS_ORCHESTRATOR',
);
const UPDATE_TRACE_OPERATION_CODE = OperationCodeSchema.parse('UPDATE_MESSAGE_TRACE_OPERATION');
const MESSAGE_TRACE_UPDATED_OPERATION_CODE = OperationCodeSchema.parse('MESSAGE_TRACE_UPDATED');
const DELIVERY_FAILURE_OPERATION_CODE = OperationCodeSchema.parse(
  'MESSAGE_DELIVERY_FAILURE_DETECTED',
);

/**
 * Valida y procesa una actualización de estado de entrega, propagando correlación y masking LGPD.
 *
 * @param statusCandidateSnapshot - Evento crudo o validado de estado de entrega de Meta.
 * @param correlationIdentifierFallback - Identificador UUID v4 opcional de trazabilidad.
 */
export const UpdateMessageTraceStatus = async (
  statusCandidateSnapshot: unknown,
  correlationIdentifierFallback?: string,
): Promise<void> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);

  return await TraceExecutionTime(
    STATUS_ORCHESTRATOR_MODULE_IDENTIFIER,
    UPDATE_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<void> => {
      const normalizedStatus = NormalizeWhatsAppDeliveryStatus(
        statusCandidateSnapshot,
        correlationIdentifier,
      );

      const maskedRecipientIdentifier = MaskSensitivePhoneIdentifier(
        normalizedStatus.rawRecipientIdentifierLiteral,
      );

      const operationCodeLiteral: OperationCode = normalizedStatus.isDeliveryFailureBoolean
        ? DELIVERY_FAILURE_OPERATION_CODE
        : MESSAGE_TRACE_UPDATED_OPERATION_CODE;

      void EmitTelemetrySignal({
        occurrenceTimestampISO: normalizedStatus.occurrenceTimestampISO,
        severityLevelLiteral: normalizedStatus.suggestedSeverityLevelLiteral,
        moduleIdentifierLiteral: STATUS_ORCHESTRATOR_MODULE_IDENTIFIER,
        operationCodeLiteral,
        correlationIdentifier,
        messageContentLiteral: normalizedStatus.isDeliveryFailureBoolean
          ? `Fallo de entrega reportado por Meta WhatsApp: [${normalizedStatus.errorDetailsLiteral ?? 'ERROR_NO_ESPECIFICADO'}].`
          : `Actualización de entrega de mensaje procesada: [${normalizedStatus.deliveryStatusLiteral}].`,
        semanticIntentTag: normalizedStatus.isDeliveryFailureBoolean
          ? 'WHATSAPP_MESSAGE_DELIVERY_FAILED'
          : 'WHATSAPP_MESSAGE_STATUS_UPDATED',
        contextMetadataSnapshot: Object.freeze({
          metaMessageIdentifier: normalizedStatus.metaMessageIdentifier,
          deliveryStatusLiteral: normalizedStatus.deliveryStatusLiteral,
          recipientIdentifierMask: maskedRecipientIdentifier,
          ...(normalizedStatus.errorCodeNumeric !== undefined && {
            errorCodeNumeric: normalizedStatus.errorCodeNumeric,
          }),
          ...(normalizedStatus.conversationCategoryLiteral !== undefined && {
            conversationCategoryLiteral: normalizedStatus.conversationCategoryLiteral,
          }),
        }),
      });
    },
  );
};
