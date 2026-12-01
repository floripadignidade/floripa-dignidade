/**
 * @file libs/engines/health-analysis/src/lib/providers/atoms/ExtractHuggingFaceInferenceContent.ts
 * @section AI Providers - Hugging Face Inference Content Extractor (Atom)
 * @description Átomo encargado de leer de forma segura el cuerpo JSON de una respuesta
 * exitosa de Hugging Face Router y extraer el texto generado (y JSON estructurado opcional)
 * en protocolos OpenAI Chat Completions y Task API.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  HuggingFaceTaskApiResponseSchema,
  OpenAiChatCompletionResponseSchema,
} from '../schemas/TriageHuggingFaceResponse.schema';

export { ExtractHuggingFaceErrorDiagnostic } from './ExtractHuggingFaceErrorDiagnostic';

export interface IExtractedHuggingFaceContent {
  readonly isJsonValidBoolean: boolean;
  readonly hasExtractedTextBoolean: boolean;
  readonly extractedObservationLiteral: string;
  readonly structuredJsonOutputSnapshot?: unknown;
  readonly resolvedModelIdentifierLiteral: string | undefined;
  readonly finishReasonLiteral: string | undefined;
  readonly tokenUsageSnapshot: Readonly<Record<string, unknown>> | undefined;
  readonly rawResponseSnapshot: unknown;
}

const normalizeNonEmptyTrimmedLiteral = (
  rawCandidateLiteral: string | null | undefined,
): string | undefined => {
  const trimmedCandidateLiteral = rawCandidateLiteral?.trim();
  return trimmedCandidateLiteral && trimmedCandidateLiteral.length > 0
    ? trimmedCandidateLiteral
    : undefined;
};

const parseOptionalStructuredJsonSnapshot = (
  extractedTextLiteral: string | undefined,
  shouldExtractStructuredJsonBoolean: boolean,
): unknown => {
  if (!shouldExtractStructuredJsonBoolean || !extractedTextLiteral) {
    return undefined;
  }

  const sanitizedLiteral = extractedTextLiteral
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '');

  try {
    return JSON.parse(sanitizedLiteral);
  } catch {
    return undefined;
  }
};

const readResponseJsonSafely = async (
  incomingNetworkResponse: Response,
): Promise<{ readonly isJsonValidBoolean: boolean; readonly rawPayloadSnapshot: unknown }> => {
  try {
    const rawPayloadSnapshot: unknown = await incomingNetworkResponse.json();
    return { isJsonValidBoolean: true, rawPayloadSnapshot };
  } catch {
    return { isJsonValidBoolean: false, rawPayloadSnapshot: undefined };
  }
};

const extractChatCompletionContent = (
  rawResponseSnapshot: unknown,
  fallbackObservationLiteral: string,
  shouldExtractStructuredJsonBoolean: boolean,
): IExtractedHuggingFaceContent | null => {
  const chatValidationResult = OpenAiChatCompletionResponseSchema.safeParse(rawResponseSnapshot);
  if (!chatValidationResult.success) {
    return null;
  }

  const firstChoiceSnapshot = chatValidationResult.data.choices[0];
  const extractedTextLiteral = normalizeNonEmptyTrimmedLiteral(
    firstChoiceSnapshot?.message?.content ?? firstChoiceSnapshot?.text,
  );

  return Object.freeze({
    isJsonValidBoolean: true,
    hasExtractedTextBoolean: extractedTextLiteral !== undefined,
    extractedObservationLiteral: extractedTextLiteral ?? fallbackObservationLiteral,
    structuredJsonOutputSnapshot: parseOptionalStructuredJsonSnapshot(
      extractedTextLiteral,
      shouldExtractStructuredJsonBoolean,
    ),
    resolvedModelIdentifierLiteral: chatValidationResult.data.model,
    finishReasonLiteral: firstChoiceSnapshot?.finish_reason ?? undefined,
    tokenUsageSnapshot: chatValidationResult.data.usage,
    rawResponseSnapshot,
  });
};

const extractTaskApiContent = (
  rawResponseSnapshot: unknown,
  fallbackObservationLiteral: string,
  shouldExtractStructuredJsonBoolean: boolean,
): IExtractedHuggingFaceContent => {
  const taskValidationResult = HuggingFaceTaskApiResponseSchema.safeParse(rawResponseSnapshot);
  const firstItemSnapshot = !taskValidationResult.success
    ? undefined
    : Array.isArray(taskValidationResult.data)
      ? taskValidationResult.data[0]
      : taskValidationResult.data;

  const taskExtractedTextLiteral = normalizeNonEmptyTrimmedLiteral(
    firstItemSnapshot?.generated_text ??
      firstItemSnapshot?.summary_text ??
      firstItemSnapshot?.translation_text,
  );

  return Object.freeze({
    isJsonValidBoolean: true,
    hasExtractedTextBoolean: taskExtractedTextLiteral !== undefined,
    extractedObservationLiteral: taskExtractedTextLiteral ?? fallbackObservationLiteral,
    structuredJsonOutputSnapshot: parseOptionalStructuredJsonSnapshot(
      taskExtractedTextLiteral,
      shouldExtractStructuredJsonBoolean,
    ),
    resolvedModelIdentifierLiteral: undefined,
    finishReasonLiteral: undefined,
    tokenUsageSnapshot: undefined,
    rawResponseSnapshot,
  });
};

/**
 * Lee y extrae contenido textual, modelo real y uso de tokens de una respuesta HTTP `ok`.
 *
 * @param incomingNetworkResponse - Respuesta HTTP exitosa capturada desde Hugging Face Router.
 * @param fallbackObservationLiteral - Texto localizado de respaldo si no hay texto generado.
 * @param shouldExtractStructuredJsonBoolean - Indica si se debe parsear JSON estructurado.
 * @returns {Promise<IExtractedHuggingFaceContent>} Snapshot sellado e inmutable de la extracción.
 */
export const ExtractHuggingFaceInferenceContent = async (
  incomingNetworkResponse: Response,
  fallbackObservationLiteral: string,
  shouldExtractStructuredJsonBoolean = false,
): Promise<IExtractedHuggingFaceContent> => {
  const { isJsonValidBoolean, rawPayloadSnapshot } =
    await readResponseJsonSafely(incomingNetworkResponse);

  if (!isJsonValidBoolean) {
    return Object.freeze({
      isJsonValidBoolean: false,
      hasExtractedTextBoolean: false,
      extractedObservationLiteral: fallbackObservationLiteral,
      resolvedModelIdentifierLiteral: undefined,
      finishReasonLiteral: undefined,
      tokenUsageSnapshot: undefined,
      rawResponseSnapshot: undefined,
    });
  }

  return (
    extractChatCompletionContent(
      rawPayloadSnapshot,
      fallbackObservationLiteral,
      shouldExtractStructuredJsonBoolean,
    ) ??
    extractTaskApiContent(
      rawPayloadSnapshot,
      fallbackObservationLiteral,
      shouldExtractStructuredJsonBoolean,
    )
  );
};
