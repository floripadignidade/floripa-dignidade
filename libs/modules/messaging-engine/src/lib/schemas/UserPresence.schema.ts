/**
 * @file libs/modules/messaging-engine/src/lib/schemas/UserPresence.schema.ts
 * @section Messaging Contracts - User Presence & Platform Schema (SSOT)
 * @description Contrato Zod inmutable para el estado de disponibilidad en tiempo real,
 * plataforma activa y token de suscripción Web Push, alineado con `public.user_presence_ledger`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

/**
 * Catálogo inmutable de estados de disponibilidad ciudadana.
 */
export const AvailabilityStatusSchema = z
  .enum(['ONLINE', 'AWAY', 'DO_NOT_DISTURB', 'OFFLINE'])
  .describe('Estado de disponibilidad reportado en tiempo real.');

/**
 * Clasificación de plataforma física de origen.
 */
export const DevicePlatformSchema = z
  .enum(['WEB_DESKTOP', 'PWA_MOBILE_ANDROID', 'PWA_MOBILE_APPLE', 'NATIVE_TABLET'])
  .describe('Clasificación técnica del entorno de ejecución del cliente.');

/**
 * Contrato maestro inmutable para la actualización de presencia ciudadana.
 */
export const UserPresenceSchema = z
  .object({
    citizenIdentifier: z
      .string()
      .uuid()
      .describe('UUID v4 del ciudadano propietario del registro de presencia.'),
    currentAvailabilityStatus: AvailabilityStatusSchema.default('OFFLINE'),
    customStatusMessageLiteral: z
      .string()
      .trim()
      .max(60)
      .optional()
      .describe('Mensaje corto opcional de estado visible.'),
    lastActivePlatformLiteral: DevicePlatformSchema.optional(),
    activePushSubscriptionTokenSecret: z
      .string()
      .trim()
      .min(1)
      .optional()
      .describe('Token de suscripción para el canal Web Push PWA.'),
    isPresencePubliclyVisibleBoolean: z
      .boolean()
      .default(true)
      .describe('Indica si la presencia puede mostrarse a miembros autorizados.'),
    lastHeartbeatTimestampISO: z
      .string()
      .datetime()
      .describe('Marca temporal ISO 8601 de la última señal de vida.'),
  })
  .readonly()
  .describe('Contrato maestro inmutable de presencia y disponibilidad.');

/** Tipo inmutable de presencia validada. */
export type IUserPresence = z.infer<typeof UserPresenceSchema>;
/** Tipo unión de estados de disponibilidad. */
export type TAvailabilityStatus = z.infer<typeof AvailabilityStatusSchema>;
/** Tipo unión de plataformas físicas soportadas. */
export type TDevicePlatform = z.infer<typeof DevicePlatformSchema>;
