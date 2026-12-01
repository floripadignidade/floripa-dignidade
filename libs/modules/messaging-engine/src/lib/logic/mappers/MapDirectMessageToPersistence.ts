/**
 * @file libs/modules/messaging-engine/src/lib/logic/mappers/MapDirectMessageToPersistence.ts
 * @section Messaging Logic - Direct Message Data Mapper (Atom)
 * @description Átomo de lógica pura encargado de transformar `IDirectMessage` al
 * esquema físico de columnas de `public.direct_messages_ledger` (`database/02_`),
 * garantizando la integridad referencial y la trazabilidad LGPD.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y LGPD (Lei 13.709/2018).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { IDirectMessage } from '../../schemas/DirectMessage.schema';

/**
 * Representación física inmutable en la tabla `public.direct_messages_ledger`.
 */
export interface IDirectMessagePersistenceRecord {
  readonly message_id: string;
  readonly thread_id: string;
  readonly sender_id: string;
  readonly recipient_id: string;
  readonly content_type: string;
  readonly body_text: string;
  readonly attachments_array: readonly string[];
  readonly is_sensitive: boolean;
  readonly current_status: string;
  readonly dispatched_at: string;
  readonly correlation_id: string;
}

/**
 * Transforma un objeto de mensaje directo validado en un registro inmutable para PostgREST.
 *
 * @param validatedMessageData - Carga útil validada tras superar `DirectMessageSchema`.
 * @param correlationIdentifier - Identificador UUID v4 único de trazabilidad distribuida.
 * @returns {IDirectMessagePersistenceRecord} Registro congelado listo para inserción SQL.
 */
export const MapDirectMessageToPersistence = (
  validatedMessageData: IDirectMessage,
  correlationIdentifier: string,
): IDirectMessagePersistenceRecord =>
  Object.freeze({
    message_id: validatedMessageData.messageIdentifier,
    thread_id: validatedMessageData.conversationThreadIdentifier,
    sender_id: validatedMessageData.senderIdentityIdentifier,
    recipient_id: validatedMessageData.recipientIdentityIdentifier,
    content_type: validatedMessageData.messageContentTypeLiteral,
    body_text: validatedMessageData.textContentBodyLiteral,
    attachments_array: validatedMessageData.attachedMediaIdentifiersCollection,
    is_sensitive: validatedMessageData.containsSensitiveInformationBoolean,
    current_status: validatedMessageData.currentMessageStatusLiteral,
    dispatched_at: validatedMessageData.transmissionTimestampISO,
    correlation_id: correlationIdentifier,
  });
