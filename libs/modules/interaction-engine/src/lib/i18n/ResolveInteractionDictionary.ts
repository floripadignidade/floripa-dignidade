/**
 * @file libs/modules/interaction-engine/src/lib/i18n/ResolveInteractionDictionary.ts
 * @section Interaction Engine - Linguistic Dictionary Resolver (Atom)
 * @description Resuelve de forma determinista e inmutable el diccionario validado por Zod
 * del módulo de interacciones conforme al idioma base BCP 47 (ADR 0030).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y BCP 47.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import englishDictionarySnapshot from './en-US/interaction.json';
import spanishDictionarySnapshot from './es-ES/interaction.json';
import portugueseDictionarySnapshot from './pt-BR/interaction.json';
import {
  type IInteractionEngineI18n,
  InteractionEngineI18nSchema,
} from './InteractionEngineI18n.schema';

const INTERACTION_DICTIONARIES_BY_BASE_LANGUAGE_MAPPING: Readonly<
  Record<string, IInteractionEngineI18n>
> = Object.freeze({
  pt: Object.freeze(InteractionEngineI18nSchema.parse(portugueseDictionarySnapshot)),
  es: Object.freeze(InteractionEngineI18nSchema.parse(spanishDictionarySnapshot)),
  en: Object.freeze(InteractionEngineI18nSchema.parse(englishDictionarySnapshot)),
});

/**
 * Resuelve el diccionario localizado e inmutable para emisiones telemétricas y mensajes de error.
 *
 * @param localeCandidateLiteral - Código de idioma BCP 47 opcional (`pt-BR`, `es-ES`, `en-US`, etc.).
 * @returns {IInteractionEngineI18n} Diccionario validado por `InteractionEngineI18nSchema`.
 */
export const ResolveInteractionDictionary = (
  localeCandidateLiteral?: string,
): IInteractionEngineI18n => {
  const normalizedBaseLanguageLiteral =
    typeof localeCandidateLiteral === 'string'
      ? (localeCandidateLiteral.trim().toLowerCase().split(/[-_]/)[0] ?? 'pt')
      : 'pt';

  return (
    INTERACTION_DICTIONARIES_BY_BASE_LANGUAGE_MAPPING[normalizedBaseLanguageLiteral] ??
    INTERACTION_DICTIONARIES_BY_BASE_LANGUAGE_MAPPING['pt']
  );
};
