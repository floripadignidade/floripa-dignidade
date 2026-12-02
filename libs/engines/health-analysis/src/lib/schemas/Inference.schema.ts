/**
 * @file libs/engines/health-analysis/src/lib/schemas/Inference.schema.ts
 * @section Health Analysis - Cognitive Inference Schema
 * @description Contrato inmutable de Única Fuente de Verdad para el catálogo de
 * proveedores cognitivos autorizados y la estructura de respuestas del motor de
 * análisis de salud. Incorpora Groq Cloud y OpenRouter junto a Google Gemini,
 * Hugging Face y los alias de compatibilidad elástica.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Multi-Cloud).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad y Portabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

/**
 * @name AIProviderSchema
 * @description Catálogo oficial de proveedores de inferencia cognitiva autorizados.
 */
export const AIProviderSchema = z
  .enum(['GROQ', 'OPENROUTER', 'GOOGLE_GEMINI', 'HUGGING_FACE', 'OPENAI', 'ANTHROPIC', 'LOCAL_SLM'])
  .describe('Identificadores de proveedores de inferencia cognitiva autorizados.');

/**
 * @name TAIProvider
 * @description Unión nominal derivada de los proveedores cognitivos autorizados.
 */
export type TAIProvider = z.infer<typeof AIProviderSchema>;

/**
 * @name InferenceResponseSchema
 * @description Contrato maestro inmutable de respuesta de inferencia cognitiva.
 */
export const InferenceResponseSchema = z
  .object({
    analysisId: z
      .string()
      .uuid()
      .describe('Identificador único inalterable de la operación de inferencia.'),

    confidenceScore: z
      .number()
      .min(0)
      .max(1)
      .describe('Nivel de certeza probabilística del modelo sobre el análisis (0.0 a 1.0).'),

    observation: z
      .string()
      .describe('Razonamiento textual o JSON generado por el proveedor cognitivo.'),

    suggestedAction: z
      .enum(['NONE', 'RESTART_MODULE', 'CACHE_PURGE', 'CODE_REFACTOR_REQUIRED'])
      .describe('Directiva técnica recomendada para el componente evaluado.'),

    detectedAnomalies: z
      .array(z.string())
      .readonly()
      .describe('Colección inmutable de anomalías o desviaciones identificadas.'),

    metadata: z
      .record(z.string(), z.unknown())
      .readonly()
      .describe('Metadatos técnicos del proveedor (modelo, latencia, tokens, JSON estructurado).'),
  })
  .readonly()
  .describe('Contrato maestro inmutable de respuesta de inferencia cognitiva.');

/**
 * @name IInferenceResponse
 * @description Interfaz inmutable inferida para la respuesta certificada de inferencia cognitiva.
 */
export type IInferenceResponse = z.infer<typeof InferenceResponseSchema>;
