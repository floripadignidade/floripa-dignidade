/**
 * @file libs/modules/messaging-engine/src/lib/schemas/SystemNotification.schema.ts
 * @section Messaging Contracts - System Notification Schema (SSOT)
 * @description Contrato Zod inmutable para alertas institucionales del sistema, con soporte
 * de entrega P2P y difusión global (`GLOBAL_BROADCAST`), alineado con
 * `public.system_notifications_ledger`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

/**
 * Identificador nominal único universal para alertas del sistema.
 */
export const NotificationIdentifierSchema = z
  .string()
  .uuid()
  .describe('Identificador único universal de la alerta institucional.')
  .brand<'NotificationIdentifier'>();

/**
 * Tipo nominal de identificador de notificación.
 */
export type NotificationIdentifier = z.infer<typeof NotificationIdentifierSchema>;

/**
 * Jerarquía de prioridad operativa para tratamiento visual y envío multicanal.
 */
export const NotificationPrioritySchema = z
  .enum(['ROUTINE_INFO', 'MODERATE_WARNING', 'CRITICAL_ALERT', 'EMERGENCY_BROADCAST'])
  .describe('Nivel de prioridad operativa de la alerta.');

/**
 * Categorías semánticas para filtrado ciudadano de comunicaciones.
 */
export const NotificationCategorySchema = z
  .enum(['HUMAN_RIGHTS_UPDATE', 'TERRITORIAL_ALERT', 'INSTITUTIONAL_MESSAGE', 'SYSTEM_MAINTENANCE'])
  .describe('Clasificación taxonómica de la notificación.');

/**
 * Máquina de estados de interacción ciudadana (Protocolo Soft Delete).
 */
export const NotificationInteractionStatusSchema = z
  .enum(['DELIVERED_UNREAD', 'ACKNOWLEDGED_READ', 'ARCHIVED_SILENT', 'TRASHED_DELETED'])
  .describe('Estado del ciclo de vida de la interacción ciudadana.');

/**
 * Contrato maestro inmutable para alertas institucionales.
 */
export const SystemNotificationSchema = z
  .object({
    notificationIdentifier: NotificationIdentifierSchema,
    targetRecipientIdentifierLiteral: z
      .string()
      .trim()
      .min(1)
      .max(128)
      .describe('UUID del ciudadano destino o constante GLOBAL_BROADCAST.'),
    notificationPriorityLiteral: NotificationPrioritySchema,
    notificationCategoryLiteral: NotificationCategorySchema,
    headlineTitleLiteral: z
      .string()
      .trim()
      .min(3)
      .max(120)
      .describe('Título breve de la notificación.'),
    contentBodyLiteral: z
      .string()
      .trim()
      .min(5)
      .max(500)
      .describe('Descripción o cuerpo argumentativo de la alerta.'),
    targetActionRouteLiteral: z
      .string()
      .trim()
      .max(255)
      .nullable()
      .optional()
      .describe('Ruta interna para redirección al interactuar con la alerta.'),
    interactionStatusLiteral: NotificationInteractionStatusSchema.default('DELIVERED_UNREAD'),
    dispatchTimestampISO: z
      .string()
      .datetime()
      .describe('Marca temporal ISO 8601 de emisión en servidor.'),
    acknowledgedTimestampISO: z
      .string()
      .datetime()
      .nullable()
      .optional()
      .describe('Marca temporal ISO 8601 de confirmación de lectura.'),
  })
  .readonly()
  .describe('Contrato maestro inmutable de alertas de sistema.');

/** Tipo inmutable inferido de una alerta institucional. */
export type ISystemNotification = z.infer<typeof SystemNotificationSchema>;
/** Tipo unión de prioridad de notificación. */
export type INotificationPriority = z.infer<typeof NotificationPrioritySchema>;
/** Tipo unión de estado de interacción de notificación. */
export type INotificationInteractionStatus = z.infer<typeof NotificationInteractionStatusSchema>;
