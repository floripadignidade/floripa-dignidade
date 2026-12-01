/**
 * @file apps/floripa-dignidade/src/app/api/telemetry/ingest/logic/HandleTelemetryIngestError.ts
 * @section Telemetry Gateway Logic - Forensic Error Handler (Atom)
 * @description Átomo encargado de normalizar excepciones capturadas en el gateway
 * `/api/telemetry/ingest`, reportar evidencia vía `ReportForensicException`, preservar
 * códigos HTTP RFC 9110 (`400`, `413`, `502`, `504`) y construir respuestas JSON seguras
 * con `Cache-Control: no-store` y `X-Floripa-Correlation-ID`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { NextResponse } from 'next/server';

import { GlobalBaseException, MapHttpErrorToException } from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  type OperationCode,
  OperationCodeSchema,
  ReportForensicException,
} from '@floripa-dignidade/telemetry';

const INGEST_COLLAPSE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'TELEMETRY_INGEST_GATEWAY_FAILURE',
);

/**
 * @interface IHandleTelemetryIngestErrorParameters
 * @description Contrato inmutable de contexto para gestionar fallos del gateway de telemetría.
 */
export interface IHandleTelemetryIngestErrorParameters {
  readonly caughtExecutionError: unknown;
  readonly gatewayModuleIdentifier: ModuleIdentifier;
  readonly correlationIdentifier: CorrelationIdentifier;
}

/**
 * Normaliza cualquier error desconocido hacia una excepción de dominio tipada.
 *
 * @param caughtExecutionError - Excepción o valor capturado durante la ejecución del gateway.
 * @param correlationIdentifier - Identificador UUID v4 de trazabilidad distribuida.
 * @returns {GlobalBaseException} Excepción institucional sellada con snapshot forense.
 */
const normalizeGatewayException = (
  caughtExecutionError: unknown,
  correlationIdentifier: CorrelationIdentifier,
): GlobalBaseException => {
  if (caughtExecutionError instanceof GlobalBaseException) {
    return caughtExecutionError;
  }

  const originalErrorLiteral =
    caughtExecutionError instanceof Error
      ? caughtExecutionError.message
      : String(caughtExecutionError);

  return MapHttpErrorToException(500, 'UNEXPECTED_TELEMETRY_INGEST_FAILURE', {
    originalErrorLiteral,
    correlationIdentifier,
  });
};

/**
 * Resuelve el código de estado HTTP RFC 9110 efectivo preservando estatus mapeados (`413`, `502`, `504`).
 *
 * @param normalizedException - Excepción normalizada de dominio.
 * @returns {number} Código HTTP entero validado dentro del rango `400..599`.
 */
const resolveEffectiveHttpStatusCode = (normalizedException: GlobalBaseException): number => {
  const rawOriginalStatusValue =
    normalizedException.runtimeContextSnapshot['originalHttpStatusCodeNumeric'];

  const isValidHttpStatusBoolean =
    typeof rawOriginalStatusValue === 'number' &&
    Number.isInteger(rawOriginalStatusValue) &&
    rawOriginalStatusValue >= 400 &&
    rawOriginalStatusValue <= 599;

  return isValidHttpStatusBoolean
    ? rawOriginalStatusValue
    : normalizedException.httpStatusCodeNumeric;
};

/**
 * Normaliza un fallo del gateway de ingesta telemétrica, registra evidencia y construye la respuesta HTTP.
 *
 * @param parametersSnapshot - Error capturado, módulo emisor y correlación forense.
 * @returns {NextResponse} Respuesta JSON segura con cabeceras `no-store` y correlación.
 */
export const HandleTelemetryIngestError = (
  parametersSnapshot: IHandleTelemetryIngestErrorParameters,
): NextResponse => {
  const { caughtExecutionError, gatewayModuleIdentifier, correlationIdentifier } =
    parametersSnapshot;

  const normalizedException = normalizeGatewayException(
    caughtExecutionError,
    correlationIdentifier,
  );
  const effectiveHttpStatusNumeric = resolveEffectiveHttpStatusCode(normalizedException);
  const isInternalServerFailureBoolean = effectiveHttpStatusNumeric >= 500;

  ReportForensicException(normalizedException, correlationIdentifier);

  if (isInternalServerFailureBoolean) {
    console.error(
      `[${gatewayModuleIdentifier}] [CRITICAL_INGEST_FAULT] [${correlationIdentifier}]: ${normalizedException.message}`,
    );

    void EmitTelemetrySignal({
      occurrenceTimestampISO: new Date().toISOString(),
      severityLevelLiteral: 'CRITICAL',
      moduleIdentifierLiteral: gatewayModuleIdentifier,
      operationCodeLiteral: INGEST_COLLAPSE_OPERATION_CODE,
      correlationIdentifier,
      messageContentLiteral: 'Fallo de infraestructura durante la ingesta de telemetría.',
      semanticIntentTag: 'API_GATEWAY_CRITICAL_FAULT',
      contextMetadataSnapshot: Object.freeze({
        httpStatusCodeNumeric: effectiveHttpStatusNumeric,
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
        errorCodeLiteral: normalizedException.message,
        forensicSnapshot: normalizedException.runtimeContextSnapshot,
      }),
    },
    {
      status: effectiveHttpStatusNumeric,
      headers: {
        'Cache-Control': 'no-store',
        'X-Floripa-Correlation-ID': correlationIdentifier,
      },
    },
  );
};
