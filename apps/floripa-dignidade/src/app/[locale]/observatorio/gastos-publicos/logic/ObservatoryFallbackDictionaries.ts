/**
 * @file apps/floripa-dignidade/src/app/[locale]/observatorio/gastos-publicos/logic/ObservatoryFallbackDictionaries.ts
 * @section Observatory Logic - In-Memory Fallbacks (Atom)
 * @description Proveedor de respaldos lingüísticos inmutables derivados de los archivos
 * JSON locales del Observatorio (`FOLDER_PER_LOCALE`) y validados contra `ObservatoryI18nSchema`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179 e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { DEFAULT_LOCALE_IDENTIFIER } from '@floripa-dignidade/contracts';

import englishDictionaryJson from '../../i18n/en-US/observatory.json';
import spanishDictionaryJson from '../../i18n/es-ES/observatory.json';
import { type IObservatoryI18n, ObservatoryI18nSchema } from '../../i18n/ObservatoryI18n.schema';
import portugueseDictionaryJson from '../../i18n/pt-BR/observatory.json';

const DEFAULT_BASE_LANGUAGE_LITERAL = DEFAULT_LOCALE_IDENTIFIER.split('-')[0] ?? 'pt';

const FALLBACKS_BY_LANGUAGE_MAP: ReadonlyMap<string, IObservatoryI18n> = new Map<
  string,
  IObservatoryI18n
>([
  ['pt', ObservatoryI18nSchema.parse(portugueseDictionaryJson)],
  ['es', ObservatoryI18nSchema.parse(spanishDictionaryJson)],
  ['en', ObservatoryI18nSchema.parse(englishDictionaryJson)],
]);

/**
 * Resuelve el diccionario de respaldo inmutable en memoria para el Observatorio.
 */
export const ResolveObservatoryInMemoryFallback = (
  requestedLocaleLiteral: string,
): IObservatoryI18n => {
  const baseLanguageLiteral =
    requestedLocaleLiteral.split('-')[0]?.toLowerCase() ?? DEFAULT_BASE_LANGUAGE_LITERAL;

  return (
    FALLBACKS_BY_LANGUAGE_MAP.get(baseLanguageLiteral) ??
    (FALLBACKS_BY_LANGUAGE_MAP.get('pt') as IObservatoryI18n)
  );
};
