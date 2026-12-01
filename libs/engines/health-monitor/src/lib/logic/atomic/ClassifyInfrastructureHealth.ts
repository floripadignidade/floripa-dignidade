/**
 * @file libs/engines/health-monitor/src/lib/logic/atomic/ClassifyInfrastructureHealth.ts
 * @section Health Monitor - Health Classification Atom
 * @description Átomo de lógica pura encargado de determinar el estado categórico
 * de un servicio basándose en su disponibilidad física y umbral configurable de latencia.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { HealthStatus } from '../../schemas/HealthStatus.schema';
import { DEFAULT_DEGRADED_LATENCY_THRESHOLD_IN_MILLISECONDS_QUANTITY } from './schemas/MonitorInfrastructureService.schema';

/**
 * Resuelve el estado ontológico de salud de un servicio interno o externo.
 *
 * @param isServiceAvailableBoolean - Indica si la sonda finalizó sin errores ni timeout.
 * @param latencyInMillisecondsQuantity - Tiempo de respuesta medido en milisegundos.
 * @param degradedLatencyThresholdInMillisecondsQuantity - Umbral máximo nominal (por defecto `500 ms`).
 * @returns {HealthStatus} `'UP' | 'DEGRADED' | 'DOWN'`.
 */
export const ClassifyInfrastructureHealth = (
  isServiceAvailableBoolean: boolean,
  latencyInMillisecondsQuantity: number,
  degradedLatencyThresholdInMillisecondsQuantity: number = DEFAULT_DEGRADED_LATENCY_THRESHOLD_IN_MILLISECONDS_QUANTITY,
): HealthStatus => {
  if (!isServiceAvailableBoolean) {
    return 'DOWN';
  }

  const isDegradedBoolean =
    latencyInMillisecondsQuantity > degradedLatencyThresholdInMillisecondsQuantity;

  return isDegradedBoolean ? 'DEGRADED' : 'UP';
};
