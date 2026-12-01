/**
 * @file libs/modules/whatsapp/communication-service/src/lib/logic/atomic/HandleIndividualWhatsAppMessage.ts
 * @section WhatsApp Logic - Individual Message Processor (Orchestrator)
 * @description Orquestador de triaje encargado de procesar un mensaje ciudadano entrante,
 * enmascarar el número telefónico E.164 bajo la LGPD mediante `MaskSensitivePhoneIdentifier`,
 * clasificar el medio mediante `ClassifyWhatsAppMessagePayload` y emitir telemetría SRE.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Isomorphic).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y LGPD (Lei 13.709/2018).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { ResolveWhatsAppDictionary } from '../../i18n/ResolveWhatsAppDictionary';
import type { IWhatsAppMessage } from '../../schemas/WhatsAppWebhook.schema';
import { ClassifyWhatsAppMessagePayload } from './ClassifyWhatsAppMessagePayload';
import { MaskSensitivePhoneIdentifier } from './MaskSensitivePhoneIdentifier';
import type { IWhatsAppMessageClassification } from './schemas/WhatsAppMessageClassification.schema';

const MESSAGE_PROCESSOR_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse(
  'WHATSAPP_INDIVIDUAL_PROCESSOR',
);
const PROCESS_MESSAGE_OPERATION_CODE = OperationCodeSchema.parse(
  'PROCESS_INDIVIDUAL_WHATSAPP_MESSAGE',
);
const SIGNAL_CLASSIFIED_OPERATION_CODE = OperationCodeSchema.parse(
  'SIGNAL_RECEIVED_FOR_CLASSIFICATION',
);
const UNKNOWN_SIGNAL_OPERATION_CODE = OperationCodeSchema.parse('UNKNOWN_SIGNAL_TYPE_IGNORED');

/**
 * Procesa individualmente un mensaje de WhatsApp, enmascara el E.164 remitente y emite el triaje.
 *
 * @param incomingWhatsAppMessageSnapshot - Mensaje entrante validado por `WhatsAppMessageSchema`.
 * @param correlationIdentifierFallback - Identificador UUID v4 opcional de trazabilidad.
 * @param localeIdentifier - Código BCP 47 opcional para mensajes localizados.
 * @returns {Promise<IWhatsAppMessageClassification>} Descriptor clasificado e inmutable.
 */
export const HandleIndividualWhatsAppMessage = async (
  incomingWhatsAppMessageSnapshot: IWhatsAppMessage,
  correlationIdentifierFallback?: string,
  localeIdentifier?: string,
): Promise<IWhatsAppMessageClassification> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);
  const dictionarySnapshot = ResolveWhatsAppDictionary(localeIdentifier);

  return await TraceExecutionTime(
    MESSAGE_PROCESSOR_MODULE_IDENTIFIER,
    PROCESS_MESSAGE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<IWhatsAppMessageClassification> => {
      const maskedSenderIdentifierLiteral = MaskSensitivePhoneIdentifier(
        incomingWhatsAppMessageSnapshot.from,
      );

      const classificationSnapshot = ClassifyWhatsAppMessagePayload(
        incomingWhatsAppMessageSnapshot,
      );

      const isUnhandledSignalBoolean =
        classificationSnapshot.targetSubsystemLiteral === 'UNHANDLED_SIGNAL_TYPE';

      void EmitTelemetrySignal({
        occurrenceTimestampISO: new Date().toISOString(),
        severityLevelLiteral: isUnhandledSignalBoolean ? 'WARNING' : 'INFO',
        moduleIdentifierLiteral: MESSAGE_PROCESSOR_MODULE_IDENTIFIER,
        operationCodeLiteral: isUnhandledSignalBoolean
          ? UNKNOWN_SIGNAL_OPERATION_CODE
          : SIGNAL_CLASSIFIED_OPERATION_CODE,
        correlationIdentifier,
        messageContentLiteral: isUnhandledSignalBoolean
          ? dictionarySnapshot.logs.UNKNOWN_SIGNAL_TYPE_IGNORED
          : classificationSnapshot.summaryDescriptionLiteral,
        semanticIntentTag: isUnhandledSignalBoolean
          ? 'WHATSAPP_UNHANDLED_SIGNAL_TYPE'
          : 'WHATSAPP_INCOMING_MESSAGE_CLASSIFIED',
        contextMetadataSnapshot: Object.freeze({
          metaMessageIdentifier: classificationSnapshot.metaMessageIdentifier,
          messageTypeLiteral: classificationSnapshot.messageTypeLiteral,
          targetSubsystemLiteral: classificationSnapshot.targetSubsystemLiteral,
          senderIdentityMask: maskedSenderIdentifierLiteral,
          ...classificationSnapshot.classificationMetadata,
        }),
      });

      return classificationSnapshot;
    },
  );
};
