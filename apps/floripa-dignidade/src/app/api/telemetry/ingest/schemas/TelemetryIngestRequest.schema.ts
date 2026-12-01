/**
 * @file apps/floripa-dignidade/src/app/api/telemetry/ingest/schemas/TelemetryIngestRequest.schema.ts
 * @section Telemetry Gateway Contracts - Client Ingest Request Schema (Atom)
 * @description Única Fuente de Verdad (SSOT) para la validación perimetral de señales
 * telemétricas enviadas desde el hardware del ciudadano hacia `/api/telemetry/ingest`.
 * Alinea longitudes máximas con `public.system_telemetry_logs`, impone cuotas SRE
 * anti-DoS sobre lotes y metadatos JSONB, y normaliza señales individuales o en lote
 * hacia el contrato nominal `ITelemetrySignal` (`@floripa-dignidade/telemetry`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import {
  ContentFingerprintSchema,
  CorrelationIdentifierSchema,
  type ITelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  SeverityLevelSchema,
} from '@floripa-dignidade/telemetry';

/** Límite máximo de bytes crudos admitidos por petición en el gateway de telemetría (64 KiB). */
export const MAXIMUM_RAW_TELEMETRY_BODY_BYTES_QUANTITY = 65_536;

/** Cantidad máxima de señales permitidas por lote para proteger la cuota de escritura cloud. */
export const MAXIMUM_TELEMETRY_BATCH_SIZE_QUANTITY = 25;

/** Cantidad máxima de propiedades permitidas dentro de `contextMetadataSnapshot`. */
export const MAXIMUM_CONTEXT_METADATA_KEYS_QUANTITY = 32;

/** Presupuesto máximo UTF-8 (8 KiB) para la serialización JSONB de `contextMetadataSnapshot`. */
export const MAXIMUM_CONTEXT_METADATA_BYTES_QUANTITY = 8_192;

/** Longitud máxima de texto permitida para `messageContentLiteral` por señal. */
export const MAXIMUM_TELEMETRY_MESSAGE_LENGTH_QUANTITY = 2_000;

/** Latencia máxima razonable aceptada en milisegundos (1 hora) para evitar desbordamientos. */
const MAXIMUM_EXECUTION_LATENCY_IN_MILLISECONDS_QUANTITY = 3_600_000;

const utf8TextEncoder = new TextEncoder();

/**
 * Valida que el diccionario de metadatos contextuales no supere la cuota de claves ni bytes UTF-8.
 *
 * @param metadataRecordSnapshot - Mapa de metadatos contextuales capturados en cliente.
 * @returns {boolean} Verdadero si es serializable y se mantiene dentro de los límites SRE.
 */
const validateMetadataByteBudget = (
  metadataRecordSnapshot: Readonly<Record<string, unknown>>,
): boolean => {
  const isKeyCountAllowedBoolean =
    Object.keys(metadataRecordSnapshot).length <= MAXIMUM_CONTEXT_METADATA_KEYS_QUANTITY;

  if (!isKeyCountAllowedBoolean) {
    return false;
  }

  try {
    const serializedMetadataLiteral = JSON.stringify(metadataRecordSnapshot);
    const serializedByteLengthQuantity =
      utf8TextEncoder.encode(serializedMetadataLiteral).byteLength;

    return serializedByteLengthQuantity <= MAXIMUM_CONTEXT_METADATA_BYTES_QUANTITY;
  } catch {
    return false;
  }
};

/**
 * @name ClientTelemetrySignalSchema
 * @description Aduana Zod inmutable para una señal telemétrica individual recibida desde cliente.
 * Sincronizada con `TelemetrySignalSchema` y las restricciones SQL de `system_telemetry_logs`.
 */
export const ClientTelemetrySignalSchema = z
  .object({
    occurrenceTimestampISO: z.string().datetime(),
    severityLevelLiteral: SeverityLevelSchema,
    moduleIdentifierLiteral: z.string().trim().min(3).max(128).pipe(ModuleIdentifierSchema),
    operationCodeLiteral: z.string().trim().min(3).max(128).pipe(OperationCodeSchema),
    correlationIdentifier: CorrelationIdentifierSchema,
    messageContentLiteral: z.string().trim().min(1).max(MAXIMUM_TELEMETRY_MESSAGE_LENGTH_QUANTITY),
    previousEventHashFingerprint: ContentFingerprintSchema.optional(),
    contentHashFingerprint: ContentFingerprintSchema.optional(),
    isEncryptedPayloadBoolean: z.boolean().default(false),
    encryptionInitializationVectorLiteral: z.string().trim().max(64).optional(),
    semanticIntentTag: z.string().trim().min(1).max(128).optional(),
    executionLatencyInMillisecondsQuantity: z
      .number()
      .finite()
      .nonnegative()
      .max(MAXIMUM_EXECUTION_LATENCY_IN_MILLISECONDS_QUANTITY)
      .optional(),
    contextMetadataSnapshot: z
      .record(z.string().trim().min(1).max(64), z.unknown())
      .refine(validateMetadataByteBudget, {
        message: 'CLIENT_TELEMETRY_METADATA_BUDGET_EXCEEDED',
      })
      .optional(),
  })
  .readonly();

/**
 * @interface ITelemetryIngestBatch
 * @description Contrato inmutable de salida normalizado para el lote de señales validadas.
 */
export interface ITelemetryIngestBatch {
  readonly signalsCollection: readonly ITelemetrySignal[];
}

const TelemetryIngestEnvelopeSchema = z
  .object({
    signalsCollection: z
      .array(ClientTelemetrySignalSchema)
      .min(1)
      .max(MAXIMUM_TELEMETRY_BATCH_SIZE_QUANTITY),
  })
  .readonly();

/**
 * @name TelemetryIngestRequestSchema
 * @description Aduana maestra que acepta un arreglo de señales, un sobre `{ signalsCollection }`
 * o una señal individual, normalizando la salida en un lote inmutable acotado.
 */
export const TelemetryIngestRequestSchema = z
  .union([
    z.array(ClientTelemetrySignalSchema).min(1).max(MAXIMUM_TELEMETRY_BATCH_SIZE_QUANTITY),
    TelemetryIngestEnvelopeSchema,
    ClientTelemetrySignalSchema,
  ])
  .transform((validatedPayloadSnapshot): ITelemetryIngestBatch => {
    if (Array.isArray(validatedPayloadSnapshot)) {
      return Object.freeze({
        signalsCollection: Object.freeze([...validatedPayloadSnapshot]),
      });
    }

    if ('signalsCollection' in validatedPayloadSnapshot) {
      return Object.freeze({
        signalsCollection: Object.freeze([...validatedPayloadSnapshot.signalsCollection]),
      });
    }

    return Object.freeze({
      signalsCollection: Object.freeze([validatedPayloadSnapshot]),
    });
  });

export type TTelemetryIngestRequestInput = z.input<typeof TelemetryIngestRequestSchema>;
