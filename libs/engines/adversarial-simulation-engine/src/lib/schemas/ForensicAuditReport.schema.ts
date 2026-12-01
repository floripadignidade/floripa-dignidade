/**
 * @file libs/engines/adversarial-simulation-engine/src/lib/schemas/ForensicAuditReport.schema.ts
 * @section Adversarial Engine Contracts - Forensic Audit Report Schema
 * @description Define la estructura inmutable del reporte consolidado que agrupa
 * todas las vulnerabilidades detectadas durante una sesión de simulación.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import { AdversarialVulnerabilitySchema } from './AdversarialVulnerability.schema';

/**
 * @name ForensicAuditReportSchema
 * @description Contenedor maestro inmutable del resultado de la simulación ofensiva.
 */
export const ForensicAuditReportSchema = z
  .object({
    reportIdentifier: z
      .string()
      .uuid()
      .describe('Identificador UUID único de la sesión de auditoría adversaria.'),

    totalSimulationsExecutedQuantity: z
      .number()
      .int()
      .nonnegative()
      .describe('Volumen total de evaluaciones de inyección ejecutadas.'),

    executionDurationInMillisecondsNumeric: z
      .number()
      .nonnegative()
      .describe('Duración total de la auditoría en milisegundos.'),

    detectedVulnerabilitiesCollection: z
      .array(AdversarialVulnerabilitySchema)
      .readonly()
      .describe('Colección inmutable de brechas de seguridad confirmadas.'),

    auditStartTimestampISO: z.string().datetime(),
    auditEndTimestampISO: z.string().datetime(),
  })
  .readonly();

export type IForensicAuditReport = z.infer<typeof ForensicAuditReportSchema>;
