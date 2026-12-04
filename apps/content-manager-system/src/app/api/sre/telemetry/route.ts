/**
 * @file apps/content-manager-system/src/app/api/sre/telemetry/route.ts
 * @section CMS SRE API Gateway - Protected Telemetry Query Route
 * @description Endpoint autenticado Fail-Closed (`GET /api/sre/telemetry`) que verifica la
 * cookie `HttpOnly` del operador en servidor mediante `ResolveCmsSessionSnapshot`, valida
 * filtros y paginación acotada (`limit=20`) y retorna eventos sanitizados sin PII ni secretos.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { type NextRequest, NextResponse } from 'next/server';

import { ResolveCorrelationIdentifier } from '@floripa-dignidade/telemetry';

import { ResolveCmsSessionSnapshot } from '../../../../infrastructure/auth/ResolveCmsSessionSnapshot';
import { FetchCmsTelemetryLogs } from '../../../../infrastructure/telemetry/FetchCmsTelemetryLogs';
import {
  CMS_TELEMETRY_PAGE_SIZE_QUANTITY,
  CmsTelemetryQueryParametersSchema,
} from '../../../../infrastructure/telemetry/schemas/CmsTelemetryViewer.schema';

export const dynamic = 'force-dynamic';

const buildPrivateJsonResponse = (
  payloadSnapshot: unknown,
  httpStatusNumeric: number,
  correlationIdentifier: string,
): NextResponse =>
  NextResponse.json(payloadSnapshot, {
    status: httpStatusNumeric,
    headers: {
      'Cache-Control': 'no-store',
      'X-Floripa-Correlation-ID': correlationIdentifier,
    },
  });

/**
 * Expone de forma autenticada los últimos eventos de `system_telemetry_logs` para la consola CMS.
 *
 * @param incomingRequest - Solicitud HTTP entrante hacia `/api/sre/telemetry`.
 * @returns {Promise<NextResponse>} Página sanitizada de eventos o rechazo Fail-Closed `401`/`403`.
 */
export async function GET(incomingRequest: NextRequest): Promise<NextResponse> {
  const correlationIdentifier = ResolveCorrelationIdentifier(
    incomingRequest.headers.get('x-floripa-correlation-id') ?? undefined,
  );

  const sessionSnapshot = await ResolveCmsSessionSnapshot();
  if (!sessionSnapshot.isAuthenticatedBoolean) {
    return buildPrivateJsonResponse(
      { errorCodeLiteral: 'CMS_AUTHENTICATION_REQUIRED' },
      401,
      sessionSnapshot.correlationIdentifier,
    );
  }

  if (sessionSnapshot.sessionStatusLiteral !== 'AUTHENTICATED_OPERATOR') {
    return buildPrivateJsonResponse(
      { errorCodeLiteral: 'CMS_OPERATOR_AUTHORITY_REQUIRED' },
      403,
      sessionSnapshot.correlationIdentifier,
    );
  }

  const parsedQueryResult = CmsTelemetryQueryParametersSchema.safeParse({
    severityFilterLiteral: incomingRequest.nextUrl.searchParams.get('severity') ?? 'ALL',
    pageNumberQuantity: incomingRequest.nextUrl.searchParams.get('page') ?? '1',
    pageSizeQuantity: CMS_TELEMETRY_PAGE_SIZE_QUANTITY,
  });

  if (!parsedQueryResult.success) {
    return buildPrivateJsonResponse(
      { errorCodeLiteral: 'INVALID_TELEMETRY_QUERY_PARAMETERS' },
      400,
      correlationIdentifier,
    );
  }

  const telemetryPageSnapshot = await FetchCmsTelemetryLogs({
    severityFilterLiteral: parsedQueryResult.data.severityFilterLiteral,
    pageNumberQuantity: parsedQueryResult.data.pageNumberQuantity,
    pageSizeQuantity: parsedQueryResult.data.pageSizeQuantity,
    correlationIdentifierFallback: correlationIdentifier,
  });

  return buildPrivateJsonResponse(telemetryPageSnapshot, 200, correlationIdentifier);
}
