/**
 * @file libs/modules/reputation-engine/src/lib/schemas/PublicEvaluationPulse.schema.ts
 * @section Reputation Engine - Public Evaluation Pulse Contract (SSOT)
 * @description Define el contrato inmutable para los eventos de evaluación ciudadana
 * conforme al estándar ISO 20488 para la integridad de reseñas y evaluaciones públicas.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO 20488.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

/**
 * Identificador nominal único universal para la transacción de evaluación.
 */
export const EvaluationTransactionIdentifierSchema = z
  .string()
  .uuid()
  .describe('Identificador UUID v4 inalterable de la transacción de evaluación.')
  .brand<'EvaluationTransactionIdentifier'>();

export type TEvaluationTransactionIdentifier = z.infer<
  typeof EvaluationTransactionIdentifierSchema
>;

/**
 * Identificador nominal único universal para la entidad evaluada.
 */
export const EvaluatedEntityIdentifierSchema = z
  .string()
  .uuid()
  .describe('Referencia UUID v4 de la entidad pública, organización o contenido evaluado.')
  .brand<'EvaluatedEntityIdentifier'>();

export type TEvaluatedEntityIdentifier = z.infer<typeof EvaluatedEntityIdentifierSchema>;

/**
 * Identificador nominal único universal para el ciudadano evaluador.
 */
export const EvaluatorIdentityIdentifierSchema = z
  .string()
  .uuid()
  .describe('Identificador UUID v4 del ciudadano que emite la evaluación.')
  .brand<'EvaluatorIdentityIdentifier'>();

export type TEvaluatorIdentityIdentifier = z.infer<typeof EvaluatorIdentityIdentifierSchema>;

/**
 * Categorías oficiales sujetas a evaluación comunitaria.
 */
export const EvaluatedEntityTypeSchema = z
  .enum([
    'CITIZEN_IDENTITY',
    'INSTITUTIONAL_ORGANIZATION',
    'NEWS_ARTICLE_CONTENT',
    'HUMAN_RIGHTS_REPORT',
  ])
  .describe('Categoría técnica de la entidad que recibe la evaluación pública.');

export type TEvaluatedEntityType = z.infer<typeof EvaluatedEntityTypeSchema>;

/**
 * Contrato maestro inmutable de una interacción de evaluación ciudadana.
 */
export const PublicEvaluationPulseSchema = z
  .object({
    evaluationTransactionIdentifier: EvaluationTransactionIdentifierSchema,
    targetEntityIdentifier: EvaluatedEntityIdentifierSchema,
    targetEntityType: EvaluatedEntityTypeSchema,
    evaluatorIdentityIdentifier: EvaluatorIdentityIdentifierSchema,
    quantitativeTrustScoreNumeric: z
      .number()
      .min(0)
      .max(1)
      .describe('Grado de credibilidad otorgado: 0.0 (nulo) a 1.0 (total).'),
    qualitativeCommentaryLiteral: z
      .string()
      .trim()
      .min(10, { message: 'REPUTATION.ERRORS.COMMENTARY_TOO_SHORT' })
      .max(1000, { message: 'REPUTATION.ERRORS.COMMENTARY_EXCEEDS_MAXIMUM_LENGTH' })
      .optional()
      .describe('Argumentación textual opcional que fundamenta la puntuación numérica.'),
    hasSupportingEvidenceBoolean: z
      .boolean()
      .default(false)
      .describe('Indica si el ciudadano vinculó pruebas documentales o multimedia.'),
    territorialContextLiteral: z
      .string()
      .trim()
      .optional()
      .describe('Ubicación física vinculada a la evaluación (ej: "TAPERA").'),
    metadataSnapshot: z
      .record(z.string(), z.unknown())
      .readonly()
      .optional()
      .describe('Captura inmutable de metadatos del sensor o ponderación estadística.'),
  })
  .readonly()
  .describe('Contrato maestro inmutable de un pulso de evaluación pública.');

export type IPublicEvaluationPulse = z.infer<typeof PublicEvaluationPulseSchema>;
