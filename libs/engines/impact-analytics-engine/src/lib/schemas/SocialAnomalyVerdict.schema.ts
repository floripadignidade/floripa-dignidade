/**
 * @file libs/engines/impact-analytics-engine/src/lib/schemas/SocialAnomalyVerdict.schema.ts
 * @section Impact Analytics - Social Anomaly Verdict Schema
 * @description Contrato de salida inmutable para el detector multidimensional
 * de anomalías entre inversión pública, confianza y consenso comunitario.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

/** Niveles de severidad para clasificación de anomalías sociales. */
export const AnomalySeveritySchema = z
  .enum(['CRITICAL_DISCREPANCY', 'HIGH_POLARIZATION', 'LOW_PARTICIPATION', 'NOMINAL_HEALTH'])
  .describe('Severidad técnica de la anomalía social detectada.');

export type TAnomalySeverity = z.infer<typeof AnomalySeveritySchema>;

/**
 * @name SocialAnomalyVerdictSchema
 * @description Contrato inmutable del dictamen generado por el detector de anomalías.
 */
export const SocialAnomalyVerdictSchema = z
  .object({
    isAnomalyDetectedBoolean: z
      .boolean()
      .describe('Indica si el sistema recomienda auditoría manual prioritaria.'),

    anomalySeverityLiteral: AnomalySeveritySchema,

    anomalyProbabilityNumeric: z
      .number()
      .min(0)
      .max(1)
      .describe('Coeficiente de probabilidad de anomalía entre 0.0 y 1.0.'),

    inferenceReasoningLiteral: z
      .string()
      .describe('Clave o literal de justificación detrás del veredicto emitido.'),

    algorithmVersionLiteral: z
      .string()
      .default('HOLISTIC_SRE_V1.0')
      .describe('Identificador de versión del modelo heurístico aplicado.'),
  })
  .readonly()
  .describe('Contrato maestro inmutable de veredicto de anomalía social.');

export type ISocialAnomalyVerdict = z.infer<typeof SocialAnomalyVerdictSchema>;
