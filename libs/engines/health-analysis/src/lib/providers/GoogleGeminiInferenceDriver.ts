/**
 * @file libs/engines/health-analysis/src/lib/providers/GoogleGeminiInferenceDriver.ts
 * @section AI Providers - Google Gemini Cognitive Inference Driver (Orchestrator)
 * @description Adaptador HTTP multi-modelo para Google Generative Language API (`v1beta`).
 * Propaga `X-Floripa-Correlation-ID`, valida opciones con alerta SRE ante fallback,
 * soporta salida estructurada `application/json` y mide latencia bajo `TraceExecutionTime`.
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

import { type IInferenceResponse, InferenceResponseSchema } from '../schemas/Inference.schema';
import { BuildGeminiInferenceRequestPayload } from './atoms/BuildGeminiInferenceRequestPayload';
import { NormalizeGeminiNetworkError } from './atoms/NormalizeGeminiNetworkError';
import { ResolveGeminiDriverConfiguration } from './atoms/ResolveGeminiDriverConfiguration';
import { ResolveGeminiDriverDictionary } from './atoms/ResolveGeminiDriverDictionary';
import { TriageGeminiDriverResponse } from './atoms/TriageGeminiDriverResponse';
import {
  GoogleGeminiDriverOptionsSchema,
  type IGoogleGeminiDriverOptions,
  type IGoogleGeminiDriverOptionsInput,
  type IGoogleGeminiUnconfiguredState,
} from './schemas/GoogleGeminiInferenceDriver.schema';

const DRIVER_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'GOOGLE_GEMINI_INFERENCE_DRIVER',
);
const INFERENCE_TRACE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EXECUTE_GEMINI_INFERENCE_TRANSACTION',
);
const INFERENCE_WARNING_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'GEMINI_INFERENCE_WARNING',
);
const INVALID_OPTIONS_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'GEMINI_DRIVER_OPTIONS_FALLBACK',
);

const resolveValidatedDriverOptions = (
  rawOptionsSnapshot: IGoogleGeminiDriverOptionsInput,
): {
  readonly validatedOptions: IGoogleGeminiDriverOptions;
  readonly correlationIdentifier: CorrelationIdentifier;
} => {
  const correlationIdentifier = ResolveCorrelationIdentifier(
    rawOptionsSnapshot.correlationIdentifier,
  );
  const optionsValidationResult = GoogleGeminiDriverOptionsSchema.safeParse(rawOptionsSnapshot);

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
      'Opciones de invocación inválidas en Google Gemini Driver; aplicando valores por defecto.',
    semanticIntentTag: 'AI_DRIVER_OPTIONS_VALIDATION_WARNING',
    contextMetadataSnapshot: Object.freeze({
      validationIssuesCollection: optionsValidationResult.error.flatten(),
    }),
  });

  return Object.freeze({
    validatedOptions: GoogleGeminiDriverOptionsSchema.parse({}),
    correlationIdentifier,
  });
};

const handleUnconfiguredDriverState = (
  unconfiguredState: IGoogleGeminiUnconfiguredState,
  dictionarySnapshot: ReturnType<typeof ResolveGeminiDriverDictionary>,
  correlationIdentifier: CorrelationIdentifier,
): IInferenceResponse => {
  const isInvalidFormatBoolean =
    unconfiguredState.errorCodeLiteral === 'INVALID_GOOGLE_GEMINI_API_KEY_FORMAT';

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'WARNING',
    moduleIdentifierLiteral: DRIVER_MODULE_IDENTIFIER,
    operationCodeLiteral: INFERENCE_WARNING_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral: dictionarySnapshot.telemetry.credentialsRejectedLiteral,
    semanticIntentTag: 'AI_INFERENCE_ABORTED',
    contextMetadataSnapshot: Object.freeze({
      errorCodeLiteral: unconfiguredState.errorCodeLiteral,
      modelIdentifierLiteral: unconfiguredState.modelIdentifierLiteral,
    }),
  });

  return Object.freeze(
    InferenceResponseSchema.parse({
      analysisId: correlationIdentifier,
      confidenceScore: 0,
      observation: isInvalidFormatBoolean
        ? dictionarySnapshot.observations.invalidKeyFormatLiteral
        : dictionarySnapshot.observations.missingCredentialsLiteral,
      suggestedAction: 'NONE',
      detectedAnomalies: [unconfiguredState.errorCodeLiteral],
      metadata: Object.freeze({
        statusLiteral: 'UNCONFIGURED_CREDENTIALS',
        providerIdentifierLiteral: 'GOOGLE_GEMINI',
        modelIdentifierLiteral: unconfiguredState.modelIdentifierLiteral,
      }),
    }),
  );
};

/**
 * Ejecuta una consulta física de inferencia cognitiva contra Google Gemini API v1beta.
 *
 * @param unvalidatedIntelligencePayloadSnapshot - Carga útil o prompt a procesar.
 * @param rawOptionsSnapshot - Opciones opcionales de modelo, formato, idioma y timeout.
 * @returns {Promise<IInferenceResponse>} Respuesta validada e inmutable bajo `InferenceResponseSchema`.
 */
export const ExecuteGoogleGeminiInference = async (
  unvalidatedIntelligencePayloadSnapshot: unknown,
  rawOptionsSnapshot: IGoogleGeminiDriverOptionsInput = {},
): Promise<IInferenceResponse> => {
  const { validatedOptions, correlationIdentifier } =
    resolveValidatedDriverOptions(rawOptionsSnapshot);
  const dictionarySnapshot = ResolveGeminiDriverDictionary(validatedOptions.localeIdentifier);
  const configurationResolution = ResolveGeminiDriverConfiguration(validatedOptions);

  if (!configurationResolution.isConfiguredBoolean) {
    return handleUnconfiguredDriverState(
      configurationResolution,
      dictionarySnapshot,
      correlationIdentifier,
    );
  }

  return await TraceExecutionTime(
    DRIVER_MODULE_IDENTIFIER,
    INFERENCE_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<IInferenceResponse> => {
      const executionStartTimestampNumeric = globalThis.performance.now();
      const abortControllerInstance = new AbortController();
      const timeoutHandleReference = setTimeout(
        () => abortControllerInstance.abort(),
        configurationResolution.timeoutInMillisecondsQuantity,
      );

      try {
        const { serializedBodyLiteral, promptLengthQuantity } = BuildGeminiInferenceRequestPayload(
          unvalidatedIntelligencePayloadSnapshot,
          configurationResolution,
          correlationIdentifier,
          validatedOptions.systemInstructionPromptLiteral,
        );

        const incomingNetworkResponse = await fetch(
          configurationResolution.targetEndpointUrlLiteral,
          {
            method: 'POST',
            headers: {
              'x-goog-api-key': configurationResolution.apiKeySecret,
              'Content-Type': 'application/json',
              Accept: 'application/json',
              'X-Floripa-Correlation-ID': correlationIdentifier,
            },
            body: serializedBodyLiteral,
            signal: abortControllerInstance.signal,
          },
        );

        const executionLatencyInMillisecondsQuantity = Math.max(
          0,
          Math.round(globalThis.performance.now() - executionStartTimestampNumeric),
        );

        return await TriageGeminiDriverResponse({
          incomingNetworkResponse,
          executionLatencyInMillisecondsQuantity,
          promptLengthQuantity,
          modelIdentifierLiteral: configurationResolution.modelIdentifierLiteral,
          targetEndpointUrlLiteral: configurationResolution.targetEndpointUrlLiteral,
          correlationIdentifier,
          moduleIdentifierLiteral: DRIVER_MODULE_IDENTIFIER,
          dictionarySnapshot,
          ...(configurationResolution.responseMimeTypeLiteral !== undefined && {
            responseMimeTypeLiteral: configurationResolution.responseMimeTypeLiteral,
          }),
        });
      } catch (caughtExecutionError: unknown) {
        return NormalizeGeminiNetworkError({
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
    },
  );
};
