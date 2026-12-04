/**
 * @file apps/content-manager-system/src/infrastructure/telemetry/FetchCmsTelemetryLogsHelpers.ts
 * @section CMS SRE Console - PostgREST Query & Mapping Helpers (Atom)
 * @description Construye URLs seguras para PostgREST sobre `public.system_telemetry_logs`,
 * parsea cabeceras `Content-Range` y transforma filas crudas aplicando validación Zod y
 * enmascaramiento LGPD.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  sanitizeTelemetryContextForDisplay,
  sanitizeTelemetryMessageForDisplay,
} from './SanitizeTelemetryContextForDisplay';
import {
  CmsTelemetryLogEntrySchema,
  CmsTelemetryLogsPageSchema,
  type ICmsTelemetryLogEntry,
  type ICmsTelemetryLogsPage,
  type ICmsTelemetryQueryParameters,
} from './schemas/CmsTelemetryViewer.schema';

const TELEMETRY_SELECT_COLUMNS_LITERAL =
  'log_id,correlationIdentifier,occurrenceTimestampISO,executionLatencyInMillisecondsQuantity,isEncryptedPayloadBoolean,severityLevelLiteral,moduleIdentifierLiteral,operationCodeLiteral,semanticIntentTag,messageContentLiteral,contextMetadataSnapshot';

/**
 * Construye la URL PostgREST ordenada por `"occurrenceTimestampISO"` DESC con filtro y paginación.
 *
 * @param supabaseBaseUrlLiteral - URL base HTTPS del proyecto Supabase.
 * @param queryParameters - Parámetros validados de consulta y paginación.
 * @returns {string} URL completa lista para invocación PostgREST.
 */
export const buildTelemetryPostgrestUrlLiteral = (
  supabaseBaseUrlLiteral: string,
  queryParameters: ICmsTelemetryQueryParameters,
): string => {
  const sanitizedBaseUrlLiteral = supabaseBaseUrlLiteral.trim().replace(/\/+$/, '');
  const offsetQuantity =
    (queryParameters.pageNumberQuantity - 1) * queryParameters.pageSizeQuantity;

  const baseQueryPartsCollection = [
    `select=${TELEMETRY_SELECT_COLUMNS_LITERAL}`,
    'order=occurrenceTimestampISO.desc',
    `limit=${queryParameters.pageSizeQuantity}`,
    `offset=${offsetQuantity}`,
  ];

  if (queryParameters.severityFilterLiteral !== 'ALL') {
    baseQueryPartsCollection.push(
      `severityLevelLiteral=eq.${encodeURIComponent(queryParameters.severityFilterLiteral)}`,
    );
  }

  return `${sanitizedBaseUrlLiteral}/rest/v1/system_telemetry_logs?${baseQueryPartsCollection.join('&')}`;
};

/**
 * Extrae el conteo total de registros desde la cabecera `Content-Range` de PostgREST.
 *
 * @param contentRangeHeaderLiteral - Cabecera HTTP `content-range`.
 * @param fallbackLengthQuantity - Cantidad de elementos presentes como respaldo.
 * @returns {number} Total de registros disponibles.
 */
export const parsePostgrestContentRangeTotalQuantity = (
  contentRangeHeaderLiteral: string | null,
  fallbackLengthQuantity: number,
): number => {
  if (!contentRangeHeaderLiteral) {
    return fallbackLengthQuantity;
  }

  const totalSegmentLiteral = contentRangeHeaderLiteral.split('/')[1]?.trim();
  if (!totalSegmentLiteral || totalSegmentLiteral === '*') {
    return fallbackLengthQuantity;
  }

  const parsedTotalNumeric = Number.parseInt(totalSegmentLiteral, 10);
  return Number.isFinite(parsedTotalNumeric) && parsedTotalNumeric >= 0
    ? parsedTotalNumeric
    : fallbackLengthQuantity;
};

const mapSingleRawTelemetryRow = (rawRowCandidate: unknown): ICmsTelemetryLogEntry | null => {
  if (typeof rawRowCandidate !== 'object' || rawRowCandidate === null) {
    return null;
  }

  const rawRecord = rawRowCandidate as Readonly<Record<string, unknown>>;
  const rawMessageLiteral =
    typeof rawRecord['messageContentLiteral'] === 'string'
      ? rawRecord['messageContentLiteral']
      : '';

  const parsedEntryResult = CmsTelemetryLogEntrySchema.safeParse({
    logIdentifier: rawRecord['log_id'],
    occurrenceTimestampISO: rawRecord['occurrenceTimestampISO'],
    severityLevelLiteral: rawRecord['severityLevelLiteral'],
    moduleIdentifierLiteral: rawRecord['moduleIdentifierLiteral'],
    operationCodeLiteral: rawRecord['operationCodeLiteral'],
    correlationIdentifier: rawRecord['correlationIdentifier'],
    messageContentLiteral: sanitizeTelemetryMessageForDisplay(rawMessageLiteral),
    semanticIntentTag:
      typeof rawRecord['semanticIntentTag'] === 'string' ? rawRecord['semanticIntentTag'] : null,
    executionLatencyInMillisecondsQuantity:
      typeof rawRecord['executionLatencyInMillisecondsQuantity'] === 'number'
        ? rawRecord['executionLatencyInMillisecondsQuantity']
        : null,
    isEncryptedPayloadBoolean: Boolean(rawRecord['isEncryptedPayloadBoolean']),
    sanitizedContextMetadataSnapshot: sanitizeTelemetryContextForDisplay(
      rawRecord['contextMetadataSnapshot'],
    ),
  });

  return parsedEntryResult.success ? parsedEntryResult.data : null;
};

/**
 * Mapea un arreglo crudo de filas PostgREST a entradas validadas e inmutables (Process-or-Skip).
 *
 * @param rawPayload - Respuesta JSON decodificada de PostgREST.
 * @returns {readonly ICmsTelemetryLogEntry[]} Colección congelada de eventos sanitizados.
 */
export const mapTelemetryPostgrestRowsCollection = (
  rawPayload: unknown,
): readonly ICmsTelemetryLogEntry[] => {
  if (!Array.isArray(rawPayload)) {
    return Object.freeze([]);
  }

  const mappedItemsCollection: ICmsTelemetryLogEntry[] = [];
  for (const rawRowCandidate of rawPayload) {
    const mappedEntry = mapSingleRawTelemetryRow(rawRowCandidate);
    if (mappedEntry !== null) {
      mappedItemsCollection.push(mappedEntry);
    }
  }

  return Object.freeze(mappedItemsCollection);
};

/**
 * Construye una respuesta de contingencia vacía y congelada ante fallos de red o esquema.
 *
 * @param queryParameters - Parámetros activos de consulta.
 * @returns {ICmsTelemetryLogsPage} Página degradada segura para UI.
 */
export const buildDegradedTelemetryPageSnapshot = (
  queryParameters: ICmsTelemetryQueryParameters,
): ICmsTelemetryLogsPage =>
  CmsTelemetryLogsPageSchema.parse({
    itemsCollection: Object.freeze([]),
    totalItemsQuantity: 0,
    pageNumberQuantity: queryParameters.pageNumberQuantity,
    pageSizeQuantity: queryParameters.pageSizeQuantity,
    totalPagesQuantity: 1,
    severityFilterLiteral: queryParameters.severityFilterLiteral,
    fetchedAtTimestampISO: new Date().toISOString(),
    isDegradedFallbackBoolean: true,
  });
