/**
 * @file apps/floripa-dignidade/src/app/api/analytics/events/logic/PersistAnalyticsEvent.ts
 * @section Analytics Gateway Logic - Cloud Ledger Persistence (Atom)
 * @description Átomo encargado de anonimizar el evento analítico bajo LGPD, resolver
 * las credenciales de Supabase vía `ValidateEnvironmentContract` y persistir la métrica
 * en `public.system_telemetry_logs` con timeout SRE (8000 ms) y verificación HTTP.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { ValidateEnvironmentContract } from '@floripa-dignidade/environment-validator';
import { GlobalBaseException, MapHttpErrorToException } from '@floripa-dignidade/exceptions';
import type { CorrelationIdentifier } from '@floripa-dignidade/telemetry';

import type { IAnalyticsEventIngestRequest } from '../schemas/AnalyticsEventIngestRequest.schema';
import { SanitizeAnalyticsEventMetadata } from './SanitizeAnalyticsEventMetadata';

const TELEMETRY_LEDGER_TABLE_NAME_LITERAL = 'system_telemetry_logs';
const ANALYTICS_SOURCE_MODULE_LITERAL = 'CLIENT_ANALYTICS_BEACON_INGEST';
const PERSISTENCE_TIMEOUT_IN_MILLISECONDS_QUANTITY = 8_000;
const MAXIMUM_PROVIDER_ERROR_SNIPPET_LENGTH_QUANTITY = 256;

const buildLedgerInsertHeaders = (serviceRoleKeySecret: string): Readonly<Record<string, string>> =>
  Object.freeze({
    'Content-Type': 'application/json',
    apikey: serviceRoleKeySecret,
    Authorization: `Bearer ${serviceRoleKeySecret}`,
    Prefer: 'return=minimal',
  });

const readBoundedProviderErrorLiteral = async (networkResponse: Response): Promise<string> => {
  try {
    const rawErrorTextLiteral = await networkResponse.text();
    return rawErrorTextLiteral.trim().slice(0, MAXIMUM_PROVIDER_ERROR_SNIPPET_LENGTH_QUANTITY);
  } catch {
    return '';
  }
};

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
    return MapHttpErrorToException(504, 'ANALYTICS_LEDGER_PERSISTENCE_TIMEOUT', {
      targetTableLiteral: TELEMETRY_LEDGER_TABLE_NAME_LITERAL,
      timeoutInMillisecondsQuantity: PERSISTENCE_TIMEOUT_IN_MILLISECONDS_QUANTITY,
      correlationIdentifier,
    });
  }

  const errorDescriptionLiteral =
    caughtExecutionError instanceof Error
      ? caughtExecutionError.message
      : String(caughtExecutionError);

  return MapHttpErrorToException(502, 'ANALYTICS_LEDGER_UPSTREAM_FAILURE', {
    originalErrorLiteral: errorDescriptionLiteral,
    targetTableLiteral: TELEMETRY_LEDGER_TABLE_NAME_LITERAL,
    correlationIdentifier,
  });
};

/**
 * Purifica bajo LGPD y persiste un evento analítico de cliente en `public.system_telemetry_logs`.
 *
 * @param validatedEventSnapshot - Evento validado por `AnalyticsEventIngestRequestSchema`.
 * @param correlationIdentifier - Identificador UUID v4 unificado para trazabilidad distribuida.
 * @returns {Promise<void>} Resuelve tras confirmación de Supabase PostgREST.
 */
export const PersistAnalyticsEvent = async (
  validatedEventSnapshot: IAnalyticsEventIngestRequest,
  correlationIdentifier: CorrelationIdentifier,
): Promise<void> => {
  try {
    const [
      { SUPABASE_URL: supabaseBaseUrlLiteral, SUPABASE_SERVICE_ROLE_KEY: serviceRoleKeySecret },
      sanitizedMetadataSnapshot,
    ] = await Promise.all([
      ValidateEnvironmentContract(),
      SanitizeAnalyticsEventMetadata(validatedEventSnapshot),
    ]);

    const normalizedBaseUrlLiteral = supabaseBaseUrlLiteral.trim().replace(/\/+$/, '');
    const targetEndpointLiteral = `${normalizedBaseUrlLiteral}/rest/v1/${TELEMETRY_LEDGER_TABLE_NAME_LITERAL}`;
    const requestHeadersSnapshot = buildLedgerInsertHeaders(serviceRoleKeySecret);

    const ledgerRowSnapshot = Object.freeze({
      correlationIdentifier,
      occurrenceTimestampISO: sanitizedMetadataSnapshot.occurrenceTimestampISO,
      severityLevelLiteral: 'INFO',
      moduleIdentifierLiteral: ANALYTICS_SOURCE_MODULE_LITERAL,
      operationCodeLiteral: `ANALYTICS_${validatedEventSnapshot.eventName}`,
      semanticIntentTag: 'CLIENT_BEHAVIOR_ANALYTICS',
      messageContentLiteral: `Evento analítico ciudadano procesado: [${validatedEventSnapshot.eventName}].`,
      isEncryptedPayloadBoolean: false,
      contextMetadataSnapshot: sanitizedMetadataSnapshot.sanitizedContextSnapshot,
    });

    const networkResponse = await fetch(targetEndpointLiteral, {
      method: 'POST',
      headers: { ...requestHeadersSnapshot },
      body: JSON.stringify(ledgerRowSnapshot),
      signal: AbortSignal.timeout(PERSISTENCE_TIMEOUT_IN_MILLISECONDS_QUANTITY),
    });

    if (!networkResponse.ok) {
      const rawErrorSnippetLiteral = await readBoundedProviderErrorLiteral(networkResponse);

      throw MapHttpErrorToException(networkResponse.status, 'ANALYTICS_LEDGER_INSERT_REJECTED', {
        httpStatusNumeric: networkResponse.status,
        targetTableLiteral: TELEMETRY_LEDGER_TABLE_NAME_LITERAL,
        correlationIdentifier,
        ...(rawErrorSnippetLiteral.length > 0 && { rawErrorSnippetLiteral }),
      });
    }
  } catch (caughtExecutionError: unknown) {
    throw normalizePersistenceError(caughtExecutionError, correlationIdentifier);
  }
};
