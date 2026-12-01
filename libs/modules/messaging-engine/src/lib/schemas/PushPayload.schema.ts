/**
 * @file libs/modules/messaging-engine/src/lib/schemas/PushPayload.schema.ts
 * @section Messaging Contracts - Web Push Payload Schema (SSOT)
 * @description Contrato Zod inmutable para el envío de alertas visuales al Service Worker
 * de la PWA en el dispositivo ciudadano.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

/**
 * Contrato maestro inmutable para payloads de notificación Web Push.
 */
export const PushPayloadSchema = z
  .object({
    notificationHeadlineLiteral: z
      .string()
      .trim()
      .min(1)
      .max(60)
      .describe('Título breve mostrado en la notificación del sistema operativo.'),
    notificationBodyLiteral: z
      .string()
      .trim()
      .min(1)
      .max(120)
      .describe('Resumen breve del evento para pantalla bloqueada.'),
    targetInteractionPathLiteral: z
      .string()
      .trim()
      .min(1)
      .describe('Ruta interna de destino al pulsar la notificación.'),
    iconSourcePathLiteral: z
      .string()
      .trim()
      .default('/brand/icon-192x192.png')
      .describe('Ruta del icono institucional mostrado junto a la alerta.'),
    notificationTagIdentifier: z
      .string()
      .trim()
      .min(1)
      .describe('Etiqueta de agrupación para evitar duplicados en bandeja del dispositivo.'),
  })
  .readonly()
  .describe('Contrato inmutable de notificación Web Push PWA.');

/** Tipo inmutable de payload Web Push validado. */
export type IPushPayload = z.infer<typeof PushPayloadSchema>;
