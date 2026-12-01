/**
 * @file libs/engines/health-analysis/src/lib/providers/atoms/ResolveGeminiDriverDictionary.ts
 * @section AI Providers - Google Gemini Dictionary Resolver (Atom)
 * @description Resuelve y valida contra `GeminiDriverI18nSchema` el diccionario localizado
 * para el adaptador Google Gemini utilizando la factoría DRY institucional.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179 e ISO/IEC 25010 (Disponibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { CreateBaseLanguageDictionaryResolver } from '../../i18n/CreateBaseLanguageDictionaryResolver';
import englishDictionarySnapshot from '../../i18n/en-US/geminiDriver.json';
import spanishDictionarySnapshot from '../../i18n/es-ES/geminiDriver.json';
import portugueseDictionarySnapshot from '../../i18n/pt-BR/geminiDriver.json';
import {
  GeminiDriverI18nSchema,
  type IGeminiDriverI18n,
} from '../../i18n/schemas/GeminiDriver.i18n.schema';

/**
 * Resuelve el diccionario validado de Google Gemini para un código BCP 47 dado.
 *
 * @param requestedLocaleLiteral - Identificador BCP 47 activo en la invocación.
 * @returns {IGeminiDriverI18n} Diccionario inmutable y sellado contra mutaciones.
 */
export const ResolveGeminiDriverDictionary: (requestedLocaleLiteral?: string) => IGeminiDriverI18n =
  CreateBaseLanguageDictionaryResolver(GeminiDriverI18nSchema, {
    pt: portugueseDictionarySnapshot,
    es: spanishDictionarySnapshot,
    en: englishDictionarySnapshot,
  });
