/**
 * @file libs/modules/whatsapp/communication-service/src/lib/i18n/ResolveWhatsAppDictionary.ts
 * @section WhatsApp Communication Service - Linguistic Dictionary Resolver (Atom)
 * @description Resuelve de forma determinista e inmutable el diccionario validado por Zod
 * del servicio WhatsApp conforme al idioma base BCP 47 (ADR 0030).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y BCP 47.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import englishDictionarySnapshot from './en-US/whatsapp.json';
import spanishDictionarySnapshot from './es-ES/whatsapp.json';
import portugueseDictionarySnapshot from './pt-BR/whatsapp.json';
import {
  type IWhatsAppCommunicationI18n,
  WhatsAppCommunicationI18nSchema,
} from './WhatsAppCommunicationI18n.schema';

const PORTUGUESE_WHATSAPP_DICTIONARY: IWhatsAppCommunicationI18n = Object.freeze(
  WhatsAppCommunicationI18nSchema.parse(portugueseDictionarySnapshot),
);

const WHATSAPP_DICTIONARIES_BY_BASE_LANGUAGE_MAP: ReadonlyMap<string, IWhatsAppCommunicationI18n> =
  new Map([
    ['pt', PORTUGUESE_WHATSAPP_DICTIONARY],
    ['es', Object.freeze(WhatsAppCommunicationI18nSchema.parse(spanishDictionarySnapshot))],
    ['en', Object.freeze(WhatsAppCommunicationI18nSchema.parse(englishDictionarySnapshot))],
  ]);

/**
 * Resuelve el diccionario localizado e inmutable para trazas y errores de WhatsApp.
 *
 * @param localeCandidateLiteral - Código BCP 47 opcional (`pt-BR`, `es-ES`, `en-US`).
 * @returns {IWhatsAppCommunicationI18n} Diccionario validado por `WhatsAppCommunicationI18nSchema`.
 */
export const ResolveWhatsAppDictionary = (
  localeCandidateLiteral?: string,
): IWhatsAppCommunicationI18n => {
  const normalizedBaseLanguageLiteral =
    typeof localeCandidateLiteral === 'string'
      ? (localeCandidateLiteral.trim().toLowerCase().split(/[-_]/)[0] ?? 'pt')
      : 'pt';

  return (
    WHATSAPP_DICTIONARIES_BY_BASE_LANGUAGE_MAP.get(normalizedBaseLanguageLiteral) ??
    PORTUGUESE_WHATSAPP_DICTIONARY
  );
};
