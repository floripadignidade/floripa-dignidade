/**
 * @file libs/engines/health-analysis/src/lib/providers/atoms/ResolveHuggingFaceDriverDictionary.ts
 * @section AI Providers - Hugging Face Driver Dictionary Resolver (Atom)
 * @description Resuelve y valida contra `HuggingFaceDriverI18nSchema` el diccionario
 * localizado del adaptador Hugging Face Router mediante la factoría DRY institucional.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179 e ISO/IEC 25010 (Disponibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { CreateBaseLanguageDictionaryResolver } from '../../i18n/CreateBaseLanguageDictionaryResolver';
import englishDictionarySnapshot from '../../i18n/en-US/huggingFaceDriver.json';
import spanishDictionarySnapshot from '../../i18n/es-ES/huggingFaceDriver.json';
import portugueseDictionarySnapshot from '../../i18n/pt-BR/huggingFaceDriver.json';
import {
  HuggingFaceDriverI18nSchema,
  type IHuggingFaceDriverI18n,
} from '../../i18n/schemas/HuggingFaceDriver.i18n.schema';

/**
 * Resuelve el diccionario validado para un código BCP 47 dado.
 *
 * @param requestedLocaleLiteral - Identificador de idioma BCP 47 activo en la solicitud.
 * @returns {IHuggingFaceDriverI18n} Diccionario inmutable y certificado por Zod.
 */
export const ResolveHuggingFaceDriverDictionary: (
  requestedLocaleLiteral?: string,
) => IHuggingFaceDriverI18n = CreateBaseLanguageDictionaryResolver(HuggingFaceDriverI18nSchema, {
  pt: portugueseDictionarySnapshot,
  es: spanishDictionarySnapshot,
  en: englishDictionarySnapshot,
});
