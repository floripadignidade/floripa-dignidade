/**
 * @file libs/engines/impact-analytics-engine/src/lib/schemas/EvaluationInput.schema.ts
 * @section Impact Analytics - Evaluation Input Contract
 * @description Contrato agnóstico de entrada para pulsos de evaluación o reacción
 * ciudadana, desacoplado de los módulos de dominio consumidores.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Modularidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

export const EvaluationInputSchema = z
  .object({
    /** Valor numérico normalizado de confianza otorgada (0.0 a 1.0). */
    quantitativeTrustScoreNumeric: z
      .number()
      .min(0)
      .max(1)
      .describe('Puntuación normalizada de confianza entre 0.0 y 1.0.'),

    /** Identificador UUID del ciudadano evaluador (null cuando la participación es anónima). */
    evaluatorIdentityIdentifier: z
      .string()
      .uuid()
      .nullable()
      .describe('Identificador UUID del evaluador autenticado o null si es anónimo.'),

    /** Peso de autoridad opcional precalculado por el módulo de identidad [0.1..1.0]. */
    identityTrustWeightScoreNumeric: z
      .number()
      .min(0.1)
      .max(1)
      .optional()
      .describe('Peso de autoridad opcional en rango [0.1, 1.0] del evaluador.'),

    /** Contexto geográfico o barrio asociado al pulso ciudadano. */
    territorialContextLiteral: z
      .string()
      .trim()
      .optional()
      .describe('Denominación territorial opcional para agregación geográfica.'),
  })
  .readonly()
  .describe('Contrato agnóstico inmutable de entrada para evaluaciones ciudadanas.');

export type IEvaluationInput = z.infer<typeof EvaluationInputSchema>;
