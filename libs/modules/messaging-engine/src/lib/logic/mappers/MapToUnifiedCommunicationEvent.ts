/**
 * @file libs/modules/messaging-engine/src/lib/logic/mappers/MapToUnifiedCommunicationEvent.ts
 * @section Messaging Logic - Unified Event Mapper (Atom)
 * @description Átomo polimórfico que unifica alertas del sistema y mensajes directos en un
 * contrato visual cronológico común con encabezados localizados (`ResolveMessagingDictionary`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y ADR 0030.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { ResolveMessagingDictionary } from '../../i18n/ResolveMessagingDictionary';
import type { IDirectMessage } from '../../schemas/DirectMessage.schema';
import type { ISystemNotification } from '../../schemas/SystemNotification.schema';

/**
 * Contrato visual unificado para el renderizado del buzón ciudadano.
 */
export interface IUnifiedCommunicationEvent {
  readonly eventIdentifier: string;
  readonly eventType: 'SYSTEM_NOTIFICATION' | 'DIRECT_MESSAGE';
  readonly timestampISO: string;
  readonly headlineTitleLiteral: string;
  readonly previewSnippetLiteral: string;
  readonly interactionStatus: 'UNREAD' | 'READ' | 'ARCHIVED';
  readonly actionRouteLiteral: string;
  readonly isCriticalBoolean: boolean;
}

/**
 * Mapea una notificación institucional del sistema al contrato unificado de buzón.
 */
export const MapNotificationToUnifiedEvent = (
  notification: ISystemNotification,
): IUnifiedCommunicationEvent =>
  Object.freeze({
    eventIdentifier: notification.notificationIdentifier,
    eventType: 'SYSTEM_NOTIFICATION',
    timestampISO: notification.dispatchTimestampISO,
    headlineTitleLiteral: notification.headlineTitleLiteral,
    previewSnippetLiteral: notification.contentBodyLiteral.substring(0, 80),
    interactionStatus:
      notification.interactionStatusLiteral === 'DELIVERED_UNREAD' ? 'UNREAD' : 'READ',
    actionRouteLiteral: notification.targetActionRouteLiteral ?? '/',
    isCriticalBoolean:
      notification.notificationPriorityLiteral === 'CRITICAL_ALERT' ||
      notification.notificationPriorityLiteral === 'EMERGENCY_BROADCAST',
  });

/**
 * Mapea un mensaje directo al contrato unificado de buzón con título localizado.
 */
export const MapMessageToUnifiedEvent = (
  message: IDirectMessage,
  localeIdentifier?: string,
): IUnifiedCommunicationEvent => {
  const dictionarySnapshot = ResolveMessagingDictionary(localeIdentifier);

  return Object.freeze({
    eventIdentifier: message.messageIdentifier,
    eventType: 'DIRECT_MESSAGE',
    timestampISO: message.transmissionTimestampISO,
    headlineTitleLiteral: dictionarySnapshot.interface.directMessageHeadlineLiteral,
    previewSnippetLiteral: message.textContentBodyLiteral.substring(0, 80),
    interactionStatus:
      message.currentMessageStatusLiteral === 'READ_BY_RECIPIENT' ? 'READ' : 'UNREAD',
    actionRouteLiteral: `/mensagens/${message.conversationThreadIdentifier}`,
    isCriticalBoolean: message.containsSensitiveInformationBoolean,
  });
};
