/**
 * @file libs/core/telemetry/src/lib/logic/drivers/TransmitClientTelemetryBatch.ts
 * @section Telemetry Drivers - Browser Gateway Transport (Atom)
 * @description Átomo isomórfico encargado de transmitir lotes de señales telemétricas
 * desde el navegador hacia el endpoint perimetral `/api/telemetry/ingest`. Fragmenta
 * acumulaciones offline en lotes de hasta 20 señales, respeta el presupuesto `keepalive`
 * de los navegadores (< 60 KiB) y verifica explícitamente `networkResponse.ok` para evitar
 * borrados prematuros del almacenamiento local ante fallos de red.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { ITelemetrySignal } from '../../schemas/TelemetrySignal.schema';
import { GenerateCorrelationIdentifier } from '../atomic/GenerateCorrelationIdentifier';

const DEFAULT_CLIENT_TELEMETRY_INGEST_ENDPOINT_LITERAL = '/api/telemetry/ingest';
const MAXIMUM_SIGNALS_PER_INGEST_CHUNK_QUANTITY = 20;
const MAXIMUM_KEEPALIVE_BODY_BYTES_QUANTITY = 60_000;
const CLIENT_INGEST_TIMEOUT_IN_MILLISECONDS_QUANTITY = 8_000;

const UTF8_TEXT_ENCODER = new TextEncoder();

/**
 * Segmenta una colección de señales en sub-lotes ordenados de tamaño acotado.
 *
 * @param telemetrySignalsCollection - Colección completa de señales pendientes de sincronización.
 * @returns {readonly (readonly ITelemetrySignal[])[]} Sub-lotes inmutables respetando orden cronológico.
 */
const chunkTelemetrySignalsCollection = (
  telemetrySignalsCollection: readonly ITelemetrySignal[],
): readonly (readonly ITelemetrySignal[])[] => {
  const chunkedBatchesCollection: (readonly ITelemetrySignal[])[] = [];

  for (
    let startIndexNumeric = 0;
    startIndexNumeric < telemetrySignalsCollection.length;
    startIndexNumeric += MAXIMUM_SIGNALS_PER_INGEST_CHUNK_QUANTITY
  ) {
    chunkedBatchesCollection.push(
      telemetrySignalsCollection.slice(
        startIndexNumeric,
        startIndexNumeric + MAXIMUM_SIGNALS_PER_INGEST_CHUNK_QUANTITY,
      ),
    );
  }

  return Object.freeze(chunkedBatchesCollection);
};

/**
 * Despacha un sub-lote individual hacia el gateway `/api/telemetry/ingest` verificando respuesta HTTP.
 *
 * @param signalsChunkCollection - Sub-lote de hasta 20 señales validadas.
 * @param targetIngestEndpointLiteral - Ruta relativa o URL absoluta del gateway de ingesta.
 * @param batchCorrelationIdentifier - Identificador UUID v4 asignado al lote HTTP.
 * @returns {Promise<boolean>} Verdadero si el gateway aceptó el lote (`2xx`).
 */
const sendTelemetryChunkToGateway = async (
  signalsChunkCollection: readonly ITelemetrySignal[],
  targetIngestEndpointLiteral: string,
  batchCorrelationIdentifier: string,
): Promise<boolean> => {
  const serializedPayloadLiteral = JSON.stringify({
    signalsCollection: signalsChunkCollection,
  });

  const payloadByteLengthQuantity = UTF8_TEXT_ENCODER.encode(serializedPayloadLiteral).byteLength;
  const isKeepaliveEligibleBoolean =
    payloadByteLengthQuantity <= MAXIMUM_KEEPALIVE_BODY_BYTES_QUANTITY;

  try {
    const networkResponse = await fetch(targetIngestEndpointLiteral, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Floripa-Correlation-ID': batchCorrelationIdentifier,
      },
      body: serializedPayloadLiteral,
      keepalive: isKeepaliveEligibleBoolean,
      signal: AbortSignal.timeout(CLIENT_INGEST_TIMEOUT_IN_MILLISECONDS_QUANTITY),
    });

    return networkResponse.ok;
  } catch {
    return false;
  }
};

/**
 * Transmite de forma secuencial y verificada las señales de telemetría del navegador hacia el gateway.
 *
 * @param telemetrySignalsCollection - Lote de señales capturadas en cliente o recuperadas de caché local.
 * @param targetIngestEndpointLiteral - Endpoint de destino (por defecto `/api/telemetry/ingest`).
 * @returns {Promise<boolean>} Verdadero únicamente cuando todos los sub-lotes se persistieron con éxito.
 */
export const TransmitClientTelemetryBatch = async (
  telemetrySignalsCollection: readonly ITelemetrySignal[],
  targetIngestEndpointLiteral: string = DEFAULT_CLIENT_TELEMETRY_INGEST_ENDPOINT_LITERAL,
): Promise<boolean> => {
  if (telemetrySignalsCollection.length === 0) {
    return true;
  }

  if (typeof fetch !== 'function') {
    return false;
  }

  const batchCorrelationIdentifier = GenerateCorrelationIdentifier();
  const chunkedBatchesCollection = chunkTelemetrySignalsCollection(telemetrySignalsCollection);

  for (const signalsChunkCollection of chunkedBatchesCollection) {
    const isChunkDeliveredBoolean = await sendTelemetryChunkToGateway(
      signalsChunkCollection,
      targetIngestEndpointLiteral,
      batchCorrelationIdentifier,
    );

    if (!isChunkDeliveredBoolean) {
      return false;
    }
  }

  return true;
};
