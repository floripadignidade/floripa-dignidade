/**
 * @file apps/floripa-dignidade/src/app/api/newsletter/subscribe/logic/HandleSubscriptionGatewayError.ts
 * @section Newsletter Gateway Logic - Forensic Error Handler (Atom)
 * @description Normaliza excepciones del gateway de suscripción sin duplicar reportes ya
 * emitidos por `@floripa-dignidade/newsletter` y sin filtrar detalles internos en `5xx`.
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
  OperationCodeSchema,
  ReportForensicException,
} from '@floripa-dignidade/telemetry';

export interface IHandleSubscriptionGatewayErrorParameters {
  readonly caughtExecutionError: unknown;
  readonly gatewayModuleIdentifier: ModuleIdentifier;
  readonly correlationIdentifier: CorrelationIdentifier;
}

const GATEWAY_COLLAPSE_OPERATION_CODE = OperationCodeSchema.parse('GATEWAY_PROCESS_COLLAPSE');

/**
 * Normaliza fallos del gateway de suscripción, registra evidencia única y construye respuesta HTTP.
 *
 * @param parametersSnapshot - Error capturado, módulo emisor y correlación forense.
 * @returns {NextResponse} Respuesta JSON segura con `Cache-Control: no-store`.
 */
export const HandleSubscriptionGatewayError = (
  parametersSnapshot: IHandleSubscriptionGatewayErrorParameters,
): NextResponse => {
  const { caughtExecutionError, gatewayModuleIdentifier, correlationIdentifier } =
    parametersSnapshot;

  const isAlreadyNormalizedDomainExceptionBoolean =
    caughtExecutionError instanceof GlobalBaseException;

  const normalizedException = isAlreadyNormalizedDomainExceptionBoolean
    ? caughtExecutionError
    : MapHttpErrorToException(500, 'UNEXPECTED_GATEWAY_FAILURE', {
        originalErrorLiteral:
          caughtExecutionError instanceof Error
            ? caughtExecutionError.message
            : String(caughtExecutionError),
        correlationIdentifier,
      });

  if (!isAlreadyNormalizedDomainExceptionBoolean) {
    ReportForensicException(normalizedException, correlationIdentifier);
  }

  const isInternalServerFailureBoolean = normalizedException.httpStatusCodeNumeric >= 500;

  if (isInternalServerFailureBoolean && !isAlreadyNormalizedDomainExceptionBoolean) {
    void EmitTelemetrySignal({
      occurrenceTimestampISO: new Date().toISOString(),
      severityLevelLiteral: 'CRITICAL',
      moduleIdentifierLiteral: gatewayModuleIdentifier,
      operationCodeLiteral: GATEWAY_COLLAPSE_OPERATION_CODE,
      correlationIdentifier,
      messageContentLiteral:
        'Fallo interno durante la orquestación de suscripción al boletín ciudadano.',
      semanticIntentTag: 'API_GATEWAY_CRITICAL_FAULT',
      contextMetadataSnapshot: Object.freeze({
        httpStatusCodeNumeric: normalizedException.httpStatusCodeNumeric,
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
      status: normalizedException.httpStatusCodeNumeric,
      headers: {
        'Cache-Control': 'no-store',
        'X-Floripa-Correlation-ID': correlationIdentifier,
      },
    },
  );
};
