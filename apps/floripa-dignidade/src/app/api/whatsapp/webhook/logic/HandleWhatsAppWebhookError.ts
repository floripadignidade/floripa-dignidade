/**
 * @file apps/floripa-dignidade/src/app/api/whatsapp/webhook/logic/HandleWhatsAppWebhookError.ts
 * @section WhatsApp Webhook Logic - Forensic Error Handler (Atom)
 * @description Normaliza excepciones del gateway WhatsApp evitando doble reporte cuando la
 * excepción ya fue normalizada por un módulo de dominio (`GlobalBaseException`), conserva el
 * código HTTP RFC 9110 exacto y adjunta `X-Floripa-Correlation-ID` sin filtrar detalles `5xx`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Node.js Runtime).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { NextResponse } from 'next/server';

import { GlobalBaseException, MapHttpErrorToException } from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  type ModuleIdentifier,
  type OperationCode,
  OperationCodeSchema,
  ReportForensicException,
} from '@floripa-dignidade/telemetry';

import { EmitWhatsAppGatewayTelemetry } from './EmitWhatsAppGatewayTelemetry';

/**
 * @interface IHandleWhatsAppWebhookErrorParameters
 * @description Contrato inmutable de contexto para gestionar fallos del webhook de Meta.
 */
export interface IHandleWhatsAppWebhookErrorParameters {
  readonly caughtExecutionError: unknown;
  readonly gatewayModuleIdentifier: ModuleIdentifier;
  readonly correlationIdentifier: CorrelationIdentifier;
}

const GATEWAY_COLLAPSE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'WHATSAPP_WEBHOOK_GATEWAY_COLLAPSE',
);

const HTTP_ERROR_RESPONSE_BODIES_MAPPING: Readonly<Record<number, string>> = Object.freeze({
  400: 'BAD_REQUEST_SIGNAL',
  401: 'UNAUTHORIZED_SIGNAL',
  403: 'FORBIDDEN_SIGNAL',
});

/**
 * Normaliza la excepción capturada, emite trazabilidad única y construye la respuesta HTTP segura.
 *
 * @param parametersSnapshot - Error capturado, identificador de módulo y correlación forense.
 * @returns {NextResponse} Respuesta textual con estatus HTTP real y cabecera `X-Floripa-Correlation-ID`.
 */
export const HandleWhatsAppWebhookError = (
  parametersSnapshot: IHandleWhatsAppWebhookErrorParameters,
): NextResponse => {
  const { caughtExecutionError, gatewayModuleIdentifier, correlationIdentifier } =
    parametersSnapshot;

  const isAlreadyNormalizedDomainExceptionBoolean =
    caughtExecutionError instanceof GlobalBaseException;

  const normalizedException = isAlreadyNormalizedDomainExceptionBoolean
    ? caughtExecutionError
    : MapHttpErrorToException(500, 'UNEXPECTED_WEBHOOK_ORCHESTRATION_FAULT', {
        originalErrorLiteral:
          caughtExecutionError instanceof Error
            ? caughtExecutionError.message
            : String(caughtExecutionError),
      });

  if (!isAlreadyNormalizedDomainExceptionBoolean) {
    ReportForensicException(normalizedException, correlationIdentifier);
  }

  const statusCodeNumeric = normalizedException.httpStatusCodeNumeric;
  const isCriticalServerFaultBoolean = statusCodeNumeric >= 500;

  if (isCriticalServerFaultBoolean && !isAlreadyNormalizedDomainExceptionBoolean) {
    EmitWhatsAppGatewayTelemetry({
      severityLevelLiteral: 'CRITICAL',
      gatewayModuleIdentifier,
      operationCodeLiteral: GATEWAY_COLLAPSE_OPERATION_CODE,
      correlationIdentifier,
      messageContentLiteral:
        'Fallo interno durante el procesamiento de señal en el gateway de WhatsApp.',
      semanticIntentTag: 'API_GATEWAY_CRITICAL_FAULT',
      contextMetadataSnapshot: Object.freeze({
        httpStatusCodeNumeric: statusCodeNumeric,
        operationalErrorCodeLiteral: normalizedException.operationalErrorCodeLiteral,
      }),
    });
  }

  const responseBodyLiteral = isCriticalServerFaultBoolean
    ? 'INTERNAL_SERVICE_ERROR'
    : (HTTP_ERROR_RESPONSE_BODIES_MAPPING[statusCodeNumeric] ?? 'REJECTED_SIGNAL');

  return new NextResponse(responseBodyLiteral, {
    status: statusCodeNumeric,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Floripa-Correlation-ID': correlationIdentifier,
    },
  });
};
