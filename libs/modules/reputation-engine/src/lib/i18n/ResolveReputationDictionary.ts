/**
 * @file libs/modules/reputation-engine/src/lib/i18n/ResolveReputationDictionary.ts
 * @section Reputation Engine - Linguistic Dictionary Resolver (Atom)
 * @description Resuelve de forma determinista e inmutable el diccionario validado por Zod
 * del motor de reputación ciudadana conforme al idioma base BCP 47 (ADR 0030).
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
  type IReputationEngineI18n,
  ReputationEngineI18nSchema,
} from './ReputationEngineI18n.schema';

const REPUTATION_DICTIONARIES_BY_BASE_LANGUAGE_MAPPING: Readonly<
  Record<string, IReputationEngineI18n>
> = Object.freeze({
  pt: Object.freeze(ReputationEngineI18nSchema.parse(portugueseDictionarySnapshot)),
  es: Object.freeze(ReputationEngineI18nSchema.parse(spanishDictionarySnapshot)),
  en: Object.freeze(ReputationEngineI18nSchema.parse(englishDictionarySnapshot)),
});

/**
 * Resuelve el diccionario localizado e inmutable para trazas operativas y errores.
 *
 * @param localeCandidateLiteral - Código BCP 47 opcional (`pt-BR`, `es-ES`, `en-US`).
 * @returns {IReputationEngineI18n} Diccionario validado por `ReputationEngineI18nSchema`.
 */
export const ResolveReputationDictionary = (
  localeCandidateLiteral?: string,
): IReputationEngineI18n => {
  const normalizedBaseLanguageLiteral =
    typeof localeCandidateLiteral === 'string'
      ? (localeCandidateLiteral.trim().toLowerCase().split(/[-_]/)[0] ?? 'pt')
      : 'pt';

  return (
    REPUTATION_DICTIONARIES_BY_BASE_LANGUAGE_MAPPING[normalizedBaseLanguageLiteral] ??
    REPUTATION_DICTIONARIES_BY_BASE_LANGUAGE_MAPPING['pt']
  );
};
