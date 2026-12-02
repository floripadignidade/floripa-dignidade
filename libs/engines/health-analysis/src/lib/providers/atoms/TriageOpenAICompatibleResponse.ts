/**
 * @file libs/engines/health-analysis/src/lib/providers/atoms/TriageOpenAICompatibleResponse.ts
 * @section AI Providers - OpenAI-Compatible Response Triage Engine (Atom)
 * @description Coordina el triaje de respuestas HTTP OpenAI Chat Completions,
 * extrayendo uso de tokens y cuotas de tasa, delegando errores en
 * `ClassifyOpenAICompatibleHttpError` y sellando la respuesta en `InferenceResponseSchema`.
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
  type OperationCode,
  OperationCodeSchema,
} from '@floripa-dignidade/telemetry';

import { type IInferenceResponse, InferenceResponseSchema } from '../../schemas/Inference.schema';
import type {
  IOpenAICompatibleRateLimitSnapshot,
  IOpenAICompatibleTokenUsageSnapshot,
  TOpenAICompatibleProvider,
} from '../schemas/OpenAICompatibleInferenceDriver.schema';
import {
  OPENAI_COMPATIBLE_DEGRADED_LATENCY_THRESHOLD_MILLISECONDS_QUANTITY,
  OpenAICompatibleCompletionResponseSchema,
} from '../schemas/TriageOpenAICompatibleResponse.schema';
import {
  BuildMalformedOpenAICompatibleJsonResponse,
  ClassifyOpenAICompatibleHttpError,
} from './ClassifyOpenAICompatibleHttpError';
import {
  ExtractOpenAICompatibleRateLimits,
  ExtractOpenAICompatibleTokenUsage,
  ParseOptionalStructuredJsonOutput,
} from './ExtractOpenAICompatibleRateLimits';

const SUCCESS_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'OPENAI_COMPATIBLE_INFERENCE_SUCCESS',
);

export interface ITriageOpenAICompatibleResponseParameters {
  readonly providerLiteral: TOpenAICompatibleProvider;
  readonly incomingNetworkResponse: Response;
  readonly executionLatencyInMillisecondsQuantity: number;
  readonly promptLengthQuantity: number;
  readonly modelIdentifierLiteral: string;
  readonly targetEndpointUrlLiteral: string;
  readonly correlationIdentifier: CorrelationIdentifier;
  readonly moduleIdentifierLiteral: ModuleIdentifier;
  readonly responseMimeTypeLiteral?: 'text/plain' | 'application/json';
}

interface INominalExtractionDetails {
  readonly extractedTextLiteral: string;
  readonly hasExtractedTextBoolean: boolean;
  readonly resolvedModelLiteral: string;
  readonly finishReasonLiteral: string | undefined;
  readonly tokenUsageSnapshot: IOpenAICompatibleTokenUsageSnapshot | undefined;
  readonly structuredJsonOutputSnapshot: unknown;
}

const readCompletionJsonSafelyAction = async (
  incomingNetworkResponse: Response,
): Promise<{ readonly isJsonReadableBoolean: boolean; readonly rawJsonSnapshot: unknown }> => {
  try {
    const rawJsonSnapshot: unknown = await incomingNetworkResponse.json();
    return { isJsonReadableBoolean: true, rawJsonSnapshot };
  } catch {
    return { isJsonReadableBoolean: false, rawJsonSnapshot: undefined };
  }
};

const extractCompletionDetailsAction = (
  parsedPayload: ReturnType<typeof OpenAICompatibleCompletionResponseSchema.parse>,
  parametersSnapshot: ITriageOpenAICompatibleResponseParameters,
): INominalExtractionDetails => {
  const firstChoiceSnapshot = parsedPayload.choices[0];
  const rawTextCandidate = firstChoiceSnapshot?.message?.content ?? firstChoiceSnapshot?.text ?? '';
  const extractedTextLiteral = rawTextCandidate.trim();
  const finishReasonLiteral =
    typeof firstChoiceSnapshot?.finish_reason === 'string'
      ? firstChoiceSnapshot.finish_reason
      : undefined;

  return {
    extractedTextLiteral,
    hasExtractedTextBoolean: extractedTextLiteral.length > 0,
    resolvedModelLiteral: parsedPayload.model ?? parametersSnapshot.modelIdentifierLiteral,
    finishReasonLiteral,
    tokenUsageSnapshot: ExtractOpenAICompatibleTokenUsage(parsedPayload.usage),
    structuredJsonOutputSnapshot: ParseOptionalStructuredJsonOutput(
      extractedTextLiteral,
      parametersSnapshot.responseMimeTypeLiteral,
    ),
  };
};

const emitNominalTelemetryAction = (
  parametersSnapshot: ITriageOpenAICompatibleResponseParameters,
  detailsSnapshot: INominalExtractionDetails,
  isLatencyDegradedBoolean: boolean,
  rateLimitSnapshot: IOpenAICompatibleRateLimitSnapshot | undefined,
): void => {
  const { tokenUsageSnapshot } = detailsSnapshot;

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: isLatencyDegradedBoolean ? 'WARNING' : 'INFO',
    moduleIdentifierLiteral: parametersSnapshot.moduleIdentifierLiteral,
    operationCodeLiteral: SUCCESS_OPERATION_CODE,
    correlationIdentifier: parametersSnapshot.correlationIdentifier,
    messageContentLiteral: `Inferencia cognitiva completada exitosamente mediante [${parametersSnapshot.providerLiteral}].`,
    executionLatencyInMillisecondsQuantity:
      parametersSnapshot.executionLatencyInMillisecondsQuantity,
    semanticIntentTag: 'AI_INFERENCE_SUCCESS',
    contextMetadataSnapshot: Object.freeze({
      providerIdentifierLiteral: parametersSnapshot.providerLiteral,
      modelIdentifierLiteral: detailsSnapshot.resolvedModelLiteral,
      promptLengthQuantity: parametersSnapshot.promptLengthQuantity,
      hasExtractedTextBoolean: detailsSnapshot.hasExtractedTextBoolean,
      isLatencyDegradedBoolean,
      ...(tokenUsageSnapshot !== undefined && {
        promptTokensQuantity: tokenUsageSnapshot.promptTokensQuantity,
        completionTokensQuantity: tokenUsageSnapshot.completionTokensQuantity,
        totalTokensQuantity: tokenUsageSnapshot.totalTokensQuantity,
      }),
      ...(rateLimitSnapshot !== undefined && { rateLimitSnapshot }),
    }),
  });
};

const buildNominalInferenceResponseAction = (
  parametersSnapshot: ITriageOpenAICompatibleResponseParameters,
  detailsSnapshot: INominalExtractionDetails,
  isLatencyDegradedBoolean: boolean,
  rateLimitSnapshot: IOpenAICompatibleRateLimitSnapshot | undefined,
): IInferenceResponse =>
  Object.freeze(
    InferenceResponseSchema.parse({
      analysisId: parametersSnapshot.correlationIdentifier,
      confidenceScore: detailsSnapshot.hasExtractedTextBoolean ? 0.95 : 0.75,
      observation: detailsSnapshot.hasExtractedTextBoolean
        ? detailsSnapshot.extractedTextLiteral
        : `Inferencia procesada nominalmente por [${parametersSnapshot.providerLiteral}].`,
      suggestedAction: 'NONE',
      detectedAnomalies: [],
      metadata: Object.freeze({
        providerIdentifierLiteral: parametersSnapshot.providerLiteral,
        modelIdentifierLiteral: detailsSnapshot.resolvedModelLiteral,
        executionLatencyInMillisecondsQuantity:
          parametersSnapshot.executionLatencyInMillisecondsQuantity,
        isLatencyDegradedBoolean,
        ...(detailsSnapshot.finishReasonLiteral !== undefined && {
          finishReasonLiteral: detailsSnapshot.finishReasonLiteral,
        }),
        ...(detailsSnapshot.tokenUsageSnapshot !== undefined && {
          tokenUsageSnapshot: detailsSnapshot.tokenUsageSnapshot,
        }),
        ...(rateLimitSnapshot !== undefined && { rateLimitSnapshot }),
        ...(detailsSnapshot.structuredJsonOutputSnapshot !== undefined && {
          structuredJsonOutput: detailsSnapshot.structuredJsonOutputSnapshot,
        }),
      }),
    }),
  );

/**
 * Audita una respuesta HTTP de Chat Completions extrayendo métricas granulares de tokens y cuotas.
 */
export const TriageOpenAICompatibleResponse = async (
  parametersSnapshot: ITriageOpenAICompatibleResponseParameters,
): Promise<IInferenceResponse> => {
  const rateLimitSnapshot = ExtractOpenAICompatibleRateLimits(
    parametersSnapshot.incomingNetworkResponse.headers,
  );

  if (!parametersSnapshot.incomingNetworkResponse.ok) {
    return await ClassifyOpenAICompatibleHttpError({
      providerLiteral: parametersSnapshot.providerLiteral,
      incomingNetworkResponse: parametersSnapshot.incomingNetworkResponse,
      executionLatencyInMillisecondsQuantity:
        parametersSnapshot.executionLatencyInMillisecondsQuantity,
      modelIdentifierLiteral: parametersSnapshot.modelIdentifierLiteral,
      targetEndpointUrlLiteral: parametersSnapshot.targetEndpointUrlLiteral,
      correlationIdentifier: parametersSnapshot.correlationIdentifier,
      moduleIdentifierLiteral: parametersSnapshot.moduleIdentifierLiteral,
      ...(rateLimitSnapshot !== undefined && { rateLimitSnapshot }),
    });
  }

  const { isJsonReadableBoolean, rawJsonSnapshot } = await readCompletionJsonSafelyAction(
    parametersSnapshot.incomingNetworkResponse,
  );
  if (!isJsonReadableBoolean) {
    return BuildMalformedOpenAICompatibleJsonResponse({
      ...parametersSnapshot,
      ...(rateLimitSnapshot !== undefined && { rateLimitSnapshot }),
    });
  }

  const parsedCompletionResult =
    OpenAICompatibleCompletionResponseSchema.safeParse(rawJsonSnapshot);
  if (!parsedCompletionResult.success) {
    return BuildMalformedOpenAICompatibleJsonResponse({
      ...parametersSnapshot,
      ...(rateLimitSnapshot !== undefined && { rateLimitSnapshot }),
    });
  }

  const detailsSnapshot = extractCompletionDetailsAction(
    parsedCompletionResult.data,
    parametersSnapshot,
  );
  const isLatencyDegradedBoolean =
    parametersSnapshot.executionLatencyInMillisecondsQuantity >
    OPENAI_COMPATIBLE_DEGRADED_LATENCY_THRESHOLD_MILLISECONDS_QUANTITY;

  emitNominalTelemetryAction(
    parametersSnapshot,
    detailsSnapshot,
    isLatencyDegradedBoolean,
    rateLimitSnapshot,
  );

  return buildNominalInferenceResponseAction(
    parametersSnapshot,
    detailsSnapshot,
    isLatencyDegradedBoolean,
    rateLimitSnapshot,
  );
};
