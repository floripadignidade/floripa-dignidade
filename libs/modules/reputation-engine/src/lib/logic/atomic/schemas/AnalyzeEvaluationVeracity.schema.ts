/**
 * @file libs/modules/reputation-engine/src/lib/logic/atomic/schemas/AnalyzeEvaluationVeracity.schema.ts
 * @section Reputation Contracts - Veracity Audit Input Schema
 * @description Define el contrato inmutable de entrada para la auditoría cognitiva
 * de veracidad cualitativa sobre testimonios ciudadanos.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

/**
 * Validador de entrada para el analizador de veracidad cualitativa.
 */
export const AnalyzeEvaluationVeracityParametersSchema = z
  .object({
    qualitativeContentLiteral: z
      .string()
      .trim()
      .min(10, { message: 'CONTENT_TOO_SHORT_FOR_ANALYSIS' })
      .max(2000, { message: 'CONTENT_EXCEEDS_COGNITIVE_LIMIT' })
      .describe('Texto argumentativo del ciudadano para la auditoría ética.'),
    targetEntityIdentifier: z
      .string()
      .trim()
      .uuid()
      .describe('Identificador UUID v4 de la entidad que recibe la evaluación.'),
    correlationIdentifier: z
      .string()
      .trim()
      .uuid()
      .describe('Identificador de correlación UUID v4 para trazabilidad SRE.'),
    localeIdentifier: z
      .string()
      .trim()
      .min(2)
      .optional()
      .describe('Código BCP 47 opcional para contexto lingüístico.'),
  })
  .readonly()
  .describe('Parámetros inmutables de entrada para el análisis cognitivo de veracidad.');

export type IAnalyzeEvaluationVeracityParameters = z.infer<
  typeof AnalyzeEvaluationVeracityParametersSchema
>;
