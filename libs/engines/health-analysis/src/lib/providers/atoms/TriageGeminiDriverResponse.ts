/**
 * @file libs/engines/health-analysis/src/lib/providers/atoms/TriageGeminiDriverResponse.ts
 * @section AI Providers - Google Gemini Response Triage Engine (Atom)
 * @description Evalúa respuestas HTTP de Google Gemini API (`generateContent`),
 * extrayendo texto (y JSON estructurado opcional) sin casteos inseguros y delegando
 * errores HTTP en `ClassifyGeminiHttpErrorStatus` bajo trazabilidad SRE.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad y Rendimiento).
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

import type { IGeminiDriverI18n } from '../../i18n/schemas/GeminiDriver.i18n.schema';
import { type IInferenceResponse, InferenceResponseSchema } from '../../schemas/Inference.schema';
import { GeminiGenerateContentResponseSchema } from '../schemas/GoogleGeminiInferenceDriver.schema';
import { ClassifyGeminiHttpErrorStatus } from './ClassifyGeminiHttpErrorStatus';

const INFERENCE_SUCCESS_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'GEMINI_INFERENCE_SUCCESS',
);

export interface ITriageGeminiDriverResponseParameters {
  readonly incomingNetworkResponse: Response;
  readonly executionLatencyInMillisecondsQuantity: number;
  readonly promptLengthQuantity: number;
  readonly modelIdentifierLiteral: string;
  readonly targetEndpointUrlLiteral: string;
  readonly correlationIdentifier: CorrelationIdentifier;
  readonly moduleIdentifierLiteral: ModuleIdentifier;
  readonly dictionarySnapshot: IGeminiDriverI18n;
  readonly responseMimeTypeLiteral?: 'text/plain' | 'application/json';
}

interface IExtractedContentResult {
  readonly observationTextLiteral: string;
  readonly hasExtractedTextBoolean: boolean;
  readonly structuredJsonOutputSnapshot?: unknown;
  readonly usageMetadataSnapshot: Readonly<Record<string, unknown>> | undefined;
}

const parseOptionalStructuredJsonSnapshot = (
  extractedTextLiteral: string,
  hasExtractedTextBoolean: boolean,
  responseMimeTypeLiteral: 'text/plain' | 'application/json' | undefined,
): unknown => {
  if (!hasExtractedTextBoolean || responseMimeTypeLiteral !== 'application/json') {
    return undefined;
  }

  const sanitizedLiteral = extractedTextLiteral
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '');

  try {
    return JSON.parse(sanitizedLiteral);
  } catch {
    return undefined;
  }
};

const extractContentFromPayload = (
  rawJsonSnapshot: unknown,
  fallbackObservationLiteral: string,
  responseMimeTypeLiteral: 'text/plain' | 'application/json' | undefined,
): IExtractedContentResult => {
  const parsedResponseResult = GeminiGenerateContentResponseSchema.safeParse(rawJsonSnapshot);
  if (!parsedResponseResult.success) {
    return {
      observationTextLiteral: fallbackObservationLiteral,
      hasExtractedTextBoolean: false,
      usageMetadataSnapshot: undefined,
    };
  }

  const candidateTextLiteral =
    parsedResponseResult.data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '';
  const hasExtractedTextBoolean = candidateTextLiteral.length > 0;

  return {
    observationTextLiteral: hasExtractedTextBoolean
      ? candidateTextLiteral
      : fallbackObservationLiteral,
    hasExtractedTextBoolean,
    structuredJsonOutputSnapshot: parseOptionalStructuredJsonSnapshot(
      candidateTextLiteral,
      hasExtractedTextBoolean,
      responseMimeTypeLiteral,
    ),
    usageMetadataSnapshot: parsedResponseResult.data.usageMetadata,
  };
};

const buildSuccessResponse = (
  parametersSnapshot: ITriageGeminiDriverResponseParameters,
  extractedContent: IExtractedContentResult,
): IInferenceResponse => {
  const {
    executionLatencyInMillisecondsQuantity,
    promptLengthQuantity,
    modelIdentifierLiteral,
    correlationIdentifier,
    moduleIdentifierLiteral,
    dictionarySnapshot,
  } = parametersSnapshot;

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'INFO',
    moduleIdentifierLiteral,
    operationCodeLiteral: INFERENCE_SUCCESS_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral: dictionarySnapshot.telemetry.inferenceSuccessLiteral,
    executionLatencyInMillisecondsQuantity,
    semanticIntentTag: 'AI_INFERENCE_SUCCESS',
    contextMetadataSnapshot: Object.freeze({
      executionLatencyInMillisecondsQuantity,
      promptLengthQuantity,
      modelIdentifierLiteral,
      hasExtractedTextBoolean: extractedContent.hasExtractedTextBoolean,
    }),
  });

  return Object.freeze(
    InferenceResponseSchema.parse({
      analysisId: correlationIdentifier,
      confidenceScore: extractedContent.hasExtractedTextBoolean ? 0.95 : 0.75,
      observation: extractedContent.observationTextLiteral,
      suggestedAction: 'NONE',
      detectedAnomalies: [],
      metadata: Object.freeze({
        providerIdentifierLiteral: 'GOOGLE_GEMINI',
        modelIdentifierLiteral,
        executionLatencyInMillisecondsQuantity,
        ...(extractedContent.structuredJsonOutputSnapshot !== undefined && {
          structuredJsonOutput: extractedContent.structuredJsonOutputSnapshot,
        }),
        ...(extractedContent.usageMetadataSnapshot !== undefined && {
          usageMetadataSnapshot: extractedContent.usageMetadataSnapshot,
        }),
      }),
    }),
  );
};

/**
 * Procesa la respuesta HTTP de Google Gemini API y emite el resultado validado.
 *
 * @param parametersSnapshot - Respuesta HTTP, latencia, modelo, correlación y diccionario.
 * @returns {Promise<IInferenceResponse>} Snapshot validado contra `InferenceResponseSchema`.
 */
export const TriageGeminiDriverResponse = async (
  parametersSnapshot: ITriageGeminiDriverResponseParameters,
): Promise<IInferenceResponse> => {
  if (!parametersSnapshot.incomingNetworkResponse.ok) {
    return await ClassifyGeminiHttpErrorStatus(parametersSnapshot);
  }

  try {
    const rawJsonSnapshot: unknown = await parametersSnapshot.incomingNetworkResponse.json();
    const extractedContent = extractContentFromPayload(
      rawJsonSnapshot,
      parametersSnapshot.dictionarySnapshot.observations.nominalInferenceFallbackLiteral,
      parametersSnapshot.responseMimeTypeLiteral,
    );

    return buildSuccessResponse(parametersSnapshot, extractedContent);
  } catch {
    return Object.freeze(
      InferenceResponseSchema.parse({
        analysisId: parametersSnapshot.correlationIdentifier,
        confidenceScore: 0,
        observation: parametersSnapshot.dictionarySnapshot.observations.malformedResponseLiteral,
        suggestedAction: 'RESTART_MODULE',
        detectedAnomalies: ['MALFORMED_GEMINI_JSON_RESPONSE'],
        metadata: Object.freeze({
          isFaultyBoolean: true,
          providerIdentifierLiteral: 'GOOGLE_GEMINI',
          modelIdentifierLiteral: parametersSnapshot.modelIdentifierLiteral,
        }),
      }),
    );
  }
};
