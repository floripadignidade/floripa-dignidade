/**
 * @file apps/content-manager-system/src/infrastructure/telemetry/SanitizeTelemetryContextForDisplay.ts
 * @section CMS SRE Console Security - LGPD & Secret Redaction Utility (Atom)
 * @description Redacta de forma recursiva claves PII, credenciales y patrones secretos
 * antes de serializar `contextMetadataSnapshot` o mensajes hacia la interfaz administrativa.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

const MAXIMUM_SANITIZATION_DEPTH_QUANTITY = 5;
const MAXIMUM_ARRAY_ITEMS_QUANTITY = 20;
const MAXIMUM_OBJECT_KEYS_QUANTITY = 40;
const MAXIMUM_STRING_LENGTH_QUANTITY = 500;

const SENSITIVE_KEY_PATTERN =
  /(password|secret|token|apikey|api_key|authorization|cookie|credential|salt|hash|pem|private|cpf|cnpj|email|phone|telefone|mobile|address|endereco|forwarded)/i;

const SECRET_VALUE_PATTERNS_COLLECTION: readonly RegExp[] = Object.freeze([
  /-----BEGIN [A-Z ]+PRIVATE KEY-----/,
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/,
  /\bBearer\s+[A-Za-z0-9._-]{12,}/i,
  /\b(?:postgres|postgresql):\/\/[^\s'"]+/i,
  /\b(?:gsk_|sk-or-|sb_secret_|hf_|re_|AIza)[A-Za-z0-9_-]{8,}/,
  /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i,
]);

const isPlainObjectRecord = (candidateValue: unknown): candidateValue is Record<string, unknown> =>
  typeof candidateValue === 'object' && candidateValue !== null && !Array.isArray(candidateValue);

const containsSensitiveSecretPatternBoolean = (candidateLiteral: string): boolean =>
  SECRET_VALUE_PATTERNS_COLLECTION.some((patternInstance) =>
    patternInstance.test(candidateLiteral),
  );

/**
 * Redacta tokens, URLs con credenciales o correos electrónicos en textos de bitácora.
 *
 * @param rawMessageLiteral - Texto original del registro telemétrico.
 * @returns {string} Mensaje sanitizado apto para visualización administrativa.
 */
export const sanitizeTelemetryMessageForDisplay = (rawMessageLiteral: string): string => {
  if (containsSensitiveSecretPatternBoolean(rawMessageLiteral)) {
    let redactedMessageLiteral = rawMessageLiteral;
    for (const patternInstance of SECRET_VALUE_PATTERNS_COLLECTION) {
      redactedMessageLiteral = redactedMessageLiteral.replace(patternInstance, '[REDACTED_SECRET]');
    }
    return redactedMessageLiteral;
  }

  return rawMessageLiteral;
};

const sanitizeStringValueAction = (candidateLiteral: string): string => {
  if (containsSensitiveSecretPatternBoolean(candidateLiteral)) {
    return '[REDACTED_SECRET]';
  }

  if (candidateLiteral.length > MAXIMUM_STRING_LENGTH_QUANTITY) {
    return `${candidateLiteral.slice(0, MAXIMUM_STRING_LENGTH_QUANTITY)}...[TRUNCATED]`;
  }

  return candidateLiteral;
};

const sanitizeUnknownValueAction = (candidateValue: unknown, depthNumeric: number): unknown => {
  if (depthNumeric >= MAXIMUM_SANITIZATION_DEPTH_QUANTITY) {
    return '[TRUNCATED_DEPTH]';
  }

  if (typeof candidateValue === 'string') {
    return sanitizeStringValueAction(candidateValue);
  }

  if (
    candidateValue === null ||
    typeof candidateValue === 'number' ||
    typeof candidateValue === 'boolean'
  ) {
    return candidateValue;
  }

  if (Array.isArray(candidateValue)) {
    return Object.freeze(
      candidateValue
        .slice(0, MAXIMUM_ARRAY_ITEMS_QUANTITY)
        .map((nestedItem) => sanitizeUnknownValueAction(nestedItem, depthNumeric + 1)),
    );
  }

  if (isPlainObjectRecord(candidateValue)) {
    return sanitizePlainRecordAction(candidateValue, depthNumeric + 1);
  }

  return String(candidateValue);
};

const sanitizePlainRecordAction = (
  rawRecordSnapshot: Record<string, unknown>,
  depthNumeric: number,
): Readonly<Record<string, unknown>> => {
  const sanitizedRecord: Record<string, unknown> = {};
  const entriesCollection = Object.entries(rawRecordSnapshot).slice(
    0,
    MAXIMUM_OBJECT_KEYS_QUANTITY,
  );

  for (const [entryKeyLiteral, entryValue] of entriesCollection) {
    const isSensitiveKeyBoolean = SENSITIVE_KEY_PATTERN.test(entryKeyLiteral);
    sanitizedRecord[entryKeyLiteral] = isSensitiveKeyBoolean
      ? '[REDACTED_BY_LGPD_POLICY]'
      : sanitizeUnknownValueAction(entryValue, depthNumeric);
  }

  return Object.freeze(sanitizedRecord);
};

/**
 * Sanitiza el snapshot contextual de telemetría preservando enmascaramiento LGPD.
 *
 * @param rawContextSnapshot - Valor JSONB leído desde `system_telemetry_logs`.
 * @returns {Readonly<Record<string, unknown>> | null} Objeto congelado redactado o `null`.
 */
export const sanitizeTelemetryContextForDisplay = (
  rawContextSnapshot: unknown,
): Readonly<Record<string, unknown>> | null => {
  if (!isPlainObjectRecord(rawContextSnapshot)) {
    return null;
  }

  return sanitizePlainRecordAction(rawContextSnapshot, 0);
};
