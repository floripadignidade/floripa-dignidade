/**
 * @file libs/engines/health-monitor/src/lib/logic/atomic/ExecuteProbeWithTimeoutGuard.ts
 * @section Health Monitor - Probe Timeout Guard Executor (Atom)
 * @description Ejecuta una sonda asíncrona de infraestructura con límite estricto de
 * tiempo (`timeoutInMillisecondsQuantity`) y propagación de `AbortSignal` para cancelar
 * recursos de red expirados, devolviendo disponibilidad, latencia y código HTTP normalizado.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad y Rendimiento).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { THealthProbeAction } from './schemas/MonitorInfrastructureService.schema';

/**
 * @interface IHealthProbeExecutionResult
 * @description Resultado inmutable de la ejecución cronometrada de una sonda de salud.
 */
export interface IHealthProbeExecutionResult {
  readonly isServiceAvailableBoolean: boolean;
  readonly executionLatencyInMillisecondsQuantity: number;
  readonly failureDiagnosticLiteral: string | undefined;
  readonly httpStatusCodeNumeric: 200 | 503 | 504;
}

const PROBE_TIMEOUT_ERROR_MARKER_LITERAL = 'HEALTH_PROBE_TIMEOUT_EXCEEDED';

const executeActionWithAbortableTimeout = async (
  executeHealthCheckAction: THealthProbeAction,
  timeoutInMillisecondsQuantity: number,
  timeoutMessageLiteral: string,
): Promise<void> => {
  const abortControllerInstance = new AbortController();
  let timeoutHandleReference: ReturnType<typeof setTimeout> | undefined;

  const timeoutErrorInstance = new Error(
    `${PROBE_TIMEOUT_ERROR_MARKER_LITERAL}:${timeoutMessageLiteral}`,
  );

  const timeoutGuardPromise = new Promise<never>((_resolve, reject) => {
    timeoutHandleReference = setTimeout(() => {
      abortControllerInstance.abort(timeoutErrorInstance);
      reject(timeoutErrorInstance);
    }, timeoutInMillisecondsQuantity);
  });

  try {
    await Promise.race([
      executeHealthCheckAction(abortControllerInstance.signal),
      timeoutGuardPromise,
    ]);
  } finally {
    if (timeoutHandleReference !== undefined) {
      clearTimeout(timeoutHandleReference);
    }
  }
};

/**
 * Ejecuta la sonda protegida por timeout con `AbortSignal` y mide latencia sin emitir
 * alertas duplicadas (la emisión SRE consolidada ocurre en `EmitHealthProbeOutcomeTelemetry`).
 *
 * @param executeHealthCheckAction - Acción asíncrona de verificación física/lógica.
 * @param timeoutInMillisecondsQuantity - Límite máximo de espera en milisegundos.
 * @param timeoutMessageLiteral - Mensaje diagnóstico localizado para vencimiento de tiempo.
 * @returns {Promise<IHealthProbeExecutionResult>} Snapshot con disponibilidad, latencia y diagnóstico.
 */
export const ExecuteProbeWithTimeoutGuard = async (
  executeHealthCheckAction: THealthProbeAction,
  timeoutInMillisecondsQuantity: number,
  timeoutMessageLiteral: string,
): Promise<IHealthProbeExecutionResult> => {
  const executionStartTimestampNumeric = globalThis.performance.now();

  try {
    await executeActionWithAbortableTimeout(
      executeHealthCheckAction,
      timeoutInMillisecondsQuantity,
      timeoutMessageLiteral,
    );

    const executionLatencyInMillisecondsQuantity = Math.max(
      0,
      Math.round(globalThis.performance.now() - executionStartTimestampNumeric),
    );

    return Object.freeze({
      isServiceAvailableBoolean: true,
      executionLatencyInMillisecondsQuantity,
      failureDiagnosticLiteral: undefined,
      httpStatusCodeNumeric: 200,
    });
  } catch (caughtProbeExecutionError: unknown) {
    const executionLatencyInMillisecondsQuantity = Math.max(
      0,
      Math.round(globalThis.performance.now() - executionStartTimestampNumeric),
    );

    const errorDescriptionLiteral =
      caughtProbeExecutionError instanceof Error
        ? caughtProbeExecutionError.message
        : String(caughtProbeExecutionError);

    const isTimeoutErrorBoolean =
      errorDescriptionLiteral.startsWith(PROBE_TIMEOUT_ERROR_MARKER_LITERAL) ||
      (caughtProbeExecutionError instanceof Error &&
        (caughtProbeExecutionError.name === 'AbortError' ||
          caughtProbeExecutionError.name === 'TimeoutError'));

    return Object.freeze({
      isServiceAvailableBoolean: false,
      executionLatencyInMillisecondsQuantity,
      failureDiagnosticLiteral: errorDescriptionLiteral,
      httpStatusCodeNumeric: isTimeoutErrorBoolean ? 504 : 503,
    });
  }
};
