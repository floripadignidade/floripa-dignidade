/**
 * @file libs/modules/messaging-engine/src/lib/logic/mappers/MapNotificationToLedgerRecord.ts
 * @section Messaging Logic - Notification Data Mapper (Atom)
 * @description Átomo de lógica pura encargado de transformar `ISystemNotification` al
 * esquema físico de `public.system_notifications_ledger` (`database/02_`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Mantenibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { ISystemNotification } from '../../schemas/SystemNotification.schema';

/**
 * Representación física inmutable en la tabla `public.system_notifications_ledger`.
 */
export interface INotificationLedgerRecord {
  readonly notification_id: string;
  readonly recipient_id: string;
  readonly priority_level: string;
  readonly category_tag: string;
  readonly headline_text: string;
  readonly body_content: string;
  readonly action_route: string | null | undefined;
  readonly interaction_status: string;
  readonly dispatched_at: string;
  readonly correlation_id: string;
}

/**
 * Transforma una notificación validada en un registro listo para inserción PostgREST.
 *
 * @param notificationSnapshot - Alerta institucional validada contra `SystemNotificationSchema`.
 * @param correlationIdentifier - UUID v4 de trazabilidad distribuida.
 * @returns {INotificationLedgerRecord} Registro congelado de base de datos.
 */
export const MapNotificationToLedgerRecord = (
  notificationSnapshot: ISystemNotification,
  correlationIdentifier: string,
): INotificationLedgerRecord =>
  Object.freeze({
    notification_id: notificationSnapshot.notificationIdentifier,
    recipient_id: notificationSnapshot.targetRecipientIdentifierLiteral,
    priority_level: notificationSnapshot.notificationPriorityLiteral,
    category_tag: notificationSnapshot.notificationCategoryLiteral,
    headline_text: notificationSnapshot.headlineTitleLiteral,
    body_content: notificationSnapshot.contentBodyLiteral,
    action_route: notificationSnapshot.targetActionRouteLiteral,
    interaction_status: notificationSnapshot.interactionStatusLiteral,
    dispatched_at: notificationSnapshot.dispatchTimestampISO,
    correlation_id: correlationIdentifier,
  });
