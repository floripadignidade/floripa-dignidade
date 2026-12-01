/**
 * @file libs/engines/health-analysis/src/lib/i18n/CreateBaseLanguageDictionaryResolver.ts
 * @section Health Analysis - Shared Base-Language Dictionary Resolver Factory
 * @description Factoría pura DRY encargada de validar diccionarios trilingües (`pt`, `es`, `en`)
 * con Zod al cargar el módulo y resolver consultas BCP 47 por código base hacia `pt-BR`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179 e ISO/IEC 25010 (Disponibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { z } from 'zod';

import { DEFAULT_LOCALE_IDENTIFIER } from '@floripa-dignidade/contracts';

const DEFAULT_BASE_LANGUAGE_LITERAL = DEFAULT_LOCALE_IDENTIFIER.split('-')[0] ?? 'pt';

export interface ITrilingualRawDictionariesInput {
  readonly pt: unknown;
  readonly es: unknown;
  readonly en: unknown;
}

/**
 * Construye un resolvedor inmutable y validado por Zod para diccionarios trilingües.
 *
 * @param dictionarySchema - Contrato Zod de validación del diccionario.
 * @param rawDictionariesSnapshot - Objetos JSON cargados estáticamente (`pt`, `es`, `en`).
 * @returns {(requestedLocaleLiteral?: string) => TDictionary} Función pura de resolución BCP 47.
 */
export const CreateBaseLanguageDictionaryResolver = <TDictionary>(
  dictionarySchema: z.ZodType<TDictionary, z.ZodTypeDef, unknown>,
  rawDictionariesSnapshot: ITrilingualRawDictionariesInput,
): ((requestedLocaleLiteral?: string) => TDictionary) => {
  const portugueseDictionary = dictionarySchema.parse(rawDictionariesSnapshot.pt);
  const spanishDictionary = dictionarySchema.parse(rawDictionariesSnapshot.es);
  const englishDictionary = dictionarySchema.parse(rawDictionariesSnapshot.en);

  const dictionariesByBaseLanguage: Readonly<Record<string, TDictionary>> = Object.freeze({
    pt: portugueseDictionary,
    es: spanishDictionary,
    en: englishDictionary,
  });

  return (requestedLocaleLiteral: string = DEFAULT_LOCALE_IDENTIFIER): TDictionary => {
    const baseLanguageCodeLiteral =
      requestedLocaleLiteral.split('-')[0]?.toLowerCase() ?? DEFAULT_BASE_LANGUAGE_LITERAL;

    return (
      dictionariesByBaseLanguage[baseLanguageCodeLiteral] ??
      dictionariesByBaseLanguage[DEFAULT_BASE_LANGUAGE_LITERAL] ??
      portugueseDictionary
    );
  };
};
