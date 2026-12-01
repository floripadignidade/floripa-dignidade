/**
 * @file apps/floripa-dignidade/src/app/[locale]/transparencia/logic/LoadTransparencyPageDictionary.ts
 * @section Transparency Gazette Logic - Resilient Dictionary Loader
 * @description Cargador resiliente de diccionarios para `/[locale]/transparencia` sobre
 * `LoadResilientNamespace` con imports estáticos compatibles con Turbopack.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179 e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { LoadResilientNamespace } from '../../logic/CreateResilientDictionaryLoader';
import {
  type ITransparencyPageI18n,
  TransparencyPageI18nSchema,
} from '../i18n/schemas/TransparencyPage.i18n.schema';
import { ResolveTransparencyPageInMemoryFallback } from './TransparencyPageFallbackDictionaries';

const loadLocalTransparencySiloAction = async (localeIdentifier: string): Promise<unknown> => {
  switch (localeIdentifier) {
    case 'es-ES':
      return await import('../i18n/es-ES/transparency.json');
    case 'en-US':
      return await import('../i18n/en-US/transparency.json');
    case 'pt-BR':
    default:
      return await import('../i18n/pt-BR/transparency.json');
  }
};

/**
 * Carga y valida el diccionario localizado para `/[locale]/transparencia`.
 */
export const LoadTransparencyPageDictionary = async (
  localeIdentifier: string,
): Promise<ITransparencyPageI18n> =>
  await LoadResilientNamespace({
    requestedLocaleLiteral: localeIdentifier,
    moduleIdentifierLiteral: 'TRANSPARENCY_DICTIONARY_LOADER',
    weaverModuleKeyLiteral: 'apps/floripa-dignidade/transparencia',
    namespaceKeyLiteral: 'transparency',
    schema: TransparencyPageI18nSchema,
    loadLocalSiloAction: loadLocalTransparencySiloAction,
    resolveInMemoryFallbackAction: ResolveTransparencyPageInMemoryFallback,
  });
