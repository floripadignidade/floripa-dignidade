/**
 * @file apps/floripa-dignidade/src/app/api/presence/sync/schemas/PresenceSyncRequest.schema.ts
 * @section Edge Gateways - Presence Synchronization Request Contract
 * @description Contrato Zod inmutable para la recepción segura de pulsos de presencia
 * ciudadana en `/api/presence/sync` desde `usePresenceTransmissionConnector`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179, ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import {
  AvailabilityStatusSchema,
  DevicePlatformSchema,
} from '@floripa-dignidade/messaging-engine';

/** Límite máximo en bytes para el cuerpo JSON de sincronización de presencia (16 KiB). */
export const MAXIMUM_PRESENCE_SYNC_BODY_BYTES_QUANTITY = 16_384;

/**
 * @name PresenceSyncRequestSchema
 * @description Validador perimetral inmutable de entrada para sincronización de presencia.
 */
export const PresenceSyncRequestSchema = z
  .object({
    citizenIdentifier: z.string().trim().uuid(),
    currentAvailabilityStatus: AvailabilityStatusSchema,
    customStatusMessageLiteral: z.string().trim().max(60).optional(),
    activePushTokenSecret: z.string().trim().min(1).max(512).optional(),
    lastActivePlatformLiteral: DevicePlatformSchema.optional(),
    lastHeartbeatTimestampISO: z.string().datetime(),
    correlationIdentifier: z.string().trim().uuid().optional(),
  })
  .strict()
  .readonly();

export type IPresenceSyncRequest = z.infer<typeof PresenceSyncRequestSchema>;
