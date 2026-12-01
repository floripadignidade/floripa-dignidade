/**
 * @file apps/floripa-dignidade/src/app/[locale]/denuncia/logic/DenunciaPageFallbackDictionaries.ts
 * @section Citizen Reporting Logic - In-Memory Fallbacks (Atom)
 * @description Proveedor de respaldos lingüísticos inmutables validados contra
 * `DenunciaPageI18nSchema` para garantizar disponibilidad continua (ADR 0030).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179 e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { DEFAULT_LOCALE_IDENTIFIER } from '@floripa-dignidade/contracts';

import englishDictionarySnapshot from '../i18n/en-US/denuncia.json';
import spanishDictionarySnapshot from '../i18n/es-ES/denuncia.json';
import portugueseDictionarySnapshot from '../i18n/pt-BR/denuncia.json';
import {
  DenunciaPageI18nSchema,
  type IDenunciaPageI18n,
} from '../i18n/schemas/DenunciaPage.i18n.schema';

const DEFAULT_BASE_LANGUAGE_LITERAL = DEFAULT_LOCALE_IDENTIFIER.split('-')[0] ?? 'pt';

const PORTUGUESE_FALLBACK: IDenunciaPageI18n = DenunciaPageI18nSchema.parse(
  portugueseDictionarySnapshot,
);

const SPANISH_FALLBACK: IDenunciaPageI18n = DenunciaPageI18nSchema.parse(spanishDictionarySnapshot);

const ENGLISH_FALLBACK: IDenunciaPageI18n = DenunciaPageI18nSchema.parse(englishDictionarySnapshot);

const FALLBACKS_BY_LANGUAGE: Readonly<Record<string, IDenunciaPageI18n>> = Object.freeze({
  pt: PORTUGUESE_FALLBACK,
  es: SPANISH_FALLBACK,
  en: ENGLISH_FALLBACK,
});

/**
 * Resuelve el diccionario de respaldo inmutable para la página de denuncia cívica.
 *
 * @param requestedLocaleLiteral - Código BCP 47 solicitado en la ruta.
 * @returns {IDenunciaPageI18n} Diccionario validado por `DenunciaPageI18nSchema`.
 */
export const ResolveDenunciaPageInMemoryFallback = (
  requestedLocaleLiteral: string,
): IDenunciaPageI18n => {
  const baseLanguageLiteral =
    requestedLocaleLiteral.split('-')[0]?.toLowerCase() ?? DEFAULT_BASE_LANGUAGE_LITERAL;

  return (
    FALLBACKS_BY_LANGUAGE[baseLanguageLiteral] ??
    FALLBACKS_BY_LANGUAGE[DEFAULT_BASE_LANGUAGE_LITERAL] ??
    PORTUGUESE_FALLBACK
  );
};
