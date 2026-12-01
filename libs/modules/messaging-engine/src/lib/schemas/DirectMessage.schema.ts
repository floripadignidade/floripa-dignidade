/**
 * @file libs/modules/messaging-engine/src/lib/schemas/DirectMessage.schema.ts
 * @section Messaging Contracts - Direct Message Schema (SSOT)
 * @description Contrato Zod inmutable para mensajería directa bidireccional enhebrada
 * (Threads) entre operadores institucionales y ciudadanía, alineado con
 * `public.direct_messages_ledger`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y LGPD (Lei 13.709/2018).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

/**
 * Identificador nominal único universal de un mensaje directo.
 */
export const MessageIdentifierSchema = z
  .string()
  .uuid()
  .describe('Identificador UUID v4 del mensaje directo.')
  .brand<'MessageIdentifier'>();

/** Tipo nominal de identificador de mensaje. */
export type MessageIdentifier = z.infer<typeof MessageIdentifierSchema>;

/**
 * Identificador nominal único universal del hilo de conversación.
 */
export const ConversationThreadIdentifierSchema = z
  .string()
  .uuid()
  .describe('Identificador UUID v4 del hilo conversacional.')
  .brand<'ConversationThreadIdentifier'>();

/** Tipo nominal de identificador de hilo. */
export type ConversationThreadIdentifier = z.infer<typeof ConversationThreadIdentifierSchema>;

/**
 * Jerarquía de estados de mensaje directo (entrega, lectura y Soft Delete).
 */
export const MessageStatusSchema = z
  .enum([
    'SENT_TO_SERVER',
    'DELIVERED_TO_DEVICE',
    'READ_BY_RECIPIENT',
    'ARCHIVED_BY_USER',
    'TRASHED_DELETED',
  ])
  .describe('Estado del ciclo de vida de un mensaje directo.');

/**
 * Categorías permitidas de contenido de mensajería directa.
 */
export const MessageContentTypeSchema = z
  .enum(['STANDARD_TEXT', 'RICH_MEDIA_DOCUMENT', 'SYSTEM_ACTION_CARD'])
  .describe('Naturaleza técnica del contenido del mensaje.');

/**
 * Contrato maestro inmutable para la validación y despacho de mensajería directa.
 */
export const DirectMessageSchema = z
  .object({
    messageIdentifier: MessageIdentifierSchema,
    conversationThreadIdentifier: ConversationThreadIdentifierSchema,
    senderIdentityIdentifier: z
      .string()
      .uuid()
      .describe('Identificador UUID del ciudadano u operador emisor.'),
    recipientIdentityIdentifier: z
      .string()
      .uuid()
      .describe('Identificador UUID del ciudadano o canal receptor.'),
    messageContentTypeLiteral: MessageContentTypeSchema.default('STANDARD_TEXT'),
    textContentBodyLiteral: z
      .string()
      .trim()
      .min(1)
      .max(5000, { message: 'MESSAGE_EXCEEDS_MAXIMUM_LENGTH' })
      .describe('Contenido textual del mensaje directo.'),
    attachedMediaIdentifiersCollection: z
      .array(z.string().uuid())
      .max(10, { message: 'MAXIMUM_ATTACHMENTS_EXCEEDED' })
      .readonly()
      .default([])
      .describe('Referencias UUID hacia evidencias multimedia custodiadas.'),
    containsSensitiveInformationBoolean: z
      .boolean()
      .default(true)
      .describe('Indica si el mensaje contiene información sensible bajo LGPD.'),
    currentMessageStatusLiteral: MessageStatusSchema.default('SENT_TO_SERVER'),
    transmissionTimestampISO: z
      .string()
      .datetime()
      .describe('Marca temporal ISO 8601 de recepción en servidor.'),
  })
  .readonly()
  .describe('Contrato maestro inmutable de mensajería directa.');

/** Tipo inmutable de mensaje directo validado. */
export type IDirectMessage = z.infer<typeof DirectMessageSchema>;
/** Tipo unión de estados de mensaje directo. */
export type IMessageStatus = z.infer<typeof MessageStatusSchema>;
/** Tipo unión de categorías de contenido. */
export type IMessageContentType = z.infer<typeof MessageContentTypeSchema>;
