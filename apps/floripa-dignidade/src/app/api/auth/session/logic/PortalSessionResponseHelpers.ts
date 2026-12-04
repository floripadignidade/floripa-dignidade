/**
 * @file apps/floripa-dignidade/src/app/api/auth/session/logic/PortalSessionResponseHelpers.ts
 * @section API Auth Gateway - Response Builders & Forensic Error Handler (Atom)
 * @description Construye respuestas públicas libres de PII para `/api/auth/*` y
 * normaliza fallos en Edge Gateways preservando `GlobalBaseException` y códigos HTTP
 * reales (`401`, `409`, `413`, `429`) sin duplicar reportes forenses ni exponer
 * contexto interno en errores `>= 500`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { NextResponse } from 'next/server';

import {
  IDENTITY_ACCESS_ROLES_COLLECTION,
  type IPortalSessionSnapshot,
  PortalSessionSnapshotSchema,
} from '@floripa-dignidade/contracts';
import { GlobalBaseException, MapHttpErrorToException } from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  OperationCodeSchema,
  ReportForensicException,
} from '@floripa-dignidade/telemetry';

import {
  type IPortalSessionGatewayResponse,
  PortalSessionGatewayResponseSchema,
} from '../schemas/PortalSessionGateway.schema';

export interface IHandlePortalSessionGatewayErrorParameters {
  readonly caughtExecutionError: unknown;
  readonly gatewayModuleIdentifier: ModuleIdentifier;
  readonly correlationIdentifier: CorrelationIdentifier;
}

const GATEWAY_COLLAPSE_OPERATION_CODE = OperationCodeSchema.parse(
  'PORTAL_SESSION_GATEWAY_COLLAPSE',
);

const resolvePublicHttpStatusNumericAction = (normalizedException: GlobalBaseException): number => {
  const originalStatusCandidate =
    normalizedException.runtimeContextSnapshot['originalHttpStatusCodeNumeric'];

  if (
    typeof originalStatusCandidate === 'number' &&
    Number.isInteger(originalStatusCandidate) &&
    originalStatusCandidate >= 400 &&
    originalStatusCandidate <= 599
  ) {
    return originalStatusCandidate;
  }

  return normalizedException.httpStatusCodeNumeric;
};

/**
 * Construye el snapshot público inmutable para visitantes sin sesión activa.
 *
 * @param correlationIdentifier - UUID v4 de correlación distribuida.
 * @returns {IPortalSessionGatewayResponse} Respuesta certificada con rol anónimo (`0.1`).
 */
export const BuildUnauthenticatedSessionResponseSnapshot = (
  correlationIdentifier: CorrelationIdentifier,
): IPortalSessionGatewayResponse => {
  const anonymousSessionSnapshot = PortalSessionSnapshotSchema.parse({
    isAuthenticatedBoolean: false,
    sessionIdentifier: null,
    identityIdentifier: null,
    assignedAuthorityRoleLiteral: IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_ANONYMOUS,
    anonymizedPublicNameLiteral: null,
    trustWeightScoreNumeric: 0.1,
    sessionMaxAgeInSecondsQuantity: 0,
    expiresAtTimestampISO: null,
    correlationIdentifier,
  });

  return Object.freeze(
    PortalSessionGatewayResponseSchema.parse({
      isOperationSuccessfulBoolean: true,
      isAuthenticatedBoolean: false,
      assignedAuthorityRoleLiteral: IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_ANONYMOUS,
      sessionSnapshot: anonymousSessionSnapshot,
      trackingIdentifier: correlationIdentifier,
      occurrenceTimestampISO: new Date().toISOString(),
    }),
  );
};

/**
 * Construye la respuesta pública inmutable a partir de un snapshot verificado de sesión.
 *
 * @param sessionSnapshot - Estado verificado sin PII generado por `identity`.
 * @param correlationIdentifier - UUID v4 de correlación distribuida.
 * @returns {IPortalSessionGatewayResponse} Respuesta validada contra `PortalSessionGatewayResponseSchema`.
 */
export const BuildAuthenticatedSessionResponseSnapshot = (
  sessionSnapshot: IPortalSessionSnapshot,
  correlationIdentifier: CorrelationIdentifier,
): IPortalSessionGatewayResponse =>
  Object.freeze(
    PortalSessionGatewayResponseSchema.parse({
      isOperationSuccessfulBoolean: true,
      isAuthenticatedBoolean: sessionSnapshot.isAuthenticatedBoolean,
      assignedAuthorityRoleLiteral: sessionSnapshot.assignedAuthorityRoleLiteral,
      sessionSnapshot,
      trackingIdentifier: correlationIdentifier,
      occurrenceTimestampISO: new Date().toISOString(),
    }),
  );

/**
 * Normaliza excepciones de los gateways de autenticación sin revelar detalles en fallos `5xx`.
 *
 * @param parametersSnapshot - Error capturado, identificador de módulo y correlación SRE.
 * @returns {NextResponse} Respuesta JSON segura con `Cache-Control: no-store`.
 */
export const HandlePortalSessionGatewayError = (
  parametersSnapshot: IHandlePortalSessionGatewayErrorParameters,
): NextResponse => {
  const { caughtExecutionError, gatewayModuleIdentifier, correlationIdentifier } =
    parametersSnapshot;

  const isAlreadyNormalizedBoolean = caughtExecutionError instanceof GlobalBaseException;
  const normalizedException = isAlreadyNormalizedBoolean
    ? caughtExecutionError
    : MapHttpErrorToException(500, 'UNEXPECTED_PORTAL_SESSION_FAULT', {
        originalErrorLiteral:
          caughtExecutionError instanceof Error
            ? caughtExecutionError.message
            : String(caughtExecutionError),
        correlationIdentifier,
      });

  if (!isAlreadyNormalizedBoolean) {
    ReportForensicException(normalizedException, correlationIdentifier);
  }

  const resolvedHttpStatusNumeric = resolvePublicHttpStatusNumericAction(normalizedException);
  const isInternalServerFailureBoolean = resolvedHttpStatusNumeric >= 500;

  if (isInternalServerFailureBoolean && !isAlreadyNormalizedBoolean) {
    void EmitTelemetrySignal({
      occurrenceTimestampISO: new Date().toISOString(),
      severityLevelLiteral: 'CRITICAL',
      moduleIdentifierLiteral: gatewayModuleIdentifier,
      operationCodeLiteral: GATEWAY_COLLAPSE_OPERATION_CODE,
      correlationIdentifier,
      messageContentLiteral: 'Fallo interno durante la orquestación de sesión del portal.',
      semanticIntentTag: 'API_PORTAL_SESSION_CRITICAL_FAULT',
      contextMetadataSnapshot: Object.freeze({
        httpStatusCodeNumeric: resolvedHttpStatusNumeric,
        operationalErrorCodeLiteral: normalizedException.operationalErrorCodeLiteral,
      }),
    });
  }

  return NextResponse.json(
    {
      isOperationSuccessfulBoolean: false,
      errorIdentifierLiteral: normalizedException.operationalErrorCodeLiteral,
      trackingIdentifier: correlationIdentifier,
      ...(!isInternalServerFailureBoolean && {
        forensicSnapshot: normalizedException.runtimeContextSnapshot,
      }),
    },
    {
      status: resolvedHttpStatusNumeric,
      headers: {
        'Cache-Control': 'no-store',
        'X-Floripa-Correlation-ID': correlationIdentifier,
      },
    },
  );
};
