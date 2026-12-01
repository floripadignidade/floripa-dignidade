/**
 * @file libs/modules/whatsapp/communication-service/src/lib/logic/atomic/ClassifyWhatsAppMessagePayload.ts
 * @section WhatsApp Logic - Message Payload Classifier (Atom)
 * @description Átomo de lógica pura encargado de clasificar el tipo de mensaje entrante
 * de Meta WhatsApp Cloud API mediante mapa inmutable de estrategias hacia los subsistemas
 * del ecosistema con salidas certificadas por Zod.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Isomorphic).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Modularidad y Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { ValidationException } from '@floripa-dignidade/exceptions';

import type { IWhatsAppMessage } from '../../schemas/WhatsAppWebhook.schema';
import {
  type IWhatsAppMessageClassification,
  WhatsAppMessageClassificationSchema,
} from './schemas/WhatsAppMessageClassification.schema';

type TMessageClassifierStrategy = (
  messageSnapshot: IWhatsAppMessage,
) => IWhatsAppMessageClassification;

interface IExtractedMediaAssetSummary {
  readonly id?: string | undefined;
  readonly mime_type?: string | undefined;
  readonly sha256?: string | undefined;
}

const resolveIncomingMediaAssetAction = (
  messageSnapshot: IWhatsAppMessage,
): IExtractedMediaAssetSummary | undefined =>
  [
    messageSnapshot.image,
    messageSnapshot.video,
    messageSnapshot.audio,
    messageSnapshot.voice,
    messageSnapshot.document,
  ].find((mediaCandidate) => mediaCandidate !== undefined);

const classifyTextMessageStrategy: TMessageClassifierStrategy = (messageSnapshot) => {
  const sanitizedTextBodyLiteral = (messageSnapshot.text?.body ?? '').trim();
  const hasBodyContentBoolean = sanitizedTextBodyLiteral.length > 0;

  return WhatsAppMessageClassificationSchema.parse({
    metaMessageIdentifier: messageSnapshot.id,
    messageTypeLiteral: messageSnapshot.type,
    targetSubsystemLiteral: 'HUMAN_RIGHTS_TEXT_EVALUATION',
    hasExtractableContentBoolean: hasBodyContentBoolean,
    summaryDescriptionLiteral: 'Mensaje de texto ciudadano para triaje de derechos humanos.',
    classificationMetadata: Object.freeze({
      characterCountQuantity: sanitizedTextBodyLiteral.length,
      hasBodyContentBoolean,
    }),
  });
};

const classifyMediaMessageStrategy: TMessageClassifierStrategy = (messageSnapshot) => {
  const mediaPayloadSnapshot = resolveIncomingMediaAssetAction(messageSnapshot);

  return WhatsAppMessageClassificationSchema.parse({
    metaMessageIdentifier: messageSnapshot.id,
    messageTypeLiteral: messageSnapshot.type,
    targetSubsystemLiteral: 'FORENSIC_MULTIMEDIA_EVIDENCE',
    hasExtractableContentBoolean: Boolean(mediaPayloadSnapshot?.id),
    summaryDescriptionLiteral: `Evidencia multimedia ciudadana (${messageSnapshot.type}) para custodia institucional.`,
    classificationMetadata: Object.freeze({
      mediaAssetIdentifier: mediaPayloadSnapshot?.id ?? 'UNKNOWN_MEDIA_ID',
      mimeTypeLiteral: mediaPayloadSnapshot?.mime_type ?? 'application/octet-stream',
      hasIntegrityHashBoolean: Boolean(mediaPayloadSnapshot?.sha256),
    }),
  });
};

const classifyLocationMessageStrategy: TMessageClassifierStrategy = (messageSnapshot) => {
  const locationSnapshot = messageSnapshot.location;

  return WhatsAppMessageClassificationSchema.parse({
    metaMessageIdentifier: messageSnapshot.id,
    messageTypeLiteral: messageSnapshot.type,
    targetSubsystemLiteral: 'TERRITORIAL_VULNERABILITY_POINT',
    hasExtractableContentBoolean:
      typeof locationSnapshot?.latitude === 'number' &&
      typeof locationSnapshot?.longitude === 'number',
    summaryDescriptionLiteral:
      'Coordenada geográfica ciudadana para mapeo de vulnerabilidad territorial.',
    classificationMetadata: Object.freeze({
      latitudeNumeric: locationSnapshot?.latitude ?? 0,
      longitudeNumeric: locationSnapshot?.longitude ?? 0,
      hasPlaceNameBoolean: Boolean(locationSnapshot?.name),
    }),
  });
};

const classifyInteractionPulseStrategy: TMessageClassifierStrategy = (messageSnapshot) =>
  WhatsAppMessageClassificationSchema.parse({
    metaMessageIdentifier: messageSnapshot.id,
    messageTypeLiteral: messageSnapshot.type,
    targetSubsystemLiteral: 'CIVIC_INTERACTION_PULSE',
    hasExtractableContentBoolean: true,
    summaryDescriptionLiteral: `Interacción o reacción ciudadana (${messageSnapshot.type}).`,
    classificationMetadata: Object.freeze({
      interactionTypeLiteral: messageSnapshot.type,
    }),
  });

const classifyUnhandledSignalStrategy: TMessageClassifierStrategy = (messageSnapshot) =>
  WhatsAppMessageClassificationSchema.parse({
    metaMessageIdentifier: messageSnapshot.id,
    messageTypeLiteral: messageSnapshot.type,
    targetSubsystemLiteral: 'UNHANDLED_SIGNAL_TYPE',
    hasExtractableContentBoolean: false,
    summaryDescriptionLiteral: `Señal no clasificada recibida de Meta WhatsApp: [${messageSnapshot.type}].`,
    classificationMetadata: Object.freeze({
      unhandledTypeLiteral: messageSnapshot.type,
    }),
  });

const MESSAGE_CLASSIFIER_STRATEGIES_REGISTRY: ReadonlyMap<string, TMessageClassifierStrategy> =
  new Map<string, TMessageClassifierStrategy>([
    ['text', classifyTextMessageStrategy],
    ['image', classifyMediaMessageStrategy],
    ['video', classifyMediaMessageStrategy],
    ['audio', classifyMediaMessageStrategy],
    ['voice', classifyMediaMessageStrategy],
    ['document', classifyMediaMessageStrategy],
    ['location', classifyLocationMessageStrategy],
    ['reaction', classifyInteractionPulseStrategy],
    ['interactive', classifyInteractionPulseStrategy],
    ['button', classifyInteractionPulseStrategy],
  ]);

/**
 * Clasifica de forma determinista el mensaje recibido según su medio y propósito funcional.
 */
export const ClassifyWhatsAppMessagePayload = (
  messageSnapshot: IWhatsAppMessage,
): IWhatsAppMessageClassification => {
  if (!messageSnapshot || !messageSnapshot.id || !messageSnapshot.type) {
    throw new ValidationException('WHATSAPP_MESSAGE_CLASSIFICATION_INPUT_INVALID', {
      hasMessageIdBoolean: Boolean(messageSnapshot?.id),
      hasMessageTypeBoolean: Boolean(messageSnapshot?.type),
    });
  }

  const classifierStrategyAction =
    MESSAGE_CLASSIFIER_STRATEGIES_REGISTRY.get(messageSnapshot.type) ??
    classifyUnhandledSignalStrategy;

  return classifierStrategyAction(messageSnapshot);
};
