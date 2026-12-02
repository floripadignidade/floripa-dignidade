/**
 * @file libs/tools/src/lib/infrastructure-auditor/probes/atoms/ResolveOpenAICompatibleProbeConfiguration.ts
 * @section Infrastructure Auditor - OpenAI-Compatible Probe Configuration Resolver (Atom)
 * @description Resuelve y valida credenciales, modelo y carga mínima (`1` token) para
 * las sondas de Groq Cloud y OpenRouter.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { CognitiveModelIdentifierSchema } from '@floripa-dignidade/environment-validator';

import type { TInfrastructureProviderIdentifier } from '../../schemas/CloudInfrastructureAuditReport.schema';
import {
  type IProbeProviderDescriptor,
  OPENAI_COMPATIBLE_PROBE_DESCRIPTORS,
  type TOpenAICompatibleAuditProviderLiteral,
} from './OpenAICompatibleProbeDescriptors';

export type { TOpenAICompatibleAuditProviderLiteral };

export interface IOpenAICompatibleProbeConfiguration {
  readonly isProbeReadyBoolean: boolean;
  readonly hasValidSecretFormatBoolean: boolean;
  readonly providerIdentifier: TInfrastructureProviderIdentifier;
  readonly displayNameLiteral: string;
  readonly apiKeySecret: string;
  readonly targetEndpointUrlLiteral: string;
  readonly modelIdentifierLiteral: string;
  readonly serializedProbeBodyLiteral: string;
  readonly requestHeadersSnapshot: Readonly<Record<string, string>>;
  readonly timeoutInMillisecondsQuantity: number;
  readonly failureCodeLiteral?: string;
  readonly failureDescriptionLiteral?: string;
}

const resolveModelIdentifierAction = (
  environmentSnapshot: Readonly<Record<string, string | undefined>>,
  descriptorSnapshot: IProbeProviderDescriptor,
): string => {
  const rawModelCandidate = environmentSnapshot[descriptorSnapshot.envModelVariableLiteral]?.trim();
  if (!rawModelCandidate) {
    return descriptorSnapshot.defaultModelIdentifierLiteral;
  }

  const parsedModelResult = CognitiveModelIdentifierSchema.safeParse(rawModelCandidate);
  return parsedModelResult.success
    ? parsedModelResult.data
    : descriptorSnapshot.defaultModelIdentifierLiteral;
};

const buildProbeHeadersAction = (
  providerLiteral: TOpenAICompatibleAuditProviderLiteral,
  apiKeySecret: string,
  environmentSnapshot: Readonly<Record<string, string | undefined>>,
): Readonly<Record<string, string>> => {
  const siteUrlCandidate = environmentSnapshot['NEXT_PUBLIC_SITE_URL']?.trim();
  const hasValidRefererBoolean =
    providerLiteral === 'OPENROUTER' &&
    typeof siteUrlCandidate === 'string' &&
    siteUrlCandidate.startsWith('http');

  return Object.freeze({
    Authorization: `Bearer ${apiKeySecret}`,
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...(providerLiteral === 'OPENROUTER' && {
      'X-OpenRouter-Title': 'Floripa Dignidade',
      ...(hasValidRefererBoolean && { 'HTTP-Referer': siteUrlCandidate }),
    }),
  });
};

/**
 * Resuelve y valida las coordenadas y secretos para sondear Groq Cloud u OpenRouter.
 */
export const ResolveOpenAICompatibleProbeConfiguration = (
  providerLiteral: TOpenAICompatibleAuditProviderLiteral,
  environmentSnapshot: Readonly<Record<string, string | undefined>>,
): IOpenAICompatibleProbeConfiguration => {
  const descriptorSnapshot = OPENAI_COMPATIBLE_PROBE_DESCRIPTORS[providerLiteral];
  const modelIdentifierLiteral = resolveModelIdentifierAction(
    environmentSnapshot,
    descriptorSnapshot,
  );
  const serializedProbeBodyLiteral = JSON.stringify({
    model: modelIdentifierLiteral,
    messages: [{ role: 'user', content: 'ping' }],
    [descriptorSnapshot.maxTokensFieldLiteral]: 1,
    temperature: 0.1,
  });

  const rawApiKeyCandidate =
    environmentSnapshot[descriptorSnapshot.envApiKeyVariableLiteral]?.trim() ?? '';

  if (rawApiKeyCandidate.length === 0) {
    return Object.freeze({
      isProbeReadyBoolean: false,
      hasValidSecretFormatBoolean: false,
      providerIdentifier: descriptorSnapshot.providerIdentifier,
      displayNameLiteral: descriptorSnapshot.displayNameLiteral,
      apiKeySecret: '',
      targetEndpointUrlLiteral: descriptorSnapshot.endpointUrlLiteral,
      modelIdentifierLiteral,
      serializedProbeBodyLiteral,
      requestHeadersSnapshot: Object.freeze({}),
      timeoutInMillisecondsQuantity: descriptorSnapshot.timeoutInMillisecondsQuantity,
      failureCodeLiteral: descriptorSnapshot.missingKeyCodeLiteral,
      failureDescriptionLiteral: `La variable de entorno ${descriptorSnapshot.envApiKeyVariableLiteral} no está configurada.`,
    });
  }

  const keyValidationResult = descriptorSnapshot.keySchema.safeParse(rawApiKeyCandidate);
  if (!keyValidationResult.success) {
    return Object.freeze({
      isProbeReadyBoolean: false,
      hasValidSecretFormatBoolean: false,
      providerIdentifier: descriptorSnapshot.providerIdentifier,
      displayNameLiteral: descriptorSnapshot.displayNameLiteral,
      apiKeySecret: '',
      targetEndpointUrlLiteral: descriptorSnapshot.endpointUrlLiteral,
      modelIdentifierLiteral,
      serializedProbeBodyLiteral,
      requestHeadersSnapshot: Object.freeze({}),
      timeoutInMillisecondsQuantity: descriptorSnapshot.timeoutInMillisecondsQuantity,
      failureCodeLiteral: descriptorSnapshot.invalidKeyCodeLiteral,
      failureDescriptionLiteral: descriptorSnapshot.invalidKeyMessageLiteral,
    });
  }

  return Object.freeze({
    isProbeReadyBoolean: true,
    hasValidSecretFormatBoolean: true,
    providerIdentifier: descriptorSnapshot.providerIdentifier,
    displayNameLiteral: descriptorSnapshot.displayNameLiteral,
    apiKeySecret: keyValidationResult.data,
    targetEndpointUrlLiteral: descriptorSnapshot.endpointUrlLiteral,
    modelIdentifierLiteral,
    serializedProbeBodyLiteral,
    requestHeadersSnapshot: buildProbeHeadersAction(
      providerLiteral,
      keyValidationResult.data,
      environmentSnapshot,
    ),
    timeoutInMillisecondsQuantity: descriptorSnapshot.timeoutInMillisecondsQuantity,
  });
};
