/**
 * @file libs/engines/health-analysis/src/lib/providers/atoms/ExtractOpenAICompatibleRateLimits.ts
 * @section AI Providers - OpenAI-Compatible Token & Quota Extractor (Atom)
 * @description Átomo puro encargado de extraer las cabeceras oficiales de límites
 * de tasa (`x-ratelimit-*`, `retry-after`), el uso granular de tokens (`usage`) y
 * el JSON estructurado opcional desde respuestas de Chat Completions.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Observabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type {
  IOpenAICompatibleRateLimitSnapshot,
  IOpenAICompatibleTokenUsageSnapshot,
} from '../schemas/OpenAICompatibleInferenceDriver.schema';

const parseOptionalNonNegativeNumberAction = (
  headersCollection: Headers,
  headerNameLiteral: string,
): number | undefined => {
  const rawValueLiteral = headersCollection.get(headerNameLiteral);
  if (!rawValueLiteral) {
    return undefined;
  }

  const parsedNumeric = Number(rawValueLiteral.trim());
  return Number.isFinite(parsedNumeric) && parsedNumeric >= 0 ? parsedNumeric : undefined;
};

const parseOptionalNonEmptyLiteralAction = (
  headersCollection: Headers,
  headerNameLiteral: string,
): string | undefined => {
  const rawValueLiteral = headersCollection.get(headerNameLiteral)?.trim();
  return rawValueLiteral && rawValueLiteral.length > 0 ? rawValueLiteral : undefined;
};

/**
 * Extrae las cabeceras oficiales de cuotas de peticiones y tokens por minuto/día.
 *
 * @param headersCollection - Cabeceras HTTP de la respuesta recibida.
 * @returns {IOpenAICompatibleRateLimitSnapshot | undefined} Snapshot congelado si existe al menos una métrica.
 */
export const ExtractOpenAICompatibleRateLimits = (
  headersCollection: Headers,
): IOpenAICompatibleRateLimitSnapshot | undefined => {
  const limitRequestsQuantity = parseOptionalNonNegativeNumberAction(
    headersCollection,
    'x-ratelimit-limit-requests',
  );
  const remainingRequestsQuantity = parseOptionalNonNegativeNumberAction(
    headersCollection,
    'x-ratelimit-remaining-requests',
  );
  const limitTokensQuantity = parseOptionalNonNegativeNumberAction(
    headersCollection,
    'x-ratelimit-limit-tokens',
  );
  const remainingTokensQuantity = parseOptionalNonNegativeNumberAction(
    headersCollection,
    'x-ratelimit-remaining-tokens',
  );
  const resetRequestsLiteral = parseOptionalNonEmptyLiteralAction(
    headersCollection,
    'x-ratelimit-reset-requests',
  );
  const resetTokensLiteral = parseOptionalNonEmptyLiteralAction(
    headersCollection,
    'x-ratelimit-reset-tokens',
  );
  const retryAfterSecondsNumeric = parseOptionalNonNegativeNumberAction(
    headersCollection,
    'retry-after',
  );

  const snapshotRecord: IOpenAICompatibleRateLimitSnapshot = {
    ...(limitRequestsQuantity !== undefined && { limitRequestsQuantity }),
    ...(remainingRequestsQuantity !== undefined && { remainingRequestsQuantity }),
    ...(limitTokensQuantity !== undefined && { limitTokensQuantity }),
    ...(remainingTokensQuantity !== undefined && { remainingTokensQuantity }),
    ...(resetRequestsLiteral !== undefined && { resetRequestsLiteral }),
    ...(resetTokensLiteral !== undefined && { resetTokensLiteral }),
    ...(retryAfterSecondsNumeric !== undefined && { retryAfterSecondsNumeric }),
  };

  return Object.keys(snapshotRecord).length > 0 ? Object.freeze(snapshotRecord) : undefined;
};

/**
 * Normaliza los contadores oficiales `usage` del cuerpo JSON de Chat Completions.
 *
 * @param rawUsageSnapshot - Bloque `usage` devuelto por el proveedor.
 * @returns {IOpenAICompatibleTokenUsageSnapshot | undefined} Contadores sellados de entrada/salida/total.
 */
export const ExtractOpenAICompatibleTokenUsage = (
  rawUsageSnapshot:
    | {
        readonly prompt_tokens?: number;
        readonly completion_tokens?: number;
        readonly total_tokens?: number;
      }
    | undefined,
): IOpenAICompatibleTokenUsageSnapshot | undefined => {
  if (!rawUsageSnapshot) {
    return undefined;
  }

  const promptTokensQuantity = rawUsageSnapshot.prompt_tokens ?? 0;
  const completionTokensQuantity = rawUsageSnapshot.completion_tokens ?? 0;
  const totalTokensQuantity =
    rawUsageSnapshot.total_tokens ?? promptTokensQuantity + completionTokensQuantity;

  return Object.freeze({
    promptTokensQuantity,
    completionTokensQuantity,
    totalTokensQuantity,
  });
};

/**
 * Parsea JSON estructurado opcional removiendo bloques Markdown si fue solicitado `application/json`.
 */
export const ParseOptionalStructuredJsonOutput = (
  extractedTextLiteral: string,
  responseMimeTypeLiteral: 'text/plain' | 'application/json' | undefined,
): unknown => {
  if (responseMimeTypeLiteral !== 'application/json' || extractedTextLiteral.length === 0) {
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
