/**
 * @file libs/engines/health-analysis/src/lib/providers/schemas/TriageOpenAICompatibleResponse.schema.ts
 * @section Cognitive Analysis Contracts - OpenAI-Compatible Triage Schema (Atom)
 * @description Contratos Zod inmutables para validar cuerpos JSON de éxito y error
 * en respuestas HTTP de proveedores OpenAI Chat Completions (Groq, OpenRouter, HF).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

export const OPENAI_COMPATIBLE_DEGRADED_LATENCY_THRESHOLD_MILLISECONDS_QUANTITY = 3_000;

export const OpenAICompatibleCompletionResponseSchema = z
  .object({
    id: z.string().optional(),
    model: z.string().optional(),
    choices: z
      .array(
        z
          .object({
            message: z
              .object({
                role: z.string().optional(),
                content: z.string().nullable().optional(),
                reasoning: z.string().nullable().optional(),
              })
              .readonly()
              .optional(),
            text: z.string().optional(),
            finish_reason: z.string().nullable().optional(),
          })
          .readonly(),
      )
      .min(1),
    usage: z
      .object({
        prompt_tokens: z.number().int().nonnegative().optional(),
        completion_tokens: z.number().int().nonnegative().optional(),
        total_tokens: z.number().int().nonnegative().optional(),
      })
      .readonly()
      .optional(),
  })
  .readonly();

export const OpenAICompatibleErrorBodySchema = z
  .object({
    error: z
      .union([
        z.string(),
        z
          .object({
            message: z.string().optional(),
            type: z.string().optional(),
            code: z.union([z.string(), z.number()]).optional(),
          })
          .readonly(),
      ])
      .optional(),
    message: z.string().optional(),
    estimated_time: z.number().nonnegative().optional(),
  })
  .readonly();
