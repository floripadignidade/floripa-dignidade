/**
 * @file libs/engines/health-analysis/src/lib/providers/atoms/OpenAICompatibleProviderDescriptors.ts
 * @section AI Providers - OpenAI-Compatible Provider Descriptors (Atom)
 * @description Registro inmutable de endpoints oficiales, modelos por defecto, campo
 * oficial de cuota de tokens y validadores SSOT de clave para Groq, OpenRouter y Hugging Face.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0015).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { z } from 'zod';

import {
  GroqApiKeySecretSchema,
  HuggingFaceApiTokenSecretSchema,
  OpenRouterApiKeySecretSchema,
} from '@floripa-dignidade/environment-validator';

import type {
  TOpenAICompatibleConfigurationErrorCode,
  TOpenAICompatibleMaxTokensField,
  TOpenAICompatibleProvider,
} from '../schemas/OpenAICompatibleInferenceDriver.schema';

export interface IOpenAICompatibleProviderDescriptor {
  readonly envApiKeyVariableLiteral: string;
  readonly envModelVariableLiteral: string;
  readonly defaultEndpointUrlLiteral: string;
  readonly defaultModelIdentifierLiteral: string;
  readonly maxTokensFieldLiteral: TOpenAICompatibleMaxTokensField;
  readonly keySchema: z.ZodType<string, z.ZodTypeDef, unknown>;
  readonly missingKeyErrorCodeLiteral: TOpenAICompatibleConfigurationErrorCode;
  readonly invalidKeyErrorCodeLiteral: TOpenAICompatibleConfigurationErrorCode;
}

export const OPENAI_COMPATIBLE_PROVIDER_DESCRIPTORS: Readonly<
  Record<TOpenAICompatibleProvider, IOpenAICompatibleProviderDescriptor>
> = Object.freeze({
  GROQ: {
    envApiKeyVariableLiteral: 'GROQ_API_KEY',
    envModelVariableLiteral: 'GROQ_MODEL_ID',
    defaultEndpointUrlLiteral: 'https://api.groq.com/openai/v1/chat/completions',
    defaultModelIdentifierLiteral: 'openai/gpt-oss-120b',
    maxTokensFieldLiteral: 'max_completion_tokens',
    keySchema: GroqApiKeySecretSchema,
    missingKeyErrorCodeLiteral: 'MISSING_GROQ_API_KEY',
    invalidKeyErrorCodeLiteral: 'INVALID_GROQ_API_KEY_FORMAT',
  },
  OPENROUTER: {
    envApiKeyVariableLiteral: 'OPENROUTER_API_KEY',
    envModelVariableLiteral: 'OPENROUTER_MODEL_ID',
    defaultEndpointUrlLiteral: 'https://openrouter.ai/api/v1/chat/completions',
    defaultModelIdentifierLiteral: 'openrouter/free',
    maxTokensFieldLiteral: 'max_tokens',
    keySchema: OpenRouterApiKeySecretSchema,
    missingKeyErrorCodeLiteral: 'MISSING_OPENROUTER_API_KEY',
    invalidKeyErrorCodeLiteral: 'INVALID_OPENROUTER_API_KEY_FORMAT',
  },
  HUGGING_FACE: {
    envApiKeyVariableLiteral: 'HUGGING_FACE_API_TOKEN',
    envModelVariableLiteral: 'HUGGING_FACE_MODEL_ID',
    defaultEndpointUrlLiteral: 'https://router.huggingface.co/v1/chat/completions',
    defaultModelIdentifierLiteral: 'Qwen/Qwen2.5-7B-Instruct',
    maxTokensFieldLiteral: 'max_tokens',
    keySchema: HuggingFaceApiTokenSecretSchema,
    missingKeyErrorCodeLiteral: 'MISSING_HUGGING_FACE_ACCESS_TOKEN',
    invalidKeyErrorCodeLiteral: 'INVALID_HUGGING_FACE_TOKEN_FORMAT',
  },
});
