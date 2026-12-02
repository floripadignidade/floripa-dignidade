/**
 * @file libs/tools/src/lib/infrastructure-auditor/probes/atoms/OpenAICompatibleProbeDescriptors.ts
 * @section Infrastructure Auditor - OpenAI-Compatible Probe Descriptors (Atom)
 * @description Catálogo inmutable de descriptores oficiales para sondeo en vivo de
 * Groq Cloud y OpenRouter reutilizando validadores SSOT de `@floripa-dignidade/environment-validator`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { z } from 'zod';

import {
  GroqApiKeySecretSchema,
  OpenRouterApiKeySecretSchema,
} from '@floripa-dignidade/environment-validator';

import type { TInfrastructureProviderIdentifier } from '../../schemas/CloudInfrastructureAuditReport.schema';

export type TOpenAICompatibleAuditProviderLiteral = 'GROQ' | 'OPENROUTER';

export interface IProbeProviderDescriptor {
  readonly providerIdentifier: TInfrastructureProviderIdentifier;
  readonly displayNameLiteral: string;
  readonly envApiKeyVariableLiteral: string;
  readonly envModelVariableLiteral: string;
  readonly endpointUrlLiteral: string;
  readonly defaultModelIdentifierLiteral: string;
  readonly maxTokensFieldLiteral: 'max_completion_tokens' | 'max_tokens';
  readonly timeoutInMillisecondsQuantity: number;
  readonly keySchema: z.ZodType<string, z.ZodTypeDef, unknown>;
  readonly missingKeyCodeLiteral: string;
  readonly invalidKeyCodeLiteral: string;
  readonly invalidKeyMessageLiteral: string;
}

export const OPENAI_COMPATIBLE_PROBE_DESCRIPTORS: Readonly<
  Record<TOpenAICompatibleAuditProviderLiteral, IProbeProviderDescriptor>
> = Object.freeze({
  GROQ: {
    providerIdentifier: 'GROQ_COGNITIVE_INFERENCE',
    displayNameLiteral: 'Groq Cloud',
    envApiKeyVariableLiteral: 'GROQ_API_KEY',
    envModelVariableLiteral: 'GROQ_MODEL_ID',
    endpointUrlLiteral: 'https://api.groq.com/openai/v1/chat/completions',
    defaultModelIdentifierLiteral: 'openai/gpt-oss-120b',
    maxTokensFieldLiteral: 'max_completion_tokens',
    timeoutInMillisecondsQuantity: 6_000,
    keySchema: GroqApiKeySecretSchema,
    missingKeyCodeLiteral: 'MISSING_GROQ_API_KEY',
    invalidKeyCodeLiteral: 'INVALID_GROQ_API_KEY_FORMAT',
    invalidKeyMessageLiteral:
      'La variable GROQ_API_KEY no cumple el formato institucional (prefijo gsk_ y mínimo 20 caracteres).',
  },
  OPENROUTER: {
    providerIdentifier: 'OPENROUTER_COGNITIVE_INFERENCE',
    displayNameLiteral: 'OpenRouter',
    envApiKeyVariableLiteral: 'OPENROUTER_API_KEY',
    envModelVariableLiteral: 'OPENROUTER_MODEL_ID',
    endpointUrlLiteral: 'https://openrouter.ai/api/v1/chat/completions',
    defaultModelIdentifierLiteral: 'openrouter/free',
    maxTokensFieldLiteral: 'max_tokens',
    timeoutInMillisecondsQuantity: 8_000,
    keySchema: OpenRouterApiKeySecretSchema,
    missingKeyCodeLiteral: 'MISSING_OPENROUTER_API_KEY',
    invalidKeyCodeLiteral: 'INVALID_OPENROUTER_API_KEY_FORMAT',
    invalidKeyMessageLiteral:
      'La variable OPENROUTER_API_KEY no cumple el formato institucional (prefijo sk-or- y mínimo 20 caracteres).',
  },
});
