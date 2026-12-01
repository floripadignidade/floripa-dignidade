/**
 * @file libs/modules/messaging-engine/src/lib/logic/mappers/ConsolidateUnifiedInboxEvents.ts
 * @section Messaging Logic - Unified Inbox Consolidation Engine (Atom)
 * @description Átomo puro encargado de unificar y ordenar cronológicamente en orden
 * descendente las notificaciones del sistema y mensajes directos del buzón ciudadano.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Mantenibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { IDirectMessage } from '../../schemas/DirectMessage.schema';
import type { ISystemNotification } from '../../schemas/SystemNotification.schema';

import {
  type IUnifiedCommunicationEvent,
  MapMessageToUnifiedEvent,
  MapNotificationToUnifiedEvent,
} from './MapToUnifiedCommunicationEvent';

/**
 * Consolida y ordena descendentemente (LIFO) las alertas institucionales y mensajes directos.
 *
 * @param systemNotificationsCollection - Alertas institucionales recuperadas.
 * @param directMessagesCollection - Mensajes directos recuperados.
 * @param localeIdentifier - Código BCP 47 opcional para encabezados localizados.
 * @returns {readonly IUnifiedCommunicationEvent[]} Flujo cronológico congelado.
 */
export const ConsolidateUnifiedInboxEvents = (
  systemNotificationsCollection: readonly ISystemNotification[],
  directMessagesCollection: readonly IDirectMessage[],
  localeIdentifier?: string,
): IUnifiedCommunicationEvent[] => {
  const unifiedEventsCollection: IUnifiedCommunicationEvent[] = [
    ...systemNotificationsCollection.map(MapNotificationToUnifiedEvent),
    ...directMessagesCollection.map((messageItem) =>
      MapMessageToUnifiedEvent(messageItem, localeIdentifier),
    ),
  ];

  return unifiedEventsCollection.sort(
    (comparisonFirstEventSnapshot, comparisonSecondEventSnapshot) => {
      const firstTimestampNumeric = new Date(comparisonFirstEventSnapshot.timestampISO).getTime();
      const secondTimestampNumeric = new Date(comparisonSecondEventSnapshot.timestampISO).getTime();

      return secondTimestampNumeric - firstTimestampNumeric;
    },
  );
};
