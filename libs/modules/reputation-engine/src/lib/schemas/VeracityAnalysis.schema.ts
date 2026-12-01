/**
 * @file libs/modules/reputation-engine/src/lib/schemas/VeracityAnalysis.schema.ts
 * @section Reputation Engine - Veracity Analysis Contract (SSOT)
 * @description Contrato de salida inmutable para la auditoría cognitiva de contenidos
 * cualitativos. Estructura la clasificación ética, las banderas semánticas y la acción
 * recomendada sobre un testimonio ciudadano.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO 20488.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

/**
 * Catálogo inmutable de indicadores semánticos detectados durante la auditoría cognitiva.
 */
export const SemanticFlagSchema = z
  .enum([
    'HATE_SPEECH_DETECTED',
    'SPAM_BOT_PATTERN',
    'LOGICAL_INCONSISTENCY',
    'SARCASM_DETECTED',
    'OBJECTIVE_TESTIMONY',
    'BIASED_REPRESENTATION',
  ])
  .describe('Etiquetas de clasificación ontológica generadas por el motor cognitivo.');

export type TSemanticFlag = z.infer<typeof SemanticFlagSchema>;

/**
 * Directivas técnicas de moderación sugeridas tras la evaluación cognitiva.
 */
export const ModerationActionSchema = z
  .enum(['APPROVE', 'FLAG_FOR_REVIEW', 'REJECT'])
  .describe('Directiva técnica de acción para el flujo de moderación.');

export type TModerationAction = z.infer<typeof ModerationActionSchema>;

/**
 * Esquema maestro inmutable que estructura los hallazgos de la auditoría de veracidad.
 */
export const VeracityAnalysisSchema = z
  .object({
    veracityConfidenceScoreNumeric: z
      .number()
      .min(0)
      .max(1)
      .describe('Nivel de certeza probabilística sobre la veracidad del contenido (0.0 a 1.0).'),
    semanticFlagsCollection: z
      .array(SemanticFlagSchema)
      .readonly()
      .describe('Colección inmutable de anomalías o características semánticas identificadas.'),
    moderationActionSuggestion: ModerationActionSchema,
    inferenceReasoningLiteral: z
      .string()
      .trim()
      .min(1)
      .describe('Explicación textual del razonamiento emitido por el motor de análisis.'),
  })
  .readonly()
  .describe('Contrato maestro inmutable de auditoría cognitiva de veracidad.');

export type IVeracityAnalysis = z.infer<typeof VeracityAnalysisSchema>;
