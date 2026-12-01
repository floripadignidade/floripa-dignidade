/**
 * @file ResolveActiveSubscriptionLocale.ts
 * @section Shared UI Foundry - Active Locale Resolver
 * @description Determina de forma determinista el código BCP 47 activo para
 * solicitudes de suscripción priorizando override explícito, segmento de ruta,
 * `<html lang>`, `navigator.language` y `DEFAULT_LOCALE_IDENTIFIER`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: BCP 47 (RFC 5646), ISO 639-1, ISO/IEC 11179 e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  DEFAULT_LOCALE_IDENTIFIER,
  SUPPORTED_LOCALES_REGISTRY,
  SupportedLocaleSchema,
  type TSupportedLocale,
} from '@floripa-dignidade/contracts';

const ISO_639_BASE_CODE_REGEX = /^[a-z]{2,3}$/i;

const findExactActiveLocale = (lowerCasedTagLiteral: string): TSupportedLocale | null => {
  const exactActiveEntry = SUPPORTED_LOCALES_REGISTRY.find(
    (entrySnapshot) =>
      entrySnapshot.isEnabledBoolean &&
      entrySnapshot.localeCodeLiteral.toLowerCase() === lowerCasedTagLiteral,
  );
  return exactActiveEntry !== undefined
    ? SupportedLocaleSchema.parse(exactActiveEntry.localeCodeLiteral)
    : null;
};

const findPlannedLocaleFallback = (lowerCasedTagLiteral: string): TSupportedLocale | null => {
  const plannedCatalogedEntry = SUPPORTED_LOCALES_REGISTRY.find(
    (entrySnapshot) => entrySnapshot.localeCodeLiteral.toLowerCase() === lowerCasedTagLiteral,
  );
  if (plannedCatalogedEntry === undefined) return null;

  const fallbackValidation = SupportedLocaleSchema.safeParse(
    plannedCatalogedEntry.fallbackLocaleIdentifier,
  );
  return fallbackValidation.success ? fallbackValidation.data : null;
};

const resolveCatalogedLocaleCandidate = (
  rawCandidateLiteral: string | undefined,
  isCompoundBaseFallbackAllowedBoolean: boolean,
): TSupportedLocale | null => {
  if (!rawCandidateLiteral || rawCandidateLiteral.trim() === '') return null;

  const lowerCasedTagLiteral = rawCandidateLiteral.trim().replace(/_/g, '-').toLowerCase();
  const exactLocaleMatch = findExactActiveLocale(lowerCasedTagLiteral);
  if (exactLocaleMatch !== null) return exactLocaleMatch;

  const plannedLocaleFallback = findPlannedLocaleFallback(lowerCasedTagLiteral);
  if (plannedLocaleFallback !== null) return plannedLocaleFallback;

  const isPureBaseCodeBoolean = ISO_639_BASE_CODE_REGEX.test(lowerCasedTagLiteral);
  if (!isPureBaseCodeBoolean && !isCompoundBaseFallbackAllowedBoolean) return null;

  const baseLanguageCodeLiteral = lowerCasedTagLiteral.split('-')[0] ?? '';
  const baseLanguageActiveEntry = SUPPORTED_LOCALES_REGISTRY.find(
    (entrySnapshot) =>
      entrySnapshot.isEnabledBoolean &&
      entrySnapshot.iso639LanguageCodeLiteral.toLowerCase() === baseLanguageCodeLiteral,
  );
  return baseLanguageActiveEntry !== undefined
    ? SupportedLocaleSchema.parse(baseLanguageActiveEntry.localeCodeLiteral)
    : null;
};

const extractRuntimeLocaleCandidates = (): readonly (string | undefined)[] => [
  typeof globalThis !== 'undefined' && 'document' in globalThis
    ? globalThis.document.documentElement?.lang
    : undefined,
  typeof globalThis !== 'undefined' && 'navigator' in globalThis
    ? globalThis.navigator.language
    : undefined,
];

/**
 * Resuelve de forma determinista el idioma activo BCP 47 habilitado en `SUPPORTED_LOCALES_REGISTRY`.
 *
 * @param explicitLocaleOverride - Código BCP 47 opcional provisto por el consumidor.
 * @returns {TSupportedLocale} Código BCP 47 habilitado y sellado nominalmente.
 */
export const ResolveActiveSubscriptionLocale = (
  explicitLocaleOverride?: TSupportedLocale,
): TSupportedLocale => {
  if (explicitLocaleOverride !== undefined) {
    const overrideValidation = SupportedLocaleSchema.safeParse(explicitLocaleOverride);
    if (overrideValidation.success) return overrideValidation.data;
  }

  const routeFirstSegmentLiteral =
    typeof globalThis !== 'undefined' && 'location' in globalThis
      ? globalThis.location.pathname?.split('/').filter(Boolean)[0]
      : undefined;

  const routeLocaleMatch = resolveCatalogedLocaleCandidate(routeFirstSegmentLiteral, false);
  if (routeLocaleMatch !== null) return routeLocaleMatch;

  for (const candidateLiteral of extractRuntimeLocaleCandidates()) {
    const resolvedLocale = resolveCatalogedLocaleCandidate(candidateLiteral, true);
    if (resolvedLocale !== null) return resolvedLocale;
  }

  return DEFAULT_LOCALE_IDENTIFIER;
};
