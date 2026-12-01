/**
 * @file libs/modules/territorial-engine/src/lib/i18n/ResolveTerritorialDictionary.ts
 * @section Territorial Engine - Linguistic Dictionary Resolver (Atom)
 * @description Resuelve de forma determinista e inmutable el diccionario validado por Zod
 * del módulo territorial conforme al idioma base BCP 47 (ADR 0030).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y BCP 47.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import englishDictionarySnapshot from './en-US.json';
import spanishDictionarySnapshot from './es-ES.json';
import portugueseDictionarySnapshot from './pt-BR.json';
import {
  type ITerritorialEngineI18n,
  TerritorialEngineI18nSchema,
} from './TerritorialEngineI18n.schema';

const PORTUGUESE_TERRITORIAL_DICTIONARY: ITerritorialEngineI18n = Object.freeze(
  TerritorialEngineI18nSchema.parse(portugueseDictionarySnapshot),
);

const TERRITORIAL_DICTIONARIES_BY_BASE_LANGUAGE_MAPPING: Readonly<
  Record<string, ITerritorialEngineI18n>
> = Object.freeze({
  pt: PORTUGUESE_TERRITORIAL_DICTIONARY,
  es: Object.freeze(TerritorialEngineI18nSchema.parse(spanishDictionarySnapshot)),
  en: Object.freeze(TerritorialEngineI18nSchema.parse(englishDictionarySnapshot)),
});

/**
 * Resuelve el diccionario localizado e inmutable para trazas y errores territoriales.
 *
 * @param localeCandidateLiteral - Código BCP 47 opcional (`pt-BR`, `es-ES`, `en-US`).
 * @returns {ITerritorialEngineI18n} Diccionario validado por `TerritorialEngineI18nSchema`.
 */
export const ResolveTerritorialDictionary = (
  localeCandidateLiteral?: string,
): ITerritorialEngineI18n => {
  const normalizedBaseLanguageLiteral =
    typeof localeCandidateLiteral === 'string'
      ? (localeCandidateLiteral.trim().toLowerCase().split(/[-_]/)[0] ?? 'pt')
      : 'pt';

  return (
    TERRITORIAL_DICTIONARIES_BY_BASE_LANGUAGE_MAPPING[normalizedBaseLanguageLiteral] ??
    PORTUGUESE_TERRITORIAL_DICTIONARY
  );
};
