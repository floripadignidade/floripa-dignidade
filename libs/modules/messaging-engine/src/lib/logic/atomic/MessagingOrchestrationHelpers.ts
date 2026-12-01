/**
 * @file libs/modules/messaging-engine/src/lib/logic/atomic/MessagingOrchestrationHelpers.ts
 * @section Messaging Logic - Shared SRE Orchestration Helpers (Atom)
 * @description Utilitarios internos compartidos para prevención de doble reporte forense
 * (`WeakSet`), enmascaramiento LGPD de UUIDs opacos, creación segura de `AbortSignal.timeout`
 * y resolución unificada de credenciales Supabase.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { ValidateEnvironmentContract } from '@floripa-dignidade/environment-validator';
import {
  GlobalBaseException,
  InternalSystemException,
  MapHttpErrorToException,
} from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  type OperationCode,
  ReportForensicException,
} from '@floripa-dignidade/telemetry';

const REPORTED_MESSAGING_EXCEPTIONS = new WeakSet<GlobalBaseException>();

/**
 * Enmascara identificadores UUID v4 para telemetría SRE conforme a LGPD.
 */
export const maskOpaqueUuidLiteral = (rawIdentifierLiteral: string): string => {
  const normalizedLiteral = rawIdentifierLiteral.trim();
  return normalizedLiteral.length >= 12
    ? `${normalizedLiteral.slice(0, 8)}...${normalizedLiteral.slice(-4)}`
    : 'ID_PROTECTED';
};

/**
 * Construye `AbortSignal.timeout` cuando está disponible en el runtime actual.
 */
export const createMessagingTimeoutSignalAction = (
  timeoutInMillisecondsQuantity: number,
): AbortSignal | undefined =>
  typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
    ? AbortSignal.timeout(timeoutInMillisecondsQuantity)
    : undefined;

/**
 * Resuelve y normaliza las credenciales PostgREST de Supabase vía `ValidateEnvironmentContract`.
 */
export const resolveSupabaseRestCredentialsAction = async (
  correlationIdentifier: CorrelationIdentifier,
): Promise<{
  readonly supabaseBaseUrlLiteral: string;
  readonly serviceRoleKeySecret: string;
}> => {
  const { SUPABASE_URL: rawSupabaseUrlLiteral, SUPABASE_SERVICE_ROLE_KEY: serviceRoleKeySecret } =
    await ValidateEnvironmentContract(correlationIdentifier);

  return Object.freeze({
    supabaseBaseUrlLiteral: rawSupabaseUrlLiteral.trim().replace(/\/+$/, ''),
    serviceRoleKeySecret,
  });
};

/**
 * Reporta una excepción de dominio exactamente una vez evitando alertas duplicadas en cascada.
 */
export const reportMessagingExceptionOnceAction = (
  exceptionInstance: GlobalBaseException,
  correlationIdentifier: CorrelationIdentifier,
): GlobalBaseException => {
  if (!REPORTED_MESSAGING_EXCEPTIONS.has(exceptionInstance)) {
    REPORTED_MESSAGING_EXCEPTIONS.add(exceptionInstance);
    ReportForensicException(exceptionInstance, correlationIdentifier);
  }

  return exceptionInstance;
};

/**
 * Normaliza errores HTTP/red/timeout a `GlobalBaseException` sin duplicar reportes ya emitidos.
 */
export const normalizeAndReportMessagingErrorAction = (
  caughtExecutionError: unknown,
  moduleIdentifier: ModuleIdentifier,
  failureOperationCode: OperationCode,
  fallbackErrorCodeLiteral: string,
  correlationIdentifier: CorrelationIdentifier,
  metadataSnapshot: Readonly<Record<string, unknown>> = {},
): GlobalBaseException => {
  if (caughtExecutionError instanceof GlobalBaseException) {
    return reportMessagingExceptionOnceAction(caughtExecutionError, correlationIdentifier);
  }

  const isTimeoutErrorBoolean =
    caughtExecutionError instanceof Error &&
    (caughtExecutionError.name === 'TimeoutError' || caughtExecutionError.name === 'AbortError');
  const errorDescriptionLiteral =
    caughtExecutionError instanceof Error
      ? caughtExecutionError.message
      : String(caughtExecutionError);

  const normalizedException = isTimeoutErrorBoolean
    ? MapHttpErrorToException(504, `${fallbackErrorCodeLiteral}_TIMEOUT`, {
        originalErrorLiteral: errorDescriptionLiteral,
        correlationIdentifier,
      })
    : new InternalSystemException(fallbackErrorCodeLiteral, {
        originalErrorLiteral: errorDescriptionLiteral,
        correlationIdentifier,
      });

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: normalizedException.httpStatusCodeNumeric < 500 ? 'WARNING' : 'CRITICAL',
    moduleIdentifierLiteral: moduleIdentifier,
    operationCodeLiteral: failureOperationCode,
    correlationIdentifier,
    messageContentLiteral: `Fallo operativo en [${moduleIdentifier}].`,
    semanticIntentTag: 'MESSAGING_ORCHESTRATION_FAULT',
    contextMetadataSnapshot: Object.freeze({
      ...metadataSnapshot,
      errorTraceLiteral: errorDescriptionLiteral,
      operationalErrorCodeLiteral: normalizedException.operationalErrorCodeLiteral,
    }),
  });

  return reportMessagingExceptionOnceAction(normalizedException, correlationIdentifier);
};
