/**
 * @file apps/floripa-dignidade/src/app/api/newsletter/confirm/logic/HandleConfirmationGatewayError.ts
 * @section Newsletter Confirm Logic - Forensic Error Handler (Atom)
 * @description Normaliza excepciones del gateway de confirmación evitando duplicar reportes ya
 * emitidos por `@floripa-dignidade/newsletter` y construye redirecciones seguras con `trace`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { NextResponse } from 'next/server';

import type { TSupportedLocale } from '@floripa-dignidade/contracts';
import {
  GlobalBaseException,
  MapHttpErrorToException,
  ValidationException,
} from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  OperationCodeSchema,
  ReportForensicException,
} from '@floripa-dignidade/telemetry';

export interface IHandleConfirmationGatewayErrorParameters {
  readonly caughtExecutionError: unknown;
  readonly resolvedLocaleIdentifier: TSupportedLocale;
  readonly requestUrlLiteral: string;
  readonly gatewayModuleIdentifier: ModuleIdentifier;
  readonly correlationIdentifier: CorrelationIdentifier;
}

const TOKEN_REJECTED_OPERATION_CODE = OperationCodeSchema.parse(
  'CONFIRMATION_TOKEN_VALIDATION_REJECTED',
);
const GATEWAY_FAILURE_OPERATION_CODE = OperationCodeSchema.parse('CONFIRMATION_GATEWAY_FAILURE');

const normalizeConfirmationExceptionAction = (
  caughtExecutionError: unknown,
  correlationIdentifier: CorrelationIdentifier,
): {
  readonly normalizedException: GlobalBaseException;
  readonly isAlreadyNormalizedBoolean: boolean;
} => {
  if (caughtExecutionError instanceof GlobalBaseException) {
    return { normalizedException: caughtExecutionError, isAlreadyNormalizedBoolean: true };
  }

  const originalErrorLiteral =
    caughtExecutionError instanceof Error
      ? caughtExecutionError.message
      : String(caughtExecutionError);

  const normalizedException = MapHttpErrorToException(500, 'UNEXPECTED_CONFIRMATION_FAULT', {
    originalErrorLiteral,
    correlationIdentifier,
  });
  ReportForensicException(normalizedException, correlationIdentifier);

  return { normalizedException, isAlreadyNormalizedBoolean: false };
};

const emitConfirmationFailureTelemetryAction = (
  gatewayModuleIdentifier: ModuleIdentifier,
  correlationIdentifier: CorrelationIdentifier,
  resolvedLocaleIdentifier: TSupportedLocale,
  normalizedException: GlobalBaseException,
  isTokenValidationFailureBoolean: boolean,
): void => {
  const isCriticalServerFaultBoolean = normalizedException.httpStatusCodeNumeric >= 500;

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: isCriticalServerFaultBoolean ? 'CRITICAL' : 'WARNING',
    moduleIdentifierLiteral: gatewayModuleIdentifier,
    operationCodeLiteral: isTokenValidationFailureBoolean
      ? TOKEN_REJECTED_OPERATION_CODE
      : GATEWAY_FAILURE_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral: isTokenValidationFailureBoolean
      ? `Token de confirmación rechazado en frontera para [${resolvedLocaleIdentifier}].`
      : `Fallo interno durante la confirmación de suscripción en [${resolvedLocaleIdentifier}].`,
    semanticIntentTag: isTokenValidationFailureBoolean
      ? 'SECURITY_TOKEN_VALIDATION_WARNING'
      : 'API_GATEWAY_CRITICAL_FAULT',
    contextMetadataSnapshot: Object.freeze({
      resolvedLocaleIdentifier,
      httpStatusCodeNumeric: normalizedException.httpStatusCodeNumeric,
      operationalErrorCodeLiteral: normalizedException.operationalErrorCodeLiteral,
    }),
  });
};

/**
 * Procesa el fallo de confirmación, registra traza única SRE y redirige a la vista localizada.
 *
 * @param parametersSnapshot - Excepción capturada, idioma activo, URL y correlación forense.
 * @returns {NextResponse} Redirección HTTP con cabecera `X-Floripa-Correlation-ID`.
 */
export const HandleConfirmationGatewayError = (
  parametersSnapshot: IHandleConfirmationGatewayErrorParameters,
): NextResponse => {
  const {
    caughtExecutionError,
    resolvedLocaleIdentifier,
    requestUrlLiteral,
    gatewayModuleIdentifier,
    correlationIdentifier,
  } = parametersSnapshot;

  const { normalizedException, isAlreadyNormalizedBoolean } = normalizeConfirmationExceptionAction(
    caughtExecutionError,
    correlationIdentifier,
  );

  const isTokenValidationFailureBoolean = normalizedException instanceof ValidationException;

  if (!isAlreadyNormalizedBoolean || isTokenValidationFailureBoolean) {
    emitConfirmationFailureTelemetryAction(
      gatewayModuleIdentifier,
      correlationIdentifier,
      resolvedLocaleIdentifier,
      normalizedException,
      isTokenValidationFailureBoolean,
    );
  }

  const targetRelativePathLiteral = isTokenValidationFailureBoolean
    ? `/${resolvedLocaleIdentifier}/newsletter/invalid-token?trace=${encodeURIComponent(correlationIdentifier)}`
    : `/${resolvedLocaleIdentifier}/error?code=CONFIRMATION_FAULT&trace=${encodeURIComponent(correlationIdentifier)}`;

  const redirectResponse = NextResponse.redirect(
    new URL(targetRelativePathLiteral, requestUrlLiteral),
  );
  redirectResponse.headers.set('Cache-Control', 'no-store');
  redirectResponse.headers.set('X-Floripa-Correlation-ID', correlationIdentifier);

  return redirectResponse;
};
