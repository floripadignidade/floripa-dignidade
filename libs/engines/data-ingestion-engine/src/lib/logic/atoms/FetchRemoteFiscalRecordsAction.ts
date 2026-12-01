/**
 * @file libs/engines/data-ingestion-engine/src/lib/logic/atoms/FetchRemoteFiscalRecordsAction.ts
 * @section Data Ingestion - Municipal HTTP Data Client (Atom)
 * @description Átomo de red encargado de consultar el endpoint de datos abiertos
 * municipal con timeout preventivo (SRE) y conmutación automática al baseline certificado.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad y Rendimiento).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

import { GetCertifiedBaselineFiscalRecords } from './GetCertifiedBaselineFiscalRecords';
import {
  HTTP_TRANSMISSION_TIMEOUT_IN_MILLISECONDS_QUANTITY,
  MUNICIPAL_OPEN_DATA_ENDPOINT_URL_LITERAL,
} from './schemas/SyncMunicipalityExpenditure.schema';

const CLIENT_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('MUNICIPAL_HTTP_DATA_CLIENT_ATOM');
const FALLBACK_OPERATION_CODE = OperationCodeSchema.parse('REMOTE_FETCH_FALLBACK_TRIGGERED');

export interface IFetchRemoteRecordsResult {
  readonly rawRecordsCollectionSnapshot: readonly unknown[];
  readonly isFallbackAppliedBoolean: boolean;
}

const buildMunicipalRequestUrlAction = (
  municipalitySlugLiteral: string,
  initialMonthYearLiteral: string,
  finalMonthYearLiteral: string,
): string => {
  const queryParameters = new URLSearchParams({
    municipio: municipalitySlugLiteral,
    periodoInicial: initialMonthYearLiteral,
    periodoFinal: finalMonthYearLiteral,
    formato: 'json',
  });

  return `${MUNICIPAL_OPEN_DATA_ENDPOINT_URL_LITERAL}?${queryParameters.toString()}`;
};

const requestMunicipalFiscalRecordsAction = async (
  targetRequestUrlLiteral: string,
  correlationIdentifier: string,
): Promise<readonly unknown[]> => {
  const incomingResponse = await fetch(targetRequestUrlLiteral, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      'User-Agent': 'Floripa-Dignidade-Data-Ingestion-Engine/1.2.1',
      'X-Floripa-Correlation-ID': correlationIdentifier,
    },
    signal: AbortSignal.timeout(HTTP_TRANSMISSION_TIMEOUT_IN_MILLISECONDS_QUANTITY),
  });

  if (!incomingResponse.ok) {
    throw new Error(`REMOTE_PORTAL_HTTP_FAULT_CODE_${incomingResponse.status}`);
  }

  const parsedResponseBody: unknown = await incomingResponse.json();

  if (Array.isArray(parsedResponseBody) && parsedResponseBody.length > 0) {
    return parsedResponseBody;
  }

  throw new Error('REMOTE_PORTAL_EMPTY_PAYLOAD');
};

/**
 * Consulta el endpoint HTTP de datos abiertos municipal con protección de tiempo límite.
 *
 * @param municipalitySlugLiteral - Identificador del municipio a consultar.
 * @param initialMonthYearLiteral - Periodo inicial en formato MM/AAAA.
 * @param finalMonthYearLiteral - Periodo final en formato MM/AAAA.
 * @param correlationIdentifier - Identificador de correlación para auditoría forense.
 * @returns {Promise<IFetchRemoteRecordsResult>} Colección cruda obtenida o contingencia certificada.
 */
export const FetchRemoteFiscalRecordsAction = async (
  municipalitySlugLiteral: string,
  initialMonthYearLiteral: string,
  finalMonthYearLiteral: string,
  correlationIdentifier: string,
): Promise<IFetchRemoteRecordsResult> => {
  const resolvedCorrelationIdentifier = ResolveCorrelationIdentifier(correlationIdentifier);
  const targetRequestUrlLiteral = buildMunicipalRequestUrlAction(
    municipalitySlugLiteral,
    initialMonthYearLiteral,
    finalMonthYearLiteral,
  );

  try {
    const rawRecordsCollectionSnapshot = await requestMunicipalFiscalRecordsAction(
      targetRequestUrlLiteral,
      resolvedCorrelationIdentifier,
    );

    return Object.freeze({
      rawRecordsCollectionSnapshot,
      isFallbackAppliedBoolean: false,
    });
  } catch (caughtHttpError: unknown) {
    const errorMessageLiteral =
      caughtHttpError instanceof Error ? caughtHttpError.message : String(caughtHttpError);

    void EmitTelemetrySignal({
      occurrenceTimestampISO: new Date().toISOString(),
      severityLevelLiteral: 'WARNING',
      moduleIdentifierLiteral: CLIENT_MODULE_IDENTIFIER,
      operationCodeLiteral: FALLBACK_OPERATION_CODE,
      correlationIdentifier: resolvedCorrelationIdentifier,
      messageContentLiteral:
        'Servicio remoto no disponible o con latencia excedida. Aplicando contingencia de referencia.',
      semanticIntentTag: 'MUNICIPAL_INGESTION_CONTINGENCY',
      contextMetadataSnapshot: Object.freeze({
        targetRequestUrlLiteral,
        errorMessageLiteral,
      }),
    });

    return Object.freeze({
      rawRecordsCollectionSnapshot: GetCertifiedBaselineFiscalRecords(),
      isFallbackAppliedBoolean: true,
    });
  }
};
