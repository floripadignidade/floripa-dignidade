/**
 * @file apps/floripa-dignidade/src/app/[locale]/prensa/logic/LoadPrensaPageDictionary.ts
 * @section Press & Voice Logic - Resilient Dictionary Loader
 * @description Cargador resiliente de diccionarios para `/[locale]/prensa` sobre
 * `LoadResilientNamespace` con imports estáticos compatibles con Turbopack.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179 e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { LoadResilientNamespace } from '../../logic/CreateResilientDictionaryLoader';
import { type IPrensaPageI18n, PrensaPageI18nSchema } from '../i18n/schemas/PrensaPage.i18n.schema';
import { ResolvePrensaPageInMemoryFallback } from './PrensaPageFallbackDictionaries';

const loadLocalPrensaSiloAction = async (localeIdentifier: string): Promise<unknown> => {
  switch (localeIdentifier) {
    case 'es-ES':
      return await import('../i18n/es-ES/press.json');
    case 'en-US':
      return await import('../i18n/en-US/press.json');
    case 'pt-BR':
    default:
      return await import('../i18n/pt-BR/press.json');
  }
};

/**
 * Carga y valida el diccionario localizado para `/[locale]/prensa`.
 */
export const LoadPrensaPageDictionary = async (
  localeIdentifier: string,
): Promise<IPrensaPageI18n> =>
  await LoadResilientNamespace({
    requestedLocaleLiteral: localeIdentifier,
    moduleIdentifierLiteral: 'PRENSA_DICTIONARY_LOADER',
    weaverModuleKeyLiteral: 'apps/floripa-dignidade/prensa',
    namespaceKeyLiteral: 'press',
    schema: PrensaPageI18nSchema,
    loadLocalSiloAction: loadLocalPrensaSiloAction,
    resolveInMemoryFallbackAction: ResolvePrensaPageInMemoryFallback,
  });
