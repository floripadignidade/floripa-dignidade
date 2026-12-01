/**
 * @file libs/modules/messaging-engine/src/lib/i18n/ResolveMessagingDictionary.ts
 * @section Messaging Engine - Linguistic Dictionary Resolver (Atom)
 * @description Resuelve de forma determinista e inmutable el diccionario validado por Zod
 * del módulo de mensajería y presencia conforme al idioma base BCP 47 (ADR 0030).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y BCP 47.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import englishDictionarySnapshot from './en-US.json';
import spanishDictionarySnapshot from './es-ES.json';
import { type IMessagingEngineI18n, MessagingEngineI18nSchema } from './MessagingEngineI18n.schema';
import portugueseDictionarySnapshot from './pt-BR.json';

const MESSAGING_DICTIONARIES_BY_BASE_LANGUAGE_MAPPING: Readonly<
  Record<string, IMessagingEngineI18n>
> = Object.freeze({
  pt: Object.freeze(MessagingEngineI18nSchema.parse(portugueseDictionarySnapshot)),
  es: Object.freeze(MessagingEngineI18nSchema.parse(spanishDictionarySnapshot)),
  en: Object.freeze(MessagingEngineI18nSchema.parse(englishDictionarySnapshot)),
});

/**
 * Resuelve el diccionario localizado e inmutable para interfaz, trazas y errores.
 *
 * @param localeCandidateLiteral - Código BCP 47 opcional (`pt-BR`, `es-ES`, `en-US`, etc.).
 * @returns {IMessagingEngineI18n} Diccionario validado por `MessagingEngineI18nSchema`.
 */
export const ResolveMessagingDictionary = (
  localeCandidateLiteral?: string,
): IMessagingEngineI18n => {
  const normalizedBaseLanguageLiteral =
    typeof localeCandidateLiteral === 'string'
      ? (localeCandidateLiteral.trim().toLowerCase().split(/[-_]/)[0] ?? 'pt')
      : 'pt';

  return (
    MESSAGING_DICTIONARIES_BY_BASE_LANGUAGE_MAPPING[normalizedBaseLanguageLiteral] ??
    MESSAGING_DICTIONARIES_BY_BASE_LANGUAGE_MAPPING['pt']
  );
};
