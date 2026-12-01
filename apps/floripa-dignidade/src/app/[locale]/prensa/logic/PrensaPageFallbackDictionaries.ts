/**
 * @file apps/floripa-dignidade/src/app/[locale]/prensa/logic/PrensaPageFallbackDictionaries.ts
 * @section Press & Voice Logic - In-Memory Fallbacks (Atom)
 * @description Proveedor de respaldos lingüísticos inmutables validados contra
 * `PrensaPageI18nSchema` para garantizar disponibilidad continua (ADR 0030).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179 e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { DEFAULT_LOCALE_IDENTIFIER } from '@floripa-dignidade/contracts';

import englishDictionarySnapshot from '../i18n/en-US/press.json';
import spanishDictionarySnapshot from '../i18n/es-ES/press.json';
import portugueseDictionarySnapshot from '../i18n/pt-BR/press.json';
import { type IPrensaPageI18n, PrensaPageI18nSchema } from '../i18n/schemas/PrensaPage.i18n.schema';

const DEFAULT_BASE_LANGUAGE_LITERAL = DEFAULT_LOCALE_IDENTIFIER.split('-')[0] ?? 'pt';

const PORTUGUESE_FALLBACK: IPrensaPageI18n = PrensaPageI18nSchema.parse(
  portugueseDictionarySnapshot,
);

const SPANISH_FALLBACK: IPrensaPageI18n = PrensaPageI18nSchema.parse(spanishDictionarySnapshot);

const ENGLISH_FALLBACK: IPrensaPageI18n = PrensaPageI18nSchema.parse(englishDictionarySnapshot);

const FALLBACKS_BY_LANGUAGE: Readonly<Record<string, IPrensaPageI18n>> = Object.freeze({
  pt: PORTUGUESE_FALLBACK,
  es: SPANISH_FALLBACK,
  en: ENGLISH_FALLBACK,
});

/**
 * Resuelve el diccionario de respaldo inmutable para la sala de prensa.
 *
 * @param requestedLocaleLiteral - Código BCP 47 solicitado en la ruta.
 * @returns {IPrensaPageI18n} Diccionario validado por `PrensaPageI18nSchema`.
 */
export const ResolvePrensaPageInMemoryFallback = (
  requestedLocaleLiteral: string,
): IPrensaPageI18n => {
  const baseLanguageLiteral =
    requestedLocaleLiteral.split('-')[0]?.toLowerCase() ?? DEFAULT_BASE_LANGUAGE_LITERAL;

  return (
    FALLBACKS_BY_LANGUAGE[baseLanguageLiteral] ??
    FALLBACKS_BY_LANGUAGE[DEFAULT_BASE_LANGUAGE_LITERAL] ??
    PORTUGUESE_FALLBACK
  );
};
