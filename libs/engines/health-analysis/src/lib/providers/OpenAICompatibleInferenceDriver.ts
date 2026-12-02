/**
 * @file libs/engines/health-analysis/src/lib/providers/OpenAICompatibleInferenceDriver.ts
 * @section AI Providers - Unified OpenAI-Compatible Inference Driver (Orchestrator)
 * @description Orquestador DRY para proveedores OpenAI Chat Completions (`GROQ`,
 * `OPENROUTER`, `HUGGING_FACE` Router). Valida opciones, resuelve configuración vía
 * `GatherEnvironmentMetadata`, ejecuta `fetch` con timeout controlado y delega
 * el triaje granular de tokens y cuotas en `TriageOpenAICompatibleResponse`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import type { IInferenceResponse } from '../schemas/Inference.schema';
import { BuildOpenAICompatibleRequestPayload } from './atoms/BuildOpenAICompatibleRequestPayload';
import {
  BuildOpenAICompatibleUnconfiguredResponse,
  NormalizeOpenAICompatibleNetworkError,
} from './atoms/NormalizeOpenAICompatibleNetworkError';
import { ResolveOpenAICompatibleConfiguration } from './atoms/ResolveOpenAICompatibleConfiguration';
import { TriageOpenAICompatibleResponse } from './atoms/TriageOpenAICompatibleResponse';
import {
  type IOpenAICompatibleDriverOptions,
  type IOpenAICompatibleDriverOptionsInput,
  type IOpenAICompatibleResolvedConfiguration,
  OpenAICompatibleDriverOptionsSchema,
  type TOpenAICompatibleProvider,
} from './schemas/OpenAICompatibleInferenceDriver.schema';

const DRIVER_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'OPENAI_COMPATIBLE_INFERENCE_DRIVER',
);
const INFERENCE_TRACE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EXECUTE_OPENAI_COMPATIBLE_INFERENCE',
);
const INVALID_OPTIONS_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'OPENAI_COMPATIBLE_OPTIONS_FALLBACK',
);

const resolveValidatedDriverOptions = (
  rawOptionsSnapshot: IOpenAICompatibleDriverOptionsInput,
): {
  readonly validatedOptions: IOpenAICompatibleDriverOptions;
  readonly correlationIdentifier: CorrelationIdentifier;
} => {
  const correlationIdentifier = ResolveCorrelationIdentifier(
    rawOptionsSnapshot.correlationIdentifier,
  );
  const optionsValidationResult = OpenAICompatibleDriverOptionsSchema.safeParse(rawOptionsSnapshot);

  if (optionsValidationResult.success) {
    return Object.freeze({ validatedOptions: optionsValidationResult.data, correlationIdentifier });
  }

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'WARNING',
    moduleIdentifierLiteral: DRIVER_MODULE_IDENTIFIER,
    operationCodeLiteral: INVALID_OPTIONS_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral:
      'Opciones inválidas en OpenAICompatibleInferenceDriver; aplicando valores por defecto.',
    semanticIntentTag: 'AI_DRIVER_OPTIONS_VALIDATION_WARNING',
    contextMetadataSnapshot: Object.freeze({
      validationIssuesCollection: optionsValidationResult.error.flatten(),
    }),
  });

  return Object.freeze({
    validatedOptions: OpenAICompatibleDriverOptionsSchema.parse({}),
    correlationIdentifier,
  });
};

const buildProviderRequestHeaders = (
  configurationSnapshot: IOpenAICompatibleResolvedConfiguration,
  correlationIdentifier: CorrelationIdentifier,
): Record<string, string> => ({
  Authorization: `Bearer ${configurationSnapshot.apiKeySecret}`,
  'Content-Type': 'application/json',
  Accept: 'application/json',
  'X-Floripa-Correlation-ID': correlationIdentifier,
  ...(configurationSnapshot.providerLiteral === 'OPENROUTER' && {
    'X-OpenRouter-Title': 'Floripa Dignidade',
    ...(configurationSnapshot.siteRefererUrlLiteral !== undefined && {
      'HTTP-Referer': configurationSnapshot.siteRefererUrlLiteral,
    }),
  }),
});

/**
 * Ejecuta una consulta de inferencia contra cualquier proveedor OpenAI Chat Completions.
 *
 * @param providerLiteral - Proveedor destino (`GROQ`, `OPENROUTER` o `HUGGING_FACE`).
 * @param unvalidatedIntelligencePayloadSnapshot - Prompt o snapshot de contexto a evaluar.
 * @param rawOptionsSnapshot - Opciones opcionales de modelo, formato JSON, tokens y timeout.
 * @returns {Promise<IInferenceResponse>} Respuesta validada contra `InferenceResponseSchema`.
 */
export const ExecuteOpenAICompatibleInference = async (
  providerLiteral: TOpenAICompatibleProvider,
  unvalidatedIntelligencePayloadSnapshot: unknown,
  rawOptionsSnapshot: IOpenAICompatibleDriverOptionsInput = {},
): Promise<IInferenceResponse> => {
  const { validatedOptions, correlationIdentifier } =
    resolveValidatedDriverOptions(rawOptionsSnapshot);

  return await TraceExecutionTime(
    DRIVER_MODULE_IDENTIFIER,
    INFERENCE_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<IInferenceResponse> => {
      const configurationResolution = ResolveOpenAICompatibleConfiguration(
        providerLiteral,
        validatedOptions,
      );

      if (!configurationResolution.isConfiguredBoolean) {
        return BuildOpenAICompatibleUnconfiguredResponse(
          configurationResolution,
          DRIVER_MODULE_IDENTIFIER,
          correlationIdentifier,
        );
      }

      const executionStartTimestampNumeric = globalThis.performance.now();
      const abortControllerInstance = new AbortController();
      const timeoutHandleReference = setTimeout(
        () => abortControllerInstance.abort(),
        configurationResolution.timeoutInMillisecondsQuantity,
      );

      try {
        const { serializedBodyLiteral, promptLengthQuantity } = BuildOpenAICompatibleRequestPayload(
          unvalidatedIntelligencePayloadSnapshot,
          configurationResolution,
          correlationIdentifier,
          validatedOptions.systemInstructionPromptLiteral,
        );

        const incomingNetworkResponse = await fetch(
          configurationResolution.targetEndpointUrlLiteral,
          {
            method: 'POST',
            headers: buildProviderRequestHeaders(configurationResolution, correlationIdentifier),
            body: serializedBodyLiteral,
            signal: abortControllerInstance.signal,
          },
        );

        const executionLatencyInMillisecondsQuantity = Math.max(
          0,
          Math.round(globalThis.performance.now() - executionStartTimestampNumeric),
        );

        return await TriageOpenAICompatibleResponse({
          providerLiteral,
          incomingNetworkResponse,
          executionLatencyInMillisecondsQuantity,
          promptLengthQuantity,
          modelIdentifierLiteral: configurationResolution.modelIdentifierLiteral,
          targetEndpointUrlLiteral: configurationResolution.targetEndpointUrlLiteral,
          correlationIdentifier,
          moduleIdentifierLiteral: DRIVER_MODULE_IDENTIFIER,
          ...(configurationResolution.responseMimeTypeLiteral !== undefined && {
            responseMimeTypeLiteral: configurationResolution.responseMimeTypeLiteral,
          }),
        });
      } catch (caughtExecutionError: unknown) {
        return NormalizeOpenAICompatibleNetworkError(
          caughtExecutionError,
          configurationResolution,
          DRIVER_MODULE_IDENTIFIER,
          correlationIdentifier,
          Math.max(0, Math.round(globalThis.performance.now() - executionStartTimestampNumeric)),
        );
      } finally {
        clearTimeout(timeoutHandleReference);
      }
    },
  );
};
