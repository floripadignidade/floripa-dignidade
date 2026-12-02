/**
 * @file libs/engines/health-analysis/src/lib/logic/IntelligenceProviderFactory.ts
 * @section Cognitive Logic - Intelligence Provider Factory (Atom)
 * @description Desacopla los orquestadores respecto a los drivers físicos (`GROQ`,
 * `OPENROUTER`, `GOOGLE_GEMINI`, `HUGGING_FACE`) y propaga opciones tipadas y
 * `correlationIdentifier`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Modularidad y Resiliencia).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { TSupportedLocale } from '@floripa-dignidade/contracts';
import { GatherEnvironmentMetadata } from '@floripa-dignidade/environment-validator';
import { InternalSystemException, ValidationException } from '@floripa-dignidade/exceptions';
import {
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

import { ExecuteGoogleGeminiInference } from '../providers/GoogleGeminiInferenceDriver';
import { ExecuteHuggingFaceInference } from '../providers/HuggingFaceInferenceDriver';
import { ExecuteOpenAICompatibleInference } from '../providers/OpenAICompatibleInferenceDriver';
import {
  AIProviderSchema,
  type IInferenceResponse,
  type TAIProvider,
} from '../schemas/Inference.schema';
import {
  COGNITIVE_PHYSICAL_PROVIDER_PRIORITY,
  IsCognitiveProviderConfigured,
  isPhysicalCognitiveProviderAction,
  ResolveActiveCognitiveProvidersChain,
  ResolveDefaultCognitiveProvider,
  ResolveEffectivePhysicalProvider,
  ResolveSecondaryFailoverProvider,
  type TPhysicalCognitiveProvider,
} from './atomic/ResolveCognitiveProviderRouting';

export {
  COGNITIVE_PHYSICAL_PROVIDER_PRIORITY,
  IsCognitiveProviderConfigured,
  ResolveActiveCognitiveProvidersChain,
  ResolveDefaultCognitiveProvider,
  ResolveSecondaryFailoverProvider,
  type TPhysicalCognitiveProvider,
};

const FACTORY_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'INTELLIGENCE_PROVIDER_FACTORY',
);
const ELASTIC_MAPPING_OPERATION_CODE: OperationCode =
  OperationCodeSchema.parse('ELASTIC_PROVIDER_MAPPED');

export interface IInferenceExecutionOptions {
  readonly correlationIdentifier?: string;
  readonly localeIdentifier?: TSupportedLocale;
  readonly preferredModelIdentifier?: string;
  readonly systemInstructionPromptLiteral?: string;
  readonly responseMimeTypeLiteral?: 'text/plain' | 'application/json';
  readonly timeoutInMillisecondsQuantity?: number;
  readonly maxOutputTokensQuantity?: number;
  readonly temperatureNumeric?: number;
  readonly isFailoverEnabledBoolean?: boolean;
}

export type TInferenceDriverAction = (
  payloadSnapshot: unknown,
  optionsSnapshot?: IInferenceExecutionOptions,
) => Promise<IInferenceResponse>;

const OPTION_KEYS_TO_FORWARD = [
  'localeIdentifier',
  'systemInstructionPromptLiteral',
  'responseMimeTypeLiteral',
  'timeoutInMillisecondsQuantity',
  'maxOutputTokensQuantity',
  'temperatureNumeric',
] as const;

const assignCoreInvocationOptionsAction = (
  targetRecord: Record<string, unknown>,
  optionsSnapshot: IInferenceExecutionOptions,
  shouldIncludePreferredModelBoolean: boolean,
): void => {
  if (optionsSnapshot.correlationIdentifier !== undefined) {
    targetRecord['correlationIdentifier'] = ResolveCorrelationIdentifier(
      optionsSnapshot.correlationIdentifier,
    );
  }
  if (
    shouldIncludePreferredModelBoolean &&
    optionsSnapshot.preferredModelIdentifier !== undefined
  ) {
    targetRecord['preferredModelIdentifier'] = optionsSnapshot.preferredModelIdentifier;
  }
};

const buildDriverInvocationOptionsAction = (
  optionsSnapshot: IInferenceExecutionOptions | undefined,
  shouldIncludePreferredModelBoolean: boolean,
): Record<string, unknown> => {
  if (!optionsSnapshot) {
    return {};
  }

  const resolvedOptionsSnapshot: Record<string, unknown> = {};
  assignCoreInvocationOptionsAction(
    resolvedOptionsSnapshot,
    optionsSnapshot,
    shouldIncludePreferredModelBoolean,
  );

  for (const optionKeyLiteral of OPTION_KEYS_TO_FORWARD) {
    const candidateValue = optionsSnapshot[optionKeyLiteral];
    if (candidateValue !== undefined) {
      resolvedOptionsSnapshot[optionKeyLiteral] = candidateValue;
    }
  }

  return resolvedOptionsSnapshot;
};

const INTELLIGENCE_DRIVERS_REGISTRY: Readonly<Record<TAIProvider, TInferenceDriverAction>> =
  Object.freeze({
    GROQ: (payloadSnapshot, optionsSnapshot) =>
      ExecuteOpenAICompatibleInference(
        'GROQ',
        payloadSnapshot,
        buildDriverInvocationOptionsAction(optionsSnapshot, true),
      ),
    OPENROUTER: (payloadSnapshot, optionsSnapshot) =>
      ExecuteOpenAICompatibleInference(
        'OPENROUTER',
        payloadSnapshot,
        buildDriverInvocationOptionsAction(optionsSnapshot, true),
      ),
    GOOGLE_GEMINI: (payloadSnapshot, optionsSnapshot) =>
      ExecuteGoogleGeminiInference(
        payloadSnapshot,
        buildDriverInvocationOptionsAction(optionsSnapshot, true),
      ),
    HUGGING_FACE: (payloadSnapshot, optionsSnapshot) =>
      ExecuteHuggingFaceInference(
        payloadSnapshot,
        buildDriverInvocationOptionsAction(optionsSnapshot, true),
      ),
    OPENAI: (payloadSnapshot, optionsSnapshot) =>
      ExecuteOpenAICompatibleInference(
        'GROQ',
        payloadSnapshot,
        buildDriverInvocationOptionsAction(optionsSnapshot, false),
      ),
    ANTHROPIC: (payloadSnapshot, optionsSnapshot) =>
      ExecuteOpenAICompatibleInference(
        'OPENROUTER',
        payloadSnapshot,
        buildDriverInvocationOptionsAction(optionsSnapshot, false),
      ),
    LOCAL_SLM: (payloadSnapshot, optionsSnapshot) =>
      ExecuteHuggingFaceInference(
        payloadSnapshot,
        buildDriverInvocationOptionsAction(optionsSnapshot, false),
      ),
  });

/**
 * Determina y retorna el driver de inteligencia correspondiente al proveedor solicitado.
 */
export const DetermineIntelligenceDriver = (
  providerIdentifierCandidate: unknown,
  correlationIdentifierFallback?: string,
): TInferenceDriverAction => {
  const providerValidationResult = AIProviderSchema.safeParse(providerIdentifierCandidate);

  if (!providerValidationResult.success) {
    throw new ValidationException('PROVEEDOR_COGNITIVO_NO_RECONOCIDO', {
      attemptedProvider: String(providerIdentifierCandidate),
      validationIssuesCollection: providerValidationResult.error.flatten(),
      factoryModuleIdentifier: FACTORY_MODULE_IDENTIFIER,
    });
  }

  const validatedProviderLiteral = providerValidationResult.data;
  const resolvedDriverAction = INTELLIGENCE_DRIVERS_REGISTRY[validatedProviderLiteral];

  if (!resolvedDriverAction) {
    throw new InternalSystemException('DRIVER_COGNITIVO_NO_CONFIGURADO', {
      providerLiteral: validatedProviderLiteral,
      factoryModuleIdentifier: FACTORY_MODULE_IDENTIFIER,
    });
  }

  if (!isPhysicalCognitiveProviderAction(validatedProviderLiteral)) {
    const mappedTargetProviderLiteral = ResolveEffectivePhysicalProvider(
      validatedProviderLiteral,
      GatherEnvironmentMetadata(),
    );

    void EmitTelemetrySignal({
      occurrenceTimestampISO: new Date().toISOString(),
      severityLevelLiteral: 'INFO',
      moduleIdentifierLiteral: FACTORY_MODULE_IDENTIFIER,
      operationCodeLiteral: ELASTIC_MAPPING_OPERATION_CODE,
      correlationIdentifier: ResolveCorrelationIdentifier(correlationIdentifierFallback),
      messageContentLiteral: `Proveedor [${validatedProviderLiteral}] redirigido hacia adaptador [${mappedTargetProviderLiteral}].`,
      semanticIntentTag: 'AI_PROVIDER_ELASTIC_ALIAS',
      contextMetadataSnapshot: Object.freeze({
        requestedProviderLiteral: validatedProviderLiteral,
        mappedTargetProviderLiteral,
      }),
    });

    return INTELLIGENCE_DRIVERS_REGISTRY[mappedTargetProviderLiteral];
  }

  return resolvedDriverAction;
};

export const determineIntelligenceDriver = DetermineIntelligenceDriver;
