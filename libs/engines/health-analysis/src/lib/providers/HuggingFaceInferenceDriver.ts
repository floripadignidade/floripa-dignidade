/**
 * @file libs/engines/health-analysis/src/lib/providers/HuggingFaceInferenceDriver.ts
 * @section AI Providers - Hugging Face Router Multi-Model Inference Driver (Orchestrator)
 * @description Adaptador HTTP multi-modelo para Hugging Face Router (Chat Completions y
 * Task API). Propaga `X-Floripa-Correlation-ID`, soporta salida estructurada JSON y
 * mide latencia bajo `TraceExecutionTime`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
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
import { BuildHuggingFaceFallbackResponse } from './atoms/BuildHuggingFaceFallbackResponse';
import { BuildHuggingFaceInferenceRequestPayload } from './atoms/BuildHuggingFaceInferenceRequestPayload';
import { NormalizeHuggingFaceNetworkError } from './atoms/NormalizeHuggingFaceNetworkError';
import { ResolveHuggingFaceDriverConfiguration } from './atoms/ResolveHuggingFaceDriverConfiguration';
import { ResolveHuggingFaceDriverDictionary } from './atoms/ResolveHuggingFaceDriverDictionary';
import { TriageHuggingFaceResponse } from './atoms/TriageHuggingFaceResponse';
import {
  HuggingFaceDriverOptionsSchema,
  type IHuggingFaceDriverOptions,
  type IHuggingFaceDriverOptionsInput,
  type IHuggingFaceResolvedConfiguration,
  type IHuggingFaceUnconfiguredState,
  type THuggingFaceConfigurationErrorCode,
} from './schemas/HuggingFaceInferenceDriver.schema';

const DRIVER_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'HUGGING_FACE_ROUTER_INFERENCE_DRIVER',
);
const INFERENCE_TRACE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EXECUTE_HUGGING_FACE_INFERENCE_TRANSACTION',
);
const CREDENTIALS_MISSING_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'HUGGING_FACE_ROUTER_CREDENTIALS_MISSING',
);
const INVALID_OPTIONS_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'HUGGING_FACE_DRIVER_OPTIONS_FALLBACK',
);

const selectConfigurationObservationLiteral = (
  errorCodeLiteral: THuggingFaceConfigurationErrorCode,
  observationsDictionary: ReturnType<typeof ResolveHuggingFaceDriverDictionary>['observations'],
): string => {
  if (errorCodeLiteral === 'INVALID_HUGGING_FACE_TOKEN_FORMAT') {
    return observationsDictionary.invalidTokenFormatLiteral;
  }
  if (errorCodeLiteral === 'NON_HTTPS_ENDPOINT_PROHIBITED') {
    return observationsDictionary.invalidEndpointProtocolLiteral;
  }
  return observationsDictionary.missingCredentialsLiteral;
};

const resolveValidatedDriverOptions = (
  rawOptionsSnapshot: IHuggingFaceDriverOptionsInput,
): {
  readonly validatedOptions: IHuggingFaceDriverOptions;
  readonly correlationIdentifier: CorrelationIdentifier;
} => {
  const correlationIdentifier = ResolveCorrelationIdentifier(
    rawOptionsSnapshot.correlationIdentifier,
  );
  const optionsValidationResult = HuggingFaceDriverOptionsSchema.safeParse(rawOptionsSnapshot);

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
      'Opciones de invocación inválidas en Hugging Face Driver; aplicando valores por defecto.',
    semanticIntentTag: 'AI_DRIVER_OPTIONS_VALIDATION_WARNING',
    contextMetadataSnapshot: Object.freeze({
      validationIssuesCollection: optionsValidationResult.error.flatten(),
    }),
  });

  return Object.freeze({
    validatedOptions: HuggingFaceDriverOptionsSchema.parse({}),
    correlationIdentifier,
  });
};

const handleUnconfiguredDriverState = (
  unconfiguredState: IHuggingFaceUnconfiguredState,
  dictionarySnapshot: ReturnType<typeof ResolveHuggingFaceDriverDictionary>,
  correlationIdentifier: CorrelationIdentifier,
): IInferenceResponse => {
  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'WARNING',
    moduleIdentifierLiteral: DRIVER_MODULE_IDENTIFIER,
    operationCodeLiteral: CREDENTIALS_MISSING_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral: dictionarySnapshot.telemetry.credentialsRejectedLiteral,
    semanticIntentTag: 'AI_INFERENCE_ABORTED',
    contextMetadataSnapshot: Object.freeze({
      errorCodeLiteral: unconfiguredState.errorCodeLiteral,
      targetEndpointUrlLiteral: unconfiguredState.targetEndpointUrlLiteral,
      modelIdentifierLiteral: unconfiguredState.modelIdentifierLiteral,
    }),
  });

  return BuildHuggingFaceFallbackResponse({
    correlationIdentifier,
    observationLiteral: selectConfigurationObservationLiteral(
      unconfiguredState.errorCodeLiteral,
      dictionarySnapshot.observations,
    ),
    suggestedActionLiteral: 'NONE',
    detectedAnomaliesCollection: [unconfiguredState.errorCodeLiteral],
    metadataSnapshot: {
      statusLiteral: 'UNCONFIGURED_CREDENTIALS',
      providerIdentifierLiteral: 'HUGGING_FACE',
      errorCodeLiteral: unconfiguredState.errorCodeLiteral,
      modelIdentifierLiteral: unconfiguredState.modelIdentifierLiteral,
    },
  });
};

const executeHttpInferenceRequest = async (
  unvalidatedIntelligencePayloadSnapshot: unknown,
  configurationResolution: IHuggingFaceResolvedConfiguration,
  validatedOptions: IHuggingFaceDriverOptions,
  correlationIdentifier: CorrelationIdentifier,
  dictionarySnapshot: ReturnType<typeof ResolveHuggingFaceDriverDictionary>,
): Promise<IInferenceResponse> => {
  const executionStartTimestampNumeric = globalThis.performance.now();
  const abortControllerInstance = new AbortController();
  const timeoutHandleReference = setTimeout(
    () => abortControllerInstance.abort(),
    configurationResolution.timeoutInMillisecondsQuantity,
  );

  try {
    const serializedPayloadLiteral = BuildHuggingFaceInferenceRequestPayload(
      unvalidatedIntelligencePayloadSnapshot,
      configurationResolution,
      correlationIdentifier,
      validatedOptions.systemInstructionPromptLiteral,
    );

    const incomingNetworkResponse = await fetch(configurationResolution.targetEndpointUrlLiteral, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${configurationResolution.apiTokenSecret}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-Floripa-Correlation-ID': correlationIdentifier,
      },
      body: serializedPayloadLiteral,
      signal: abortControllerInstance.signal,
    });

    return await TriageHuggingFaceResponse(
      incomingNetworkResponse,
      Math.max(0, Math.round(globalThis.performance.now() - executionStartTimestampNumeric)),
      configurationResolution.targetEndpointUrlLiteral,
      correlationIdentifier,
      {
        localeIdentifier: validatedOptions.localeIdentifier,
        modelIdentifierLiteral: configurationResolution.modelIdentifierLiteral,
        inferenceProtocolLiteral: configurationResolution.inferenceProtocolLiteral,
        ...(configurationResolution.responseMimeTypeLiteral !== undefined && {
          responseMimeTypeLiteral: configurationResolution.responseMimeTypeLiteral,
        }),
      },
    );
  } catch (caughtExecutionError: unknown) {
    return NormalizeHuggingFaceNetworkError({
      caughtExecutionError,
      moduleIdentifierLiteral: DRIVER_MODULE_IDENTIFIER,
      correlationIdentifier,
      executionLatencyInMillisecondsQuantity: Math.max(
        0,
        Math.round(globalThis.performance.now() - executionStartTimestampNumeric),
      ),
      targetEndpointUrlLiteral: configurationResolution.targetEndpointUrlLiteral,
      modelIdentifierLiteral: configurationResolution.modelIdentifierLiteral,
      dictionarySnapshot,
    });
  } finally {
    clearTimeout(timeoutHandleReference);
  }
};

/**
 * Ejecuta una consulta física de inferencia cognitiva contra Hugging Face Router.
 *
 * @param unvalidatedIntelligencePayloadSnapshot - Prompt o snapshot de contexto a analizar.
 * @param rawOptionsSnapshot - Opciones opcionales de modelo, protocolo, formato, idioma y timeout.
 * @returns {Promise<IInferenceResponse>} Respuesta estructurada y sellada contra `InferenceResponseSchema`.
 */
export const ExecuteHuggingFaceInference = async (
  unvalidatedIntelligencePayloadSnapshot: unknown,
  rawOptionsSnapshot: IHuggingFaceDriverOptionsInput = {},
): Promise<IInferenceResponse> => {
  const { validatedOptions, correlationIdentifier } =
    resolveValidatedDriverOptions(rawOptionsSnapshot);
  const dictionarySnapshot = ResolveHuggingFaceDriverDictionary(validatedOptions.localeIdentifier);

  return await TraceExecutionTime(
    DRIVER_MODULE_IDENTIFIER,
    INFERENCE_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<IInferenceResponse> => {
      const configurationResolution = ResolveHuggingFaceDriverConfiguration(validatedOptions);

      if (!configurationResolution.isConfiguredBoolean) {
        return handleUnconfiguredDriverState(
          configurationResolution,
          dictionarySnapshot,
          correlationIdentifier,
        );
      }

      return await executeHttpInferenceRequest(
        unvalidatedIntelligencePayloadSnapshot,
        configurationResolution,
        validatedOptions,
        correlationIdentifier,
        dictionarySnapshot,
      );
    },
  );
};
