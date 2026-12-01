/**
 * @file libs/engines/health-analysis/src/lib/logic/IntelligenceProviderFactory.ts
 * @section Cognitive Logic - Intelligence Provider Factory (Atom)
 * @description Átomo encargado de la resolución y vinculación de drivers de inferencia
 * cognitiva. Desacopla a los orquestadores de la lógica física de cada proveedor de IA
 * (Google Gemini y Hugging Face Router), propagando opciones de inferencia y
 * `correlationIdentifier` con despacho determinista y failover secundario.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Modularidad y Portabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { TSupportedLocale } from '@floripa-dignidade/contracts';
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
import {
  AIProviderSchema,
  type IInferenceResponse,
  type TAIProvider,
} from '../schemas/Inference.schema';

const FACTORY_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'INTELLIGENCE_PROVIDER_FACTORY',
);

const ELASTIC_MAPPING_OPERATION_CODE: OperationCode =
  OperationCodeSchema.parse('ELASTIC_PROVIDER_MAPPED');

/**
 * Opciones unificadas de ejecución propagadas hacia los drivers cognitivos.
 */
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

/**
 * Firma técnica estandarizada para todos los drivers de inferencia cognitiva.
 */
export type TInferenceDriverAction = (
  payloadSnapshot: unknown,
  optionsSnapshot?: IInferenceExecutionOptions,
) => Promise<IInferenceResponse>;

const assignOptionalPropertyAction = <
  TTarget extends Record<string, unknown>,
  TKey extends keyof TTarget,
>(
  targetSnapshot: TTarget,
  keyLiteral: TKey,
  valueCandidate: TTarget[TKey] | undefined,
): void => {
  if (valueCandidate !== undefined) {
    targetSnapshot[keyLiteral] = valueCandidate;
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
  const resolvedCorrelationIdentifier = optionsSnapshot.correlationIdentifier
    ? ResolveCorrelationIdentifier(optionsSnapshot.correlationIdentifier)
    : undefined;

  assignOptionalPropertyAction(
    resolvedOptionsSnapshot,
    'correlationIdentifier',
    resolvedCorrelationIdentifier,
  );
  assignOptionalPropertyAction(
    resolvedOptionsSnapshot,
    'localeIdentifier',
    optionsSnapshot.localeIdentifier,
  );
  assignOptionalPropertyAction(
    resolvedOptionsSnapshot,
    'preferredModelIdentifier',
    shouldIncludePreferredModelBoolean ? optionsSnapshot.preferredModelIdentifier : undefined,
  );
  assignOptionalPropertyAction(
    resolvedOptionsSnapshot,
    'systemInstructionPromptLiteral',
    optionsSnapshot.systemInstructionPromptLiteral,
  );
  assignOptionalPropertyAction(
    resolvedOptionsSnapshot,
    'responseMimeTypeLiteral',
    optionsSnapshot.responseMimeTypeLiteral,
  );
  assignOptionalPropertyAction(
    resolvedOptionsSnapshot,
    'timeoutInMillisecondsQuantity',
    optionsSnapshot.timeoutInMillisecondsQuantity,
  );
  assignOptionalPropertyAction(
    resolvedOptionsSnapshot,
    'maxOutputTokensQuantity',
    optionsSnapshot.maxOutputTokensQuantity,
  );
  assignOptionalPropertyAction(
    resolvedOptionsSnapshot,
    'temperatureNumeric',
    optionsSnapshot.temperatureNumeric,
  );

  return resolvedOptionsSnapshot;
};

const invokeGeminiDriverAction: TInferenceDriverAction = (payloadSnapshot, optionsSnapshot) =>
  ExecuteGoogleGeminiInference(
    payloadSnapshot,
    buildDriverInvocationOptionsAction(optionsSnapshot, true),
  );

const invokeHuggingFaceDriverAction: TInferenceDriverAction = (payloadSnapshot, optionsSnapshot) =>
  ExecuteHuggingFaceInference(
    payloadSnapshot,
    buildDriverInvocationOptionsAction(optionsSnapshot, true),
  );

const invokeGeminiElasticAliasAction: TInferenceDriverAction = (payloadSnapshot, optionsSnapshot) =>
  ExecuteGoogleGeminiInference(
    payloadSnapshot,
    buildDriverInvocationOptionsAction(optionsSnapshot, false),
  );

const invokeHuggingFaceElasticAliasAction: TInferenceDriverAction = (
  payloadSnapshot,
  optionsSnapshot,
) =>
  ExecuteHuggingFaceInference(
    payloadSnapshot,
    buildDriverInvocationOptionsAction(optionsSnapshot, false),
  );

const INTELLIGENCE_DRIVERS_REGISTRY: Readonly<Record<TAIProvider, TInferenceDriverAction>> =
  Object.freeze({
    GOOGLE_GEMINI: invokeGeminiDriverAction,
    HUGGING_FACE: invokeHuggingFaceDriverAction,
    OPENAI: invokeGeminiElasticAliasAction,
    ANTHROPIC: invokeGeminiElasticAliasAction,
    LOCAL_SLM: invokeHuggingFaceElasticAliasAction,
  });

const ELASTIC_ALIAS_TARGET_MAPPING: Readonly<Partial<Record<TAIProvider, TAIProvider>>> =
  Object.freeze({
    OPENAI: 'GOOGLE_GEMINI',
    ANTHROPIC: 'GOOGLE_GEMINI',
    LOCAL_SLM: 'HUGGING_FACE',
  });

/**
 * Resuelve el proveedor físico secundario para conmutación automática ante fallo o ausencia de clave.
 *
 * @param primaryProviderLiteral - Proveedor primario evaluado inicialmente.
 * @returns {TAIProvider} Proveedor secundario complementario (`GOOGLE_GEMINI` o `HUGGING_FACE`).
 */
export const ResolveSecondaryFailoverProvider = (
  primaryProviderLiteral: TAIProvider,
): TAIProvider => {
  const effectivePhysicalProviderLiteral =
    ELASTIC_ALIAS_TARGET_MAPPING[primaryProviderLiteral] ?? primaryProviderLiteral;

  return effectivePhysicalProviderLiteral === 'GOOGLE_GEMINI' ? 'HUGGING_FACE' : 'GOOGLE_GEMINI';
};

/**
 * Determina y retorna el driver de inteligencia correspondiente al proveedor solicitado.
 * Implementa resolución Fail-Closed con validación de contrato Zod y propagación de correlación.
 *
 * @param providerIdentifierCandidate - Identificador del proveedor cognitivo solicitado.
 * @param correlationIdentifierFallback - Identificador UUID v4 opcional para trazabilidad SRE.
 * @returns {TInferenceDriverAction} Función pura de ejecución del driver de inferencia.
 * @throws {ValidationException} Si el proveedor solicitado no pertenece al catálogo autorizado.
 * @throws {InternalSystemException} Si no existe un driver asignado para el proveedor.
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

  const mappedTargetProviderLiteral = ELASTIC_ALIAS_TARGET_MAPPING[validatedProviderLiteral];
  if (mappedTargetProviderLiteral) {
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
  }

  return resolvedDriverAction;
};

/**
 * @name determineIntelligenceDriver
 * @description Alias institucional en camelCase para compatibilidad con código existente.
 */
export const determineIntelligenceDriver = DetermineIntelligenceDriver;
