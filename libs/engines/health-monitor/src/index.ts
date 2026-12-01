/**
 * @file libs/engines/health-monitor/src/index.ts
 * @section Health Monitor Engine - Master Entry Point (Barrel)
 * @description Único punto de exportación autorizado para el motor de sondas de
 * disponibilidad e infraestructura (`@floripa-dignidade/health-monitor`). Expone
 * exportaciones nominales explícitas bajo doctrina Source-First.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

export const HEALTH_MONITOR_VERSION = '1.4.0';

export { HealthStatusSchema, InfrastructureCheckSchema } from './lib/schemas/HealthStatus.schema';

export type { HealthStatus, IInfrastructureCheck } from './lib/schemas/HealthStatus.schema';

export {
  DEFAULT_DEGRADED_LATENCY_THRESHOLD_IN_MILLISECONDS_QUANTITY,
  DEFAULT_PROBE_TIMEOUT_IN_MILLISECONDS_QUANTITY,
  MonitorInfrastructureServiceOptionsSchema,
  ServiceNameIdentifierSchema,
} from './lib/logic/atomic/schemas/MonitorInfrastructureService.schema';

export type {
  IMonitorInfrastructureServiceOptions,
  IMonitorInfrastructureServiceOptionsInput,
  THealthProbeAction,
} from './lib/logic/atomic/schemas/MonitorInfrastructureService.schema';

export { MonitorInfrastructureService } from './lib/logic/MonitorInfrastructureService';
export { ClassifyInfrastructureHealth } from './lib/logic/atomic/ClassifyInfrastructureHealth';
