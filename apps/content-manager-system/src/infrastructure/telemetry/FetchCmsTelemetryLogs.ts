/**
 * @file apps/content-manager-system/src/infrastructure/telemetry/FetchCmsTelemetryLogs.ts
 * @section CMS SRE Console - Protected PostgREST Telemetry Fetcher
 * @description Consulta en servidor eventos recientes y paginados de
 * `public.system_telemetry_logs` vía Supabase PostgREST (`SUPABASE_SERVICE_ROLE_KEY`),
 * aplicando sanitización LGPD/secretos, medición SRE y contingencia segura ante fallos.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { ValidateEnvironmentContract } from '@floripa-dignidade/environment-validator';
import { GlobalBaseException, MapHttpErrorToException } from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ReportForensicException,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import {
  buildDegradedTelemetryPageSnapshot,
  buildTelemetryPostgrestUrlLiteral,
  mapTelemetryPostgrestRowsCollection,
  parsePostgrestContentRangeTotalQuantity,
} from './FetchCmsTelemetryLogsHelpers';
import {
  CMS_TELEMETRY_PAGE_SIZE_QUANTITY,
  CmsTelemetryLogsPageSchema,
  CmsTelemetryQueryParametersSchema,
  type ICmsTelemetryLogsPage,
  type ICmsTelemetryQueryParameters,
  type TCmsTelemetrySeverityFilter,
} from './schemas/CmsTelemetryViewer.schema';

/** Parámetros de consulta aceptados por `FetchCmsTelemetryLogs`. */
export interface IFetchCmsTelemetryLogsParameters {
  readonly severityFilterLiteral?: TCmsTelemetrySeverityFilter;
  readonly pageNumberQuantity?: number;
  readonly pageSizeQuantity?: number;
  readonly correlationIdentifierFallback?: string;
}

const TELEMETRY_FETCHER_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'CMS_SRE_TELEMETRY_FETCHER',
);
const TELEMETRY_FETCH_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'FETCH_CMS_SRE_TELEMETRY_LOGS',
);
const POSTGREST_TIMEOUT_IN_MILLISECONDS_QUANTITY = 8_000;

const resolveValidatedQueryParametersAction = (
  parametersSnapshot?: IFetchCmsTelemetryLogsParameters,
): ICmsTelemetryQueryParameters => {
  const parsedResult = CmsTelemetryQueryParametersSchema.safeParse({
    severityFilterLiteral: parametersSnapshot?.severityFilterLiteral ?? 'ALL',
    pageNumberQuantity: parametersSnapshot?.pageNumberQuantity ?? 1,
    pageSizeQuantity: parametersSnapshot?.pageSizeQuantity ?? CMS_TELEMETRY_PAGE_SIZE_QUANTITY,
  });

  if (parsedResult.success) {
    return parsedResult.data;
  }

  return CmsTelemetryQueryParametersSchema.parse({
    severityFilterLiteral: 'ALL',
    pageNumberQuantity: 1,
    pageSizeQuantity: CMS_TELEMETRY_PAGE_SIZE_QUANTITY,
  });
};

const executePostgrestTelemetryFetchAction = async (
  supabaseUrlLiteral: string,
  serviceRoleKeySecret: string,
  queryParameters: ICmsTelemetryQueryParameters,
  correlationIdentifier: CorrelationIdentifier,
): Promise<ICmsTelemetryLogsPage> => {
  const requestUrlLiteral = buildTelemetryPostgrestUrlLiteral(supabaseUrlLiteral, queryParameters);
  const postgrestResponse = await globalThis.fetch(requestUrlLiteral, {
    method: 'GET',
    headers: {
      apikey: serviceRoleKeySecret,
      Authorization: `Bearer ${serviceRoleKeySecret}`,
      Prefer: 'count=exact',
      Accept: 'application/json',
      'X-Floripa-Correlation-ID': correlationIdentifier,
    },
    cache: 'no-store',
    signal: AbortSignal.timeout(POSTGREST_TIMEOUT_IN_MILLISECONDS_QUANTITY),
  });

  if (!postgrestResponse.ok) {
    const httpException = MapHttpErrorToException(
      postgrestResponse.status,
      'CMS_TELEMETRY_POSTGREST_QUERY_FAILED',
      { httpStatusNumeric: postgrestResponse.status },
    );
    ReportForensicException(httpException, correlationIdentifier);
    throw httpException;
  }

  const rawPayload = (await postgrestResponse.json()) as unknown;
  const itemsCollection = mapTelemetryPostgrestRowsCollection(rawPayload);
  const totalItemsQuantity = parsePostgrestContentRangeTotalQuantity(
    postgrestResponse.headers.get('content-range'),
    itemsCollection.length,
  );
  const totalPagesQuantity = Math.max(
    1,
    Math.ceil(totalItemsQuantity / queryParameters.pageSizeQuantity),
  );

  return CmsTelemetryLogsPageSchema.parse({
    itemsCollection,
    totalItemsQuantity,
    pageNumberQuantity: queryParameters.pageNumberQuantity,
    pageSizeQuantity: queryParameters.pageSizeQuantity,
    totalPagesQuantity,
    severityFilterLiteral: queryParameters.severityFilterLiteral,
    fetchedAtTimestampISO: new Date().toISOString(),
    isDegradedFallbackBoolean: false,
  });
};

/**
 * Consulta de forma segura en servidor una página de eventos desde `system_telemetry_logs`.
 *
 * @param parametersSnapshot - Filtros de severidad, página, tamaño y correlación SRE.
 * @returns {Promise<ICmsTelemetryLogsPage>} Página validada e inmutable de eventos sanitizados.
 */
export const FetchCmsTelemetryLogs = async (
  parametersSnapshot?: IFetchCmsTelemetryLogsParameters,
): Promise<ICmsTelemetryLogsPage> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(
    parametersSnapshot?.correlationIdentifierFallback,
  );
  const validatedQueryParameters = resolveValidatedQueryParametersAction(parametersSnapshot);

  return await TraceExecutionTime(
    TELEMETRY_FETCHER_MODULE_IDENTIFIER,
    TELEMETRY_FETCH_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<ICmsTelemetryLogsPage> => {
      try {
        const environmentVariables = await ValidateEnvironmentContract(correlationIdentifier);
        return await executePostgrestTelemetryFetchAction(
          environmentVariables.SUPABASE_URL,
          environmentVariables.SUPABASE_SERVICE_ROLE_KEY,
          validatedQueryParameters,
          correlationIdentifier,
        );
      } catch (caughtError: unknown) {
        if (!(caughtError instanceof GlobalBaseException)) {
          const errorMessageLiteral =
            caughtError instanceof Error ? caughtError.message : String(caughtError);
          const normalizedException = MapHttpErrorToException(500, 'CMS_TELEMETRY_FETCH_FAULT', {
            originalErrorLiteral: errorMessageLiteral,
          });
          ReportForensicException(normalizedException, correlationIdentifier);
        }

        return buildDegradedTelemetryPageSnapshot(validatedQueryParameters);
      }
    },
  );
};
