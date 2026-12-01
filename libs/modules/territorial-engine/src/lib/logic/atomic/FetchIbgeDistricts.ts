/**
 * @file libs/modules/territorial-engine/src/lib/logic/atomic/FetchIbgeDistricts.ts
 * @section Territorial Logic - IBGE Open Data Fetcher (Atom)
 * @description Átomo de red encargado de consultar la API de Localidades del IBGE
 * para Florianópolis (`4205407`), validar la respuesta contra `IbgeDistrictCollectionSchema`,
 * mapear códigos HTTP/timeouts con `MapHttpErrorToException` y emitir telemetría SRE.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad y Rendimiento).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  GlobalBaseException,
  InternalSystemException,
  MapHttpErrorToException,
  ValidationException,
} from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ReportForensicException,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { ResolveTerritorialDictionary } from '../../i18n/ResolveTerritorialDictionary';
import {
  IbgeDistrictCollectionSchema,
  type IIbgeDistrictCollection,
} from '../../schemas/IbgeTerritorialProtocols.schema';

const TERRITORIAL_ADAPTER_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse(
  'TERRITORIAL_NETWORK_ADAPTER',
);
const FETCH_OPERATION_CODE = OperationCodeSchema.parse('FETCH_IBGE_DISTRICTS_OPERATION');
const FETCH_SUCCESS_OPERATION_CODE = OperationCodeSchema.parse('IBGE_DISTRICTS_FETCHED');
const FETCH_FAILURE_OPERATION_CODE = OperationCodeSchema.parse('IBGE_COMMUNICATION_FAULT');

const MUNICIPALITY_CODE_FLORIANOPOLIS_LITERAL = '4205407';
const IBGE_LOCALITIES_API_ENDPOINT_LITERAL =
  'https://servicodados.ibge.gov.br/api/v1/localidades/municipios/' +
  `${MUNICIPALITY_CODE_FLORIANOPOLIS_LITERAL}/distritos`;
const IBGE_CLIENT_USER_AGENT_LITERAL = 'Floripa-Dignidade-Territorial-Engine/1.2.1';
const MAXIMUM_IBGE_FETCH_TIMEOUT_IN_MILLISECONDS_QUANTITY = 15_000;

const executeIbgeHttpRequestAction = async (
  correlationIdentifier: CorrelationIdentifier,
): Promise<IIbgeDistrictCollection> => {
  const networkResponse = await fetch(IBGE_LOCALITIES_API_ENDPOINT_LITERAL, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      'User-Agent': IBGE_CLIENT_USER_AGENT_LITERAL,
    },
    signal: AbortSignal.timeout(MAXIMUM_IBGE_FETCH_TIMEOUT_IN_MILLISECONDS_QUANTITY),
  });

  if (!networkResponse.ok) {
    throw MapHttpErrorToException(networkResponse.status, 'IBGE_PROVIDER_HTTP_ERROR', {
      httpStatusCodeNumeric: networkResponse.status,
      targetEndpointLiteral: IBGE_LOCALITIES_API_ENDPOINT_LITERAL,
      correlationIdentifier,
    });
  }

  const rawDataCollectionPayload: unknown = await networkResponse.json();
  const validationResult = IbgeDistrictCollectionSchema.safeParse(rawDataCollectionPayload);
  if (!validationResult.success) {
    throw new ValidationException('IBGE_DATA_CONTRACT_VIOLATION', {
      issuesCollection: validationResult.error.flatten(),
      correlationIdentifier,
    });
  }

  return Object.freeze(validationResult.data);
};

const normalizeIbgeFetchExceptionAction = (
  caughtExecutionError: unknown,
  correlationIdentifier: CorrelationIdentifier,
): GlobalBaseException => {
  if (caughtExecutionError instanceof GlobalBaseException) {
    return caughtExecutionError;
  }

  const isTimeoutBoolean =
    caughtExecutionError instanceof Error &&
    (caughtExecutionError.name === 'TimeoutError' || caughtExecutionError.name === 'AbortError');

  if (isTimeoutBoolean) {
    return MapHttpErrorToException(504, 'IBGE_PROVIDER_TIMEOUT', {
      targetEndpointLiteral: IBGE_LOCALITIES_API_ENDPOINT_LITERAL,
      correlationIdentifier,
    });
  }

  const originalErrorLiteral =
    caughtExecutionError instanceof Error
      ? caughtExecutionError.message
      : String(caughtExecutionError);

  return new InternalSystemException('FALLO_EN_CONEXION_TERRITORIAL_EXTERNA', {
    originalErrorLiteral,
    targetEndpointLiteral: IBGE_LOCALITIES_API_ENDPOINT_LITERAL,
    correlationIdentifier,
  });
};

/**
 * Recupera la colección oficial de distritos desde la API abierta del IBGE.
 *
 * @param correlationIdentifierFallback - Identificador UUID v4 opcional de trazabilidad.
 * @param localeIdentifier - Código BCP 47 opcional para mensajes localizados.
 * @returns {Promise<IIbgeDistrictCollection>} Lista inmutable de distritos validada por Zod.
 */
export const FetchIbgeDistricts = async (
  correlationIdentifierFallback?: string,
  localeIdentifier?: string,
): Promise<IIbgeDistrictCollection> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);
  const dictionarySnapshot = ResolveTerritorialDictionary(localeIdentifier);

  return await TraceExecutionTime(
    TERRITORIAL_ADAPTER_MODULE_IDENTIFIER,
    FETCH_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<IIbgeDistrictCollection> => {
      try {
        const validatedDistrictsCollection =
          await executeIbgeHttpRequestAction(correlationIdentifier);

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: TERRITORIAL_ADAPTER_MODULE_IDENTIFIER,
          operationCodeLiteral: FETCH_SUCCESS_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral:
            'Distritos oficiales recuperados y validados desde el proveedor IBGE.',
          semanticIntentTag: 'TERRITORIAL_EXTERNAL_FETCH_SUCCESS',
          contextMetadataSnapshot: Object.freeze({
            municipalityCodeLiteral: MUNICIPALITY_CODE_FLORIANOPOLIS_LITERAL,
            fetchedDistrictsQuantity: validatedDistrictsCollection.length,
          }),
        });

        return validatedDistrictsCollection;
      } catch (caughtExecutionError: unknown) {
        const normalizedException = normalizeIbgeFetchExceptionAction(
          caughtExecutionError,
          correlationIdentifier,
        );

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'CRITICAL',
          moduleIdentifierLiteral: TERRITORIAL_ADAPTER_MODULE_IDENTIFIER,
          operationCodeLiteral: FETCH_FAILURE_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: dictionarySnapshot.logs.IBGE_CONNECTION_ERROR,
          semanticIntentTag: 'TERRITORIAL_EXTERNAL_FETCH_FAULT',
          contextMetadataSnapshot: Object.freeze({
            operationalErrorCodeLiteral: normalizedException.operationalErrorCodeLiteral,
            httpStatusCodeNumeric: normalizedException.httpStatusCodeNumeric,
            municipalityCodeLiteral: MUNICIPALITY_CODE_FLORIANOPOLIS_LITERAL,
          }),
        });

        ReportForensicException(normalizedException, correlationIdentifier);
        throw normalizedException;
      }
    },
  );
};
