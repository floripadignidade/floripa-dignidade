/**
 * @file libs/engines/health-analysis/src/lib/providers/schemas/OpenAICompatibleInferenceDriver.schema.ts
 * @section Cognitive Analysis Contracts - OpenAI-Compatible Driver Schema (Atom)
 * @description Contratos Zod e interfaces inmutables para opciones de ejecución,
 * métricas de tokens y cuotas HTTP de proveedores OpenAI Chat Completions.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0015 / ADR 0030).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import { DEFAULT_LOCALE_IDENTIFIER, SupportedLocaleSchema } from '@floripa-dignidade/contracts';
import { CorrelationIdentifierSchema } from '@floripa-dignidade/telemetry';

export const DEFAULT_OPENAI_COMPATIBLE_TIMEOUT_IN_MILLISECONDS_QUANTITY = 12_000;
export const DEFAULT_OPENAI_COMPATIBLE_MAX_TOKENS_QUANTITY = 512;
export const DEFAULT_OPENAI_COMPATIBLE_TEMPERATURE_NUMERIC = 0.2;

export const OpenAICompatibleProviderSchema = z
  .enum(['GROQ', 'OPENROUTER', 'HUGGING_FACE'])
  .describe('Proveedores cognitivos físicos soportados vía OpenAI Chat Completions.');

export type TOpenAICompatibleProvider = z.infer<typeof OpenAICompatibleProviderSchema>;

export type TOpenAICompatibleMaxTokensField = 'max_completion_tokens' | 'max_tokens';

export const OpenAICompatibleDriverOptionsSchema = z
  .object({
    preferredModelIdentifier: z.string().trim().min(2).max(160).optional(),
    systemInstructionPromptLiteral: z.string().trim().min(1).max(4000).optional(),
    responseMimeTypeLiteral: z.enum(['text/plain', 'application/json']).optional(),
    timeoutInMillisecondsQuantity: z
      .number()
      .int()
      .min(1_000)
      .max(60_000)
      .default(DEFAULT_OPENAI_COMPATIBLE_TIMEOUT_IN_MILLISECONDS_QUANTITY),
    maxOutputTokensQuantity: z
      .number()
      .int()
      .min(1)
      .max(8_192)
      .default(DEFAULT_OPENAI_COMPATIBLE_MAX_TOKENS_QUANTITY),
    temperatureNumeric: z
      .number()
      .min(0)
      .max(2)
      .default(DEFAULT_OPENAI_COMPATIBLE_TEMPERATURE_NUMERIC),
    localeIdentifier: SupportedLocaleSchema.default(DEFAULT_LOCALE_IDENTIFIER),
    correlationIdentifier: CorrelationIdentifierSchema.optional(),
  })
  .readonly()
  .describe('Opciones de ejecución inmutables para el adaptador OpenAI-Compatible.');

export type IOpenAICompatibleDriverOptionsInput = z.input<
  typeof OpenAICompatibleDriverOptionsSchema
>;
export type IOpenAICompatibleDriverOptions = z.output<typeof OpenAICompatibleDriverOptionsSchema>;

export interface IOpenAICompatibleTokenUsageSnapshot {
  readonly promptTokensQuantity: number;
  readonly completionTokensQuantity: number;
  readonly totalTokensQuantity: number;
}

export interface IOpenAICompatibleRateLimitSnapshot {
  readonly limitRequestsQuantity?: number;
  readonly remainingRequestsQuantity?: number;
  readonly limitTokensQuantity?: number;
  readonly remainingTokensQuantity?: number;
  readonly resetRequestsLiteral?: string;
  readonly resetTokensLiteral?: string;
  readonly retryAfterSecondsNumeric?: number;
}

export type TOpenAICompatibleConfigurationErrorCode =
  | 'MISSING_GROQ_API_KEY'
  | 'INVALID_GROQ_API_KEY_FORMAT'
  | 'MISSING_OPENROUTER_API_KEY'
  | 'INVALID_OPENROUTER_API_KEY_FORMAT'
  | 'MISSING_HUGGING_FACE_ACCESS_TOKEN'
  | 'INVALID_HUGGING_FACE_TOKEN_FORMAT'
  | 'NON_HTTPS_ENDPOINT_PROHIBITED';

export interface IOpenAICompatibleResolvedConfiguration {
  readonly isConfiguredBoolean: true;
  readonly providerLiteral: TOpenAICompatibleProvider;
  readonly apiKeySecret: string;
  readonly modelIdentifierLiteral: string;
  readonly targetEndpointUrlLiteral: string;
  readonly maxTokensFieldLiteral: TOpenAICompatibleMaxTokensField;
  readonly timeoutInMillisecondsQuantity: number;
  readonly maxOutputTokensQuantity: number;
  readonly temperatureNumeric: number;
  readonly responseMimeTypeLiteral?: 'text/plain' | 'application/json';
  readonly siteRefererUrlLiteral?: string;
}

export interface IOpenAICompatibleUnconfiguredState {
  readonly isConfiguredBoolean: false;
  readonly providerLiteral: TOpenAICompatibleProvider;
  readonly errorCodeLiteral: TOpenAICompatibleConfigurationErrorCode;
  readonly modelIdentifierLiteral: string;
  readonly targetEndpointUrlLiteral: string;
}

export type TOpenAICompatibleConfigurationResolution =
  | IOpenAICompatibleResolvedConfiguration
  | IOpenAICompatibleUnconfiguredState;
