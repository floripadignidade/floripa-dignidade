/**
 * @file libs/engines/health-monitor/src/lib/schemas/HealthStatus.schema.ts
 * @section Health Monitor Contracts - Infrastructure Health Status Schema
 * @description Contrato Zod inmutable para representar el estado ontológico y el
 * reporte cronometrado de salud de los servicios del ecosistema.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

/**
 * Estados ontológicos posibles para un servicio del ecosistema:
 * - `UP`: responde dentro de los umbrales nominales.
 * - `DEGRADED`: responde con latencia superior al umbral establecido.
 * - `DOWN`: no responde o retorna un fallo crítico / timeout.
 */
export const HealthStatusSchema = z
  .enum(['UP', 'DEGRADED', 'DOWN'])
  .describe('Estados ontológicos de salud de un servicio.');

/**
 * Tipo inferido para el estado de salud de infraestructura.
 */
export type HealthStatus = z.infer<typeof HealthStatusSchema>;

/**
 * Contrato inmutable del reporte de verificación de infraestructura.
 */
export const InfrastructureCheckSchema = z
  .object({
    serviceName: z
      .string()
      .trim()
      .min(2)
      .describe('Nombre técnico del servicio evaluado (por ejemplo, SUPABASE_REST_API).'),

    status: HealthStatusSchema.describe('Resultado categórico de la evaluación.'),

    latencyInMilliseconds: z
      .number()
      .finite()
      .nonnegative()
      .describe('Tiempo exacto de respuesta medido en milisegundos.'),

    lastCheckTimestamp: z
      .string()
      .datetime()
      .describe('Marca temporal ISO 8601 del momento exacto de la verificación.'),
  })
  .readonly()
  .describe('Reporte inmutable emitido por el monitor de salud de infraestructura.');

/**
 * Interfaz inmutable del reporte de salud de infraestructura.
 */
export type IInfrastructureCheck = z.infer<typeof InfrastructureCheckSchema>;
