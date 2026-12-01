/**
 * @file libs/modules/whatsapp/communication-service/src/lib/schemas/WhatsAppMessageContentSchemas.schema.ts
 * @section WhatsApp Contracts - Message Content Sub-Schemas
 * @description Sub-esquemas Zod inmutables para los distintos tipos de contenido de
 * Meta WhatsApp Cloud API (`text`, `location`, `media`, `reaction`, `interactive`,
 * `button`, `contacts`, `order`, `system`, `context`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Isomorphic).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

export const WhatsAppTextMessageContentSchema = z
  .object({
    body: z.string().min(1).describe('Cuerpo del mensaje de texto enviado por el ciudadano.'),
  })
  .readonly();

export const WhatsAppLocationMessageContentSchema = z
  .object({
    latitude: z.number().min(-90).max(90).describe('Latitud decimal acotada (-90 a 90).'),
    longitude: z.number().min(-180).max(180).describe('Longitud decimal acotada (-180 a 180).'),
    name: z.string().optional().describe('Nombre del lugar si está disponible.'),
    address: z.string().optional().describe('Dirección física aproximada.'),
  })
  .readonly();

export const WhatsAppMediaMessageContentSchema = z
  .object({
    id: z.string().trim().min(1).describe('Identificador del activo multimedia en Meta.'),
    mime_type: z.string().trim().min(1).describe('Tipo MIME declarado para el archivo.'),
    sha256: z.string().optional().describe('Resumen SHA-256 enviado por Meta.'),
    caption: z.string().optional().describe('Texto adjunto opcional.'),
    filename: z.string().optional().describe('Nombre de archivo original en document.'),
    animated: z.boolean().optional().describe('Indica si un sticker es animado.'),
  })
  .readonly();

export const WhatsAppReactionMessageContentSchema = z
  .object({
    message_id: z.string().trim().min(1).describe('WAMID del mensaje reaccionado.'),
    emoji: z.string().optional().describe('Emoji Unicode de la reacción.'),
  })
  .readonly();

const WhatsAppInteractiveReplyItemSchema = z
  .object({
    id: z.string().trim().min(1).describe('Identificador del botón o fila seleccionada.'),
    title: z.string().trim().min(1).describe('Título visible seleccionado.'),
    description: z.string().optional().describe('Descripción opcional en listas.'),
  })
  .readonly();

export const WhatsAppInteractiveMessageContentSchema = z
  .object({
    type: z.string().trim().min(1).describe('Subtipo interactivo (button_reply, list_reply).'),
    button_reply: WhatsAppInteractiveReplyItemSchema.optional(),
    list_reply: WhatsAppInteractiveReplyItemSchema.optional(),
    nfm_reply: z
      .object({
        response_json: z.string(),
        body: z.string().optional(),
        name: z.string().optional(),
      })
      .readonly()
      .optional(),
  })
  .readonly();

export const WhatsAppButtonMessageContentSchema = z
  .object({
    payload: z.string().describe('Carga útil del botón rápido de plantilla.'),
    text: z.string().describe('Texto visible del botón pulsado.'),
  })
  .readonly();

export const WhatsAppMessageContextSchema = z
  .object({
    from: z.string().optional().describe('Remitente del mensaje original citado.'),
    id: z.string().optional().describe('WAMID del mensaje original respondido.'),
  })
  .readonly();

export const WhatsAppContactItemSchema = z
  .object({
    name: z
      .object({
        formatted_name: z.string().trim().min(1),
        first_name: z.string().optional(),
        last_name: z.string().optional(),
      })
      .readonly(),
    phones: z
      .array(
        z
          .object({
            phone: z.string().optional(),
            type: z.string().optional(),
            wa_id: z.string().optional(),
          })
          .readonly(),
      )
      .readonly()
      .optional(),
  })
  .readonly();

export const WhatsAppOrderMessageContentSchema = z
  .object({
    catalog_id: z.string().trim().min(1),
    text: z.string().optional(),
    product_items: z
      .array(
        z
          .object({
            product_retailer_id: z.string().trim().min(1),
            quantity: z.number().int().positive(),
            item_price: z.number().nonnegative(),
            currency: z.string().trim().min(1),
          })
          .readonly(),
      )
      .readonly(),
  })
  .readonly();

export const WhatsAppSystemMessageContentSchema = z
  .object({
    body: z.string().optional(),
    identity: z.string().optional(),
    new_wa_id: z.string().optional(),
    wa_id: z.string().optional(),
    type: z.string().optional(),
    customer: z.string().optional(),
  })
  .readonly();
