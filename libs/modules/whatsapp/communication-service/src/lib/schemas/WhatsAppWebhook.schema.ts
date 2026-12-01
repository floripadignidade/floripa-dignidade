/**
 * @file libs/modules/whatsapp/communication-service/src/lib/schemas/WhatsAppWebhook.schema.ts
 * @section WhatsApp Contracts - Webhook Payload Schema (SSOT)
 * @description Contrato Zod inmutable para validar y tipar eventos entrantes de la
 * API oficial de Meta WhatsApp Cloud API (`whatsapp_business_account`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Isomorphic).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad y Seguridad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import {
  WhatsAppButtonMessageContentSchema,
  WhatsAppContactItemSchema,
  WhatsAppInteractiveMessageContentSchema,
  WhatsAppLocationMessageContentSchema,
  WhatsAppMediaMessageContentSchema,
  WhatsAppMessageContextSchema,
  WhatsAppOrderMessageContentSchema,
  WhatsAppReactionMessageContentSchema,
  WhatsAppSystemMessageContentSchema,
  WhatsAppTextMessageContentSchema,
} from './WhatsAppMessageContentSchemas.schema';

/**
 * Catálogo oficial de tipos de mensaje admitidos por Meta WhatsApp Cloud API.
 */
export const WhatsAppMessageTypeSchema = z
  .enum([
    'text',
    'image',
    'video',
    'audio',
    'voice',
    'location',
    'document',
    'reaction',
    'interactive',
    'button',
    'sticker',
    'contacts',
    'order',
    'system',
    'unsupported',
    'unknown',
  ])
  .describe('Categoría técnica oficial del mensaje recibido desde Meta WhatsApp Cloud API.');

export type TWhatsAppMessageType = z.infer<typeof WhatsAppMessageTypeSchema>;

/**
 * Contrato estructural inmutable para un mensaje individual en el webhook de Meta.
 */
export const WhatsAppMessageSchema = z
  .object({
    from: z.string().trim().min(1).describe('Identificador del remitente en formato E.164.'),
    id: z.string().trim().min(1).describe('Identificador WAMID único del mensaje en Meta.'),
    timestamp: z.string().trim().min(1).describe('Marca temporal Unix Epoch en segundos.'),
    type: WhatsAppMessageTypeSchema,
    context: WhatsAppMessageContextSchema.optional(),
    text: WhatsAppTextMessageContentSchema.optional(),
    location: WhatsAppLocationMessageContentSchema.optional(),
    image: WhatsAppMediaMessageContentSchema.optional(),
    voice: WhatsAppMediaMessageContentSchema.optional(),
    audio: WhatsAppMediaMessageContentSchema.optional(),
    video: WhatsAppMediaMessageContentSchema.optional(),
    document: WhatsAppMediaMessageContentSchema.optional(),
    sticker: WhatsAppMediaMessageContentSchema.optional(),
    reaction: WhatsAppReactionMessageContentSchema.optional(),
    interactive: WhatsAppInteractiveMessageContentSchema.optional(),
    button: WhatsAppButtonMessageContentSchema.optional(),
    contacts: z.array(WhatsAppContactItemSchema).readonly().optional(),
    order: WhatsAppOrderMessageContentSchema.optional(),
    system: WhatsAppSystemMessageContentSchema.optional(),
  })
  .readonly()
  .describe('Mensaje individual normalizado dentro del sobre WABA.');

/**
 * Contrato raíz inmutable para la carga útil completa enviada por Meta Webhooks.
 */
export const WhatsAppWebhookPayloadSchema = z
  .object({
    object: z
      .literal('whatsapp_business_account')
      .describe('Identificador de origen de suscripción WABA.'),
    entry: z
      .array(
        z
          .object({
            id: z.string().trim().min(1).describe('Identificador de cuenta WhatsApp Business.'),
            changes: z
              .array(
                z
                  .object({
                    value: z
                      .object({
                        messaging_product: z.literal('whatsapp'),
                        metadata: z
                          .object({
                            display_phone_number: z.string().trim().min(1),
                            phone_number_id: z.string().trim().min(1),
                          })
                          .readonly(),
                        messages: z
                          .array(WhatsAppMessageSchema)
                          .readonly()
                          .optional()
                          .describe('Colección de mensajes entrantes recibidos.'),
                        statuses: z
                          .array(z.unknown())
                          .readonly()
                          .optional()
                          .describe('Eventos de actualización de estado validados por átomo.'),
                      })
                      .readonly(),
                    field: z.literal('messages'),
                  })
                  .readonly(),
              )
              .readonly(),
          })
          .readonly(),
      )
      .readonly(),
  })
  .readonly()
  .describe('Contrato raíz inmutable de payload Meta WhatsApp Business.');

export type IWhatsAppMessage = z.infer<typeof WhatsAppMessageSchema>;
export type IWhatsAppWebhookPayload = z.infer<typeof WhatsAppWebhookPayloadSchema>;
