/**
 * @file apps/floripa-dignidade/src/app/api/analytics/events/schemas/AnalyticsEventIngestRequest.schema.ts
 * @section Edge Gateways - Analytics Event Ingest Request Contracts
 * @description Contratos Zod para validar la carga útil recibida en el endpoint de analítica.
 * Impone cuotas de tamaño, límites de atributos y control anti-DoS en el perímetro Edge.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Seguridad y Rendimiento).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import { AnalyticsEventSchema, UserIdentifierSchema } from '@floripa-dignidade/analytics';

/**
 * @constant MAXIMUM_RAW_ANALYTICS_BODY_BYTES_QUANTITY
 * @description Límite físico en bytes para el cuerpo de la petición de analítica (16 KiB).
 */
export const MAXIMUM_RAW_ANALYTICS_BODY_BYTES_QUANTITY = 16_384;

/**
 * @constant MAXIMUM_PAYLOAD_BYTES_QUANTITY
 * @description Alias de compatibilidad nominal para la cuota de cuerpo crudo (16 KiB).
 */
export const MAXIMUM_PAYLOAD_BYTES_QUANTITY = MAXIMUM_RAW_ANALYTICS_BODY_BYTES_QUANTITY;

/**
 * @constant MAXIMUM_EVENT_PAYLOAD_KEYS_QUANTITY
 * @description Límite de claves permitidas en el diccionario de metadatos del evento.
 */
export const MAXIMUM_EVENT_PAYLOAD_KEYS_QUANTITY = 32;

/**
 * @constant MAXIMUM_METADATA_SERIALIZED_BYTES_QUANTITY
 * @description Límite en bytes para el payload serializado del evento (8 KiB).
 */
export const MAXIMUM_METADATA_SERIALIZED_BYTES_QUANTITY = 8_192;

/**
 * @name AnalyticsEventNameSchema
 * @description Reutilización del catálogo canónico de eventos analíticos del módulo core.
 */
export const AnalyticsEventNameSchema = AnalyticsEventSchema.unwrap().shape.eventName;

export type TAnalyticsEventName = z.infer<typeof AnalyticsEventNameSchema>;

/**
 * @name AnalyticsEventPayloadSchema
 * @description Esquema de metadatos arbitrarios del evento analítico.
 */
export const AnalyticsEventPayloadSchema = AnalyticsEventSchema.unwrap().shape.eventPayload;

export type TAnalyticsEventPayload = z.infer<typeof AnalyticsEventPayloadSchema>;

/**
 * @name AnalyticsEventIngestRequestSchema
 * @description Contrato estricto para validar el payload JSON entrante en `/api/analytics/events`.
 */
export const AnalyticsEventIngestRequestSchema = z
  .object({
    eventName: AnalyticsEventNameSchema,
    userIdentifier: UserIdentifierSchema.optional(),
    eventPayload: AnalyticsEventPayloadSchema.refine(
      (payloadRecord: Record<string, unknown>) =>
        Object.keys(payloadRecord).length <= MAXIMUM_EVENT_PAYLOAD_KEYS_QUANTITY,
      {
        message: 'PAYLOAD_KEYS_EXCEED_QUOTA_LIMIT',
      },
    ).refine(
      (payloadRecord: Record<string, unknown>) => {
        try {
          const serializedPayloadLengthInBytesQuantity = new TextEncoder().encode(
            JSON.stringify(payloadRecord),
          ).length;
          return (
            serializedPayloadLengthInBytesQuantity <= MAXIMUM_METADATA_SERIALIZED_BYTES_QUANTITY
          );
        } catch {
          return false;
        }
      },
      {
        message: 'PAYLOAD_BYTE_SIZE_EXCEEDS_QUOTA_LIMIT',
      },
    ),
    capturedAtMilliseconds: z
      .number()
      .int()
      .positive()
      .describe('Marca temporal Epoch en milisegundos de la captura.'),
    correlationIdentifier: z
      .string()
      .uuid()
      .describe('Identificador UUID v4 de correlación distribuida.'),
  })
  .strict()
  .readonly();

export type IAnalyticsEventIngestRequest = z.infer<typeof AnalyticsEventIngestRequestSchema>;
