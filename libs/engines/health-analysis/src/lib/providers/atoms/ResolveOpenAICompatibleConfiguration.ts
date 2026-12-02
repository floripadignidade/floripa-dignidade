/**
 * @file libs/engines/health-analysis/src/lib/providers/atoms/ResolveOpenAICompatibleConfiguration.ts
 * @section AI Providers - OpenAI-Compatible Configuration Resolver (Atom)
 * @description Resuelve y certifica credenciales, modelo destino y transporte HTTPS
 * para proveedores OpenAI Chat Completions desde `GatherEnvironmentMetadata`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0015).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  CognitiveModelIdentifierSchema,
  GatherEnvironmentMetadata,
} from '@floripa-dignidade/environment-validator';

import type {
  IOpenAICompatibleDriverOptions,
  TOpenAICompatibleConfigurationResolution,
  TOpenAICompatibleProvider,
} from '../schemas/OpenAICompatibleInferenceDriver.schema';
import {
  type IOpenAICompatibleProviderDescriptor,
  OPENAI_COMPATIBLE_PROVIDER_DESCRIPTORS,
} from './OpenAICompatibleProviderDescriptors';

const resolveConfiguredModelIdentifierAction = (
  preferredModelCandidate: string | undefined,
  environmentModelCandidate: string | undefined,
  defaultModelLiteral: string,
): string => {
  const rawModelCandidate =
    preferredModelCandidate ??
    (environmentModelCandidate && environmentModelCandidate.trim() !== ''
      ? environmentModelCandidate
      : defaultModelLiteral);

  const parsedModelResult = CognitiveModelIdentifierSchema.safeParse(rawModelCandidate);
  return parsedModelResult.success ? parsedModelResult.data : defaultModelLiteral;
};

const resolveTargetEndpointUrlAction = (
  providerLiteral: TOpenAICompatibleProvider,
  descriptorSnapshot: IOpenAICompatibleProviderDescriptor,
  environmentSnapshot: Readonly<Record<string, string | undefined>>,
): string => {
  if (providerLiteral !== 'HUGGING_FACE') {
    return descriptorSnapshot.defaultEndpointUrlLiteral;
  }

  const configuredHuggingFaceUrl = environmentSnapshot['HUGGING_FACE_MODEL_URL']?.trim();
  if (!configuredHuggingFaceUrl || configuredHuggingFaceUrl.includes('/hf-inference/models/')) {
    return descriptorSnapshot.defaultEndpointUrlLiteral;
  }

  return configuredHuggingFaceUrl;
};

const resolveOptionalSiteRefererAction = (
  providerLiteral: TOpenAICompatibleProvider,
  environmentSnapshot: Readonly<Record<string, string | undefined>>,
): string | undefined => {
  if (providerLiteral !== 'OPENROUTER') {
    return undefined;
  }

  const siteUrlCandidate = environmentSnapshot['NEXT_PUBLIC_SITE_URL']?.trim();
  return siteUrlCandidate && siteUrlCandidate.startsWith('http') ? siteUrlCandidate : undefined;
};

/**
 * Resuelve la configuración operativa validada para un proveedor OpenAI-Compatible.
 *
 * @param providerLiteral - Proveedor destino (`GROQ`, `OPENROUTER` o `HUGGING_FACE`).
 * @param validatedOptions - Opciones validadas de modelo, tokens máximos y temperatura.
 * @returns {TOpenAICompatibleConfigurationResolution} Configuración certificada o estado inválido.
 */
export const ResolveOpenAICompatibleConfiguration = (
  providerLiteral: TOpenAICompatibleProvider,
  validatedOptions: IOpenAICompatibleDriverOptions,
): TOpenAICompatibleConfigurationResolution => {
  const descriptorSnapshot = OPENAI_COMPATIBLE_PROVIDER_DESCRIPTORS[providerLiteral];
  const environmentSnapshot = GatherEnvironmentMetadata();
  const modelIdentifierLiteral = resolveConfiguredModelIdentifierAction(
    validatedOptions.preferredModelIdentifier,
    environmentSnapshot[descriptorSnapshot.envModelVariableLiteral],
    descriptorSnapshot.defaultModelIdentifierLiteral,
  );
  const targetEndpointUrlLiteral = resolveTargetEndpointUrlAction(
    providerLiteral,
    descriptorSnapshot,
    environmentSnapshot,
  );

  const rawApiKeyCandidate = environmentSnapshot[descriptorSnapshot.envApiKeyVariableLiteral];
  if (!rawApiKeyCandidate || rawApiKeyCandidate.trim() === '') {
    return Object.freeze({
      isConfiguredBoolean: false,
      providerLiteral,
      errorCodeLiteral: descriptorSnapshot.missingKeyErrorCodeLiteral,
      modelIdentifierLiteral,
      targetEndpointUrlLiteral,
    });
  }

  const keyValidationResult = descriptorSnapshot.keySchema.safeParse(rawApiKeyCandidate);
  if (!keyValidationResult.success) {
    return Object.freeze({
      isConfiguredBoolean: false,
      providerLiteral,
      errorCodeLiteral: descriptorSnapshot.invalidKeyErrorCodeLiteral,
      modelIdentifierLiteral,
      targetEndpointUrlLiteral,
    });
  }

  if (!targetEndpointUrlLiteral.startsWith('https://')) {
    return Object.freeze({
      isConfiguredBoolean: false,
      providerLiteral,
      errorCodeLiteral: 'NON_HTTPS_ENDPOINT_PROHIBITED',
      modelIdentifierLiteral,
      targetEndpointUrlLiteral,
    });
  }

  const siteRefererUrlLiteral = resolveOptionalSiteRefererAction(
    providerLiteral,
    environmentSnapshot,
  );

  return Object.freeze({
    isConfiguredBoolean: true,
    providerLiteral,
    apiKeySecret: keyValidationResult.data,
    modelIdentifierLiteral,
    targetEndpointUrlLiteral,
    maxTokensFieldLiteral: descriptorSnapshot.maxTokensFieldLiteral,
    timeoutInMillisecondsQuantity: validatedOptions.timeoutInMillisecondsQuantity,
    maxOutputTokensQuantity: validatedOptions.maxOutputTokensQuantity,
    temperatureNumeric: validatedOptions.temperatureNumeric,
    ...(validatedOptions.responseMimeTypeLiteral !== undefined && {
      responseMimeTypeLiteral: validatedOptions.responseMimeTypeLiteral,
    }),
    ...(siteRefererUrlLiteral !== undefined && { siteRefererUrlLiteral }),
  });
};
