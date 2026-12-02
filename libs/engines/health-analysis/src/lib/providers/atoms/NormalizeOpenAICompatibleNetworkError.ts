/**
 * @file libs/engines/health-analysis/src/lib/providers/atoms/NormalizeOpenAICompatibleNetworkError.ts
 * @section AI Providers - OpenAI-Compatible Network & Configuration Normalizer (Atom)
 * @description Normaliza fallos de configuración, timeouts (`504`) y colapsos de red
 * (`500`) para el adaptador OpenAI-Compatible, emitiendo trazas SRE y sellando respuestas
 * degradadas conformes a `InferenceResponseSchema`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  GlobalBaseException,
  MapHttpErrorToException,
  ValidationException,
} from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  type OperationCode,
  OperationCodeSchema,
  ReportForensicException,
} from '@floripa-dignidade/telemetry';

import { type IInferenceResponse, InferenceResponseSchema } from '../../schemas/Inference.schema';
import type {
  IOpenAICompatibleResolvedConfiguration,
  IOpenAICompatibleUnconfiguredState,
} from '../schemas/OpenAICompatibleInferenceDriver.schema';

const CREDENTIALS_MISSING_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'OPENAI_COMPATIBLE_CREDENTIALS_MISSING',
);
const NETWORK_COLLAPSE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'OPENAI_COMPATIBLE_NETWORK_COLLAPSE',
);

/**
 * Emite señal de advertencia y retorna respuesta controlada cuando faltan credenciales.
 */
export const BuildOpenAICompatibleUnconfiguredResponse = (
  unconfiguredState: IOpenAICompatibleUnconfiguredState,
  moduleIdentifierLiteral: ModuleIdentifier,
  correlationIdentifier: CorrelationIdentifier,
): IInferenceResponse => {
  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'WARNING',
    moduleIdentifierLiteral,
    operationCodeLiteral: CREDENTIALS_MISSING_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral: `Inferencia cancelada en [${unconfiguredState.providerLiteral}] por credenciales ausentes o inválidas (${unconfiguredState.errorCodeLiteral}).`,
    semanticIntentTag: 'AI_INFERENCE_ABORTED',
    contextMetadataSnapshot: Object.freeze({
      providerIdentifierLiteral: unconfiguredState.providerLiteral,
      errorCodeLiteral: unconfiguredState.errorCodeLiteral,
      modelIdentifierLiteral: unconfiguredState.modelIdentifierLiteral,
    }),
  });

  return Object.freeze(
    InferenceResponseSchema.parse({
      analysisId: correlationIdentifier,
      confidenceScore: 0,
      observation: `Credenciales no configuradas para [${unconfiguredState.providerLiteral}]: ${unconfiguredState.errorCodeLiteral}.`,
      suggestedAction: 'NONE',
      detectedAnomalies: [unconfiguredState.errorCodeLiteral],
      metadata: Object.freeze({
        isFaultyBoolean: true,
        statusLiteral: 'UNCONFIGURED_CREDENTIALS',
        providerIdentifierLiteral: unconfiguredState.providerLiteral,
        modelIdentifierLiteral: unconfiguredState.modelIdentifierLiteral,
      }),
    }),
  );
};

/**
 * Normaliza excepciones de transporte o timeout de red y sella la respuesta degradada.
 */
export const NormalizeOpenAICompatibleNetworkError = (
  caughtExecutionError: unknown,
  configurationSnapshot: IOpenAICompatibleResolvedConfiguration,
  moduleIdentifierLiteral: ModuleIdentifier,
  correlationIdentifier: CorrelationIdentifier,
  executionLatencyInMillisecondsQuantity: number,
): IInferenceResponse => {
  const isTimeoutErrorBoolean =
    caughtExecutionError instanceof Error &&
    (caughtExecutionError.name === 'AbortError' || caughtExecutionError.name === 'TimeoutError');

  const normalizedException: GlobalBaseException =
    caughtExecutionError instanceof GlobalBaseException
      ? caughtExecutionError
      : MapHttpErrorToException(
          isTimeoutErrorBoolean ? 504 : 500,
          isTimeoutErrorBoolean
            ? `${configurationSnapshot.providerLiteral}_TIMEOUT`
            : `${configurationSnapshot.providerLiteral}_NETWORK_FAULT`,
          {
            originalErrorLiteral:
              caughtExecutionError instanceof Error
                ? caughtExecutionError.message
                : String(caughtExecutionError),
            targetEndpointUrlLiteral: configurationSnapshot.targetEndpointUrlLiteral,
            correlationIdentifier,
          },
        );

  ReportForensicException(normalizedException, correlationIdentifier);
  const isValidationFailureBoolean = normalizedException instanceof ValidationException;

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: isValidationFailureBoolean ? 'WARNING' : 'CRITICAL',
    moduleIdentifierLiteral,
    operationCodeLiteral: NETWORK_COLLAPSE_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral: `Fallo de transporte en [${configurationSnapshot.providerLiteral}]: ${normalizedException.message}.`,
    executionLatencyInMillisecondsQuantity,
    semanticIntentTag: 'AI_INFERENCE_NETWORK_COLLAPSE',
    contextMetadataSnapshot: Object.freeze({
      providerIdentifierLiteral: configurationSnapshot.providerLiteral,
      modelIdentifierLiteral: configurationSnapshot.modelIdentifierLiteral,
      httpStatusCodeNumeric: normalizedException.httpStatusCodeNumeric,
      isTimeoutErrorBoolean,
    }),
  });

  return Object.freeze(
    InferenceResponseSchema.parse({
      analysisId: correlationIdentifier,
      confidenceScore: 0,
      observation: normalizedException.message,
      suggestedAction: isValidationFailureBoolean ? 'NONE' : 'RESTART_MODULE',
      detectedAnomalies: [normalizedException.operationalErrorCodeLiteral],
      metadata: Object.freeze({
        isFaultyBoolean: true,
        providerIdentifierLiteral: configurationSnapshot.providerLiteral,
        modelIdentifierLiteral: configurationSnapshot.modelIdentifierLiteral,
        httpStatusCodeNumeric: normalizedException.httpStatusCodeNumeric,
        errorDescriptionLiteral: normalizedException.message,
      }),
    }),
  );
};
