/**
 * @file apps/floripa-dignidade/src/app/api/telemetry/ingest/logic/PersistClientTelemetryBatch.ts
 * @section Telemetry Gateway Logic - Cloud Ledger Persistence (Atom)
 * @description Átomo encargado exclusivamente de resolver las credenciales cloud en servidor
 * mediante `ValidateEnvironmentContract` y despachar un lote validado de señales telemétricas
 * hacia `public.system_telemetry_logs` en Supabase PostgREST bajo timeout SRE (8000 ms) y
 * verificación estricta de estado HTTP.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { ValidateEnvironmentContract } from '@floripa-dignidade/environment-validator';
import { GlobalBaseException, MapHttpErrorToException } from '@floripa-dignidade/exceptions';
import type { CorrelationIdentifier } from '@floripa-dignidade/telemetry';

import type { ITelemetryIngestBatch } from '../schemas/TelemetryIngestRequest.schema';

const TELEMETRY_LEDGER_TABLE_NAME_LITERAL = 'system_telemetry_logs';
const PERSISTENCE_TIMEOUT_IN_MILLISECONDS_QUANTITY = 8_000;
const MAXIMUM_PROVIDER_ERROR_SNIPPET_LENGTH_QUANTITY = 256;

/**
 * @interface IPersistTelemetryBatchResult
 * @description Contrato inmutable de salida con el volumen de señales persistidas en la nube.
 */
export interface IPersistTelemetryBatchResult {
  readonly persistedSignalsQuantity: number;
}

/**
 * Construye el diccionario inmutable de cabeceras PostgREST para inserción mínima en lote.
 *
 * @param serviceRoleKeySecret - Token administrativo `SUPABASE_SERVICE_ROLE_KEY` validado.
 * @returns {Readonly<Record<string, string>>} Cabeceras HTTP congeladas en memoria.
 */
const buildTelemetryLedgerHeaders = (
  serviceRoleKeySecret: string,
): Readonly<Record<string, string>> =>
  Object.freeze({
    'Content-Type': 'application/json',
    apikey: serviceRoleKeySecret,
    Authorization: `Bearer ${serviceRoleKeySecret}`,
    Prefer: 'return=minimal',
  });

/**
 * Lee de forma segura y acotada el cuerpo de error devuelto por PostgREST.
 *
 * @param networkResponse - Respuesta HTTP no exitosa recibida desde Supabase.
 * @returns {Promise<string>} Fragmento acotado del mensaje de error o cadena vacía.
 */
const readBoundedProviderErrorLiteral = async (networkResponse: Response): Promise<string> => {
  try {
    const rawErrorTextLiteral = await networkResponse.text();
    return rawErrorTextLiteral.trim().slice(0, MAXIMUM_PROVIDER_ERROR_SNIPPET_LENGTH_QUANTITY);
  } catch {
    return '';
  }
};

/**
 * Normaliza fallos de red o timeouts hacia excepciones tipadas de dominio.
 *
 * @param caughtExecutionError - Excepción capturada durante el transporte HTTP.
 * @param correlationIdentifier - Identificador UUID v4 de trazabilidad distribuida.
 * @returns {GlobalBaseException} Excepción normalizada para manejo en frontera.
 */
const normalizePersistenceError = (
  caughtExecutionError: unknown,
  correlationIdentifier: CorrelationIdentifier,
): GlobalBaseException => {
  if (caughtExecutionError instanceof GlobalBaseException) {
    return caughtExecutionError;
  }

  const isTimeoutOrAbortErrorBoolean =
    caughtExecutionError instanceof Error &&
    (caughtExecutionError.name === 'TimeoutError' || caughtExecutionError.name === 'AbortError');

  if (isTimeoutOrAbortErrorBoolean) {
    return MapHttpErrorToException(504, 'TELEMETRY_LEDGER_PERSISTENCE_TIMEOUT', {
      targetTableLiteral: TELEMETRY_LEDGER_TABLE_NAME_LITERAL,
      timeoutInMillisecondsQuantity: PERSISTENCE_TIMEOUT_IN_MILLISECONDS_QUANTITY,
      correlationIdentifier,
    });
  }

  const errorDescriptionLiteral =
    caughtExecutionError instanceof Error
      ? caughtExecutionError.message
      : String(caughtExecutionError);

  return MapHttpErrorToException(502, 'TELEMETRY_LEDGER_UPSTREAM_FAILURE', {
    originalErrorLiteral: errorDescriptionLiteral,
    targetTableLiteral: TELEMETRY_LEDGER_TABLE_NAME_LITERAL,
    correlationIdentifier,
  });
};

/**
 * Persiste en `public.system_telemetry_logs` el lote de señales validadas en frontera.
 *
 * @param validatedBatchSnapshot - Lote inmutable certificado por `TelemetryIngestRequestSchema`.
 * @param correlationIdentifier - Identificador UUID v4 resuelto para la petición actual.
 * @returns {Promise<IPersistTelemetryBatchResult>} Cantidad de señales confirmadas por Supabase.
 * @throws {GlobalBaseException} Si falla la aduana de entorno, vence el timeout o PostgREST rechaza el lote.
 */
export const PersistClientTelemetryBatch = async (
  validatedBatchSnapshot: ITelemetryIngestBatch,
  correlationIdentifier: CorrelationIdentifier,
): Promise<IPersistTelemetryBatchResult> => {
  const signalsCountQuantity = validatedBatchSnapshot.signalsCollection.length;

  if (signalsCountQuantity === 0) {
    return Object.freeze({ persistedSignalsQuantity: 0 });
  }

  try {
    const {
      SUPABASE_URL: supabaseBaseUrlLiteral,
      SUPABASE_SERVICE_ROLE_KEY: serviceRoleKeySecret,
    } = await ValidateEnvironmentContract();

    const normalizedBaseUrlLiteral = supabaseBaseUrlLiteral.trim().replace(/\/+$/, '');
    const targetEndpointLiteral = `${normalizedBaseUrlLiteral}/rest/v1/${TELEMETRY_LEDGER_TABLE_NAME_LITERAL}`;
    const requestHeadersSnapshot = buildTelemetryLedgerHeaders(serviceRoleKeySecret);

    const networkResponse = await fetch(targetEndpointLiteral, {
      method: 'POST',
      headers: { ...requestHeadersSnapshot },
      body: JSON.stringify(validatedBatchSnapshot.signalsCollection),
      signal: AbortSignal.timeout(PERSISTENCE_TIMEOUT_IN_MILLISECONDS_QUANTITY),
    });

    if (!networkResponse.ok) {
      const rawErrorSnippetLiteral = await readBoundedProviderErrorLiteral(networkResponse);

      throw MapHttpErrorToException(networkResponse.status, 'TELEMETRY_LEDGER_INSERT_REJECTED', {
        httpStatusNumeric: networkResponse.status,
        targetTableLiteral: TELEMETRY_LEDGER_TABLE_NAME_LITERAL,
        correlationIdentifier,
        ...(rawErrorSnippetLiteral.length > 0 && { rawErrorSnippetLiteral }),
      });
    }

    return Object.freeze({
      persistedSignalsQuantity: signalsCountQuantity,
    });
  } catch (caughtExecutionError: unknown) {
    throw normalizePersistenceError(caughtExecutionError, correlationIdentifier);
  }
};
