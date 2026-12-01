/**
 * @file libs/engines/health-analysis/src/lib/schemas/InferenceRequest.schema.ts
 * @section Health Analysis - Inference Request Schema
 * @description Contrato inmutable de entrada para las solicitudes de análisis
 * cognitivo, con soporte opcional de formato estructurado JSON e instrucción de sistema.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import { SupportedLocaleSchema } from '@floripa-dignidade/contracts';

/**
 * @name InferenceRequestSchema
 * @description Contrato de validación para solicitudes enviadas a los orquestadores cognitivos.
 */
export const InferenceRequestSchema = z
  .object({
    healthContextSnapshot: z
      .record(z.string(), z.unknown())
      .describe('Snapshot inmutable del estado o contexto bajo evaluación.'),

    analysisScopeTagsCollection: z
      .array(z.string())
      .min(1, { message: 'AT_LEAST_ONE_SCOPE_TAG_REQUIRED' })
      .readonly()
      .describe('Etiquetas semánticas de dominio para orientar la inferencia.'),

    inferencePriorityLevel: z
      .enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'])
      .default('MEDIUM')
      .describe('Prioridad operativa de procesamiento de la solicitud.'),

    preferredModelIdentifier: z
      .string()
      .trim()
      .min(3)
      .max(160)
      .optional()
      .describe('Identificador de modelo opcional para sobreescribir el predeterminado.'),

    systemInstructionPromptLiteral: z
      .string()
      .trim()
      .min(1)
      .max(4000)
      .optional()
      .describe('Instrucción de sistema opcional para guiar el formato de salida.'),

    responseMimeTypeLiteral: z
      .enum(['text/plain', 'application/json'])
      .optional()
      .describe('Formato de salida esperado (texto plano o JSON estructurado).'),

    localeIdentifier: SupportedLocaleSchema.optional().describe(
      'Código BCP 47 opcional para localizar observaciones y telemetría del driver.',
    ),
  })
  .readonly()
  .describe('Contrato inmutable de solicitud de inferencia cognitiva.');

export type IInferenceRequest = z.infer<typeof InferenceRequestSchema>;
