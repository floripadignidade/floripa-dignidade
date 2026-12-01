/**
 * @file apps/floripa-dignidade/src/app/api/analytics/events/logic/SanitizeAnalyticsEventMetadata.ts
 * @section Analytics Gateway Logic - LGPD Metadata Sanitizer (Atom)
 * @description Átomo encargado de anonimizar `userIdentifier` mediante digest SHA-256
 * irreversible (Web Crypto API Edge-safe) y redactar claves sensibles (PII/credenciales)
 * dentro de `eventPayload` antes de persistir el evento analítico en la nube.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & LGPD Lei 13.709/2018).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { IAnalyticsEventIngestRequest } from '../schemas/AnalyticsEventIngestRequest.schema';

const SENSITIVE_KEY_FRAGMENTS_COLLECTION: readonly string[] = Object.freeze([
  'email',
  'cpf',
  'cnpj',
  'phone',
  'telefone',
  'celular',
  'whatsapp',
  'password',
  'secret',
  'token',
  'authorization',
  'cookie',
  'ipaddress',
  'ip_address',
]);

const MINIMUM_VALID_EPOCH_MILLISECONDS_QUANTITY = Date.UTC(2020, 0, 1);
const MAXIMUM_FUTURE_DRIFT_MILLISECONDS_QUANTITY = 86_400_000;
const MAXIMUM_SANITIZATION_DEPTH_QUANTITY = 4;

/**
 * @interface ISanitizedAnalyticsEventMetadata
 * @description Snapshot inmutable libre de PII listo para persistencia en `system_telemetry_logs`.
 */
export interface ISanitizedAnalyticsEventMetadata {
  readonly occurrenceTimestampISO: string;
  readonly sanitizedContextSnapshot: Readonly<Record<string, unknown>>;
}

const isSensitiveFieldKeyBoolean = (fieldKeyLiteral: string): boolean => {
  const normalizedKeyLiteral = fieldKeyLiteral.toLowerCase();
  return SENSITIVE_KEY_FRAGMENTS_COLLECTION.some((fragmentLiteral) =>
    normalizedKeyLiteral.includes(fragmentLiteral),
  );
};

const sanitizePayloadValue = (candidateValue: unknown, currentDepthQuantity: number): unknown => {
  if (candidateValue === null || candidateValue === undefined) {
    return null;
  }

  if (typeof candidateValue !== 'object') {
    return candidateValue;
  }

  if (currentDepthQuantity >= MAXIMUM_SANITIZATION_DEPTH_QUANTITY) {
    return '[TRUNCATED_DEPTH]';
  }

  if (Array.isArray(candidateValue)) {
    return Object.freeze(
      candidateValue
        .slice(0, 20)
        .map((itemValue) => sanitizePayloadValue(itemValue, currentDepthQuantity + 1)),
    );
  }

  const sanitizedRecord: Record<string, unknown> = {};
  for (const [entryKeyLiteral, entryValue] of Object.entries(
    candidateValue as Readonly<Record<string, unknown>>,
  )) {
    sanitizedRecord[entryKeyLiteral] = isSensitiveFieldKeyBoolean(entryKeyLiteral)
      ? '[REDACTED_PII]'
      : sanitizePayloadValue(entryValue, currentDepthQuantity + 1);
  }

  return Object.freeze(sanitizedRecord);
};

const computeAnonymizedUserFingerprintHexLiteral = async (
  rawUserIdentifierLiteral: string,
): Promise<string> => {
  const encodedBytes = new TextEncoder().encode(rawUserIdentifierLiteral);
  const hashBuffer = await globalThis.crypto.subtle.digest('SHA-256', encodedBytes);

  return Array.from(new Uint8Array(hashBuffer))
    .slice(0, 8)
    .map((byteValueNumeric) => byteValueNumeric.toString(16).padStart(2, '0'))
    .join('');
};

const resolveSafeOccurrenceTimestampIsoLiteral = (capturedAtMilliseconds: number): string => {
  const currentEpochNumeric = Date.now();
  const isTimestampInValidRangeBoolean =
    Number.isFinite(capturedAtMilliseconds) &&
    capturedAtMilliseconds >= MINIMUM_VALID_EPOCH_MILLISECONDS_QUANTITY &&
    capturedAtMilliseconds <= currentEpochNumeric + MAXIMUM_FUTURE_DRIFT_MILLISECONDS_QUANTITY;

  return isTimestampInValidRangeBoolean
    ? new Date(capturedAtMilliseconds).toISOString()
    : new Date(currentEpochNumeric).toISOString();
};

/**
 * Purifica un evento analítico validado eliminando PII cruda y normalizando su marca temporal.
 *
 * @param validatedEventSnapshot - Evento analítico validado por `AnalyticsEventIngestRequestSchema`.
 * @returns {Promise<ISanitizedAnalyticsEventMetadata>} Metadatos anonimizados e inmutables.
 */
export const SanitizeAnalyticsEventMetadata = async (
  validatedEventSnapshot: IAnalyticsEventIngestRequest,
): Promise<ISanitizedAnalyticsEventMetadata> => {
  const hasAuthenticatedUserBoolean = validatedEventSnapshot.userIdentifier !== undefined;

  const anonymizedUserFingerprintHexLiteral =
    validatedEventSnapshot.userIdentifier !== undefined
      ? await computeAnonymizedUserFingerprintHexLiteral(validatedEventSnapshot.userIdentifier)
      : undefined;

  const sanitizedEventPayload = sanitizePayloadValue(validatedEventSnapshot.eventPayload, 0);

  return Object.freeze({
    occurrenceTimestampISO: resolveSafeOccurrenceTimestampIsoLiteral(
      validatedEventSnapshot.capturedAtMilliseconds,
    ),
    sanitizedContextSnapshot: Object.freeze({
      eventNameLiteral: validatedEventSnapshot.eventName,
      capturedAtMilliseconds: validatedEventSnapshot.capturedAtMilliseconds,
      hasAuthenticatedUserBoolean,
      ...(anonymizedUserFingerprintHexLiteral !== undefined && {
        anonymizedUserFingerprintHexLiteral,
      }),
      eventPayloadSnapshot: sanitizedEventPayload,
    }),
  });
};
