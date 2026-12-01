/**
 * @file apps/floripa-dignidade/src/app/[locale]/error/logic/LoadErrorPageDictionary.ts
 * @section Contingency Logic - Resilient Error Dictionary Loader
 * @description Cargador resiliente de diccionarios para `/[locale]/error` sobre
 * `LoadResilientNamespace` con imports estáticos compatibles con Turbopack.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179 e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { LoadResilientNamespace } from '../../logic/CreateResilientDictionaryLoader';
import { ErrorPageI18nSchema, type IErrorPageI18n } from '../i18n/schemas/ErrorPage.i18n.schema';
import { ResolveErrorPageInMemoryFallback } from './ErrorPageFallbackDictionaries';

const loadLocalErrorSiloAction = async (localeIdentifier: string): Promise<unknown> => {
  switch (localeIdentifier) {
    case 'es-ES':
      return await import('../i18n/es-ES/error.json');
    case 'en-US':
      return await import('../i18n/en-US/error.json');
    case 'pt-BR':
    default:
      return await import('../i18n/pt-BR/error.json');
  }
};

/**
 * Carga y valida el diccionario localizado para `/[locale]/error`.
 */
export const LoadErrorPageDictionary = async (localeIdentifier: string): Promise<IErrorPageI18n> =>
  await LoadResilientNamespace({
    requestedLocaleLiteral: localeIdentifier,
    moduleIdentifierLiteral: 'ERROR_PAGE_DICTIONARY_LOADER',
    weaverModuleKeyLiteral: 'apps/floripa-dignidade/error',
    namespaceKeyLiteral: 'error',
    schema: ErrorPageI18nSchema,
    loadLocalSiloAction: loadLocalErrorSiloAction,
    resolveInMemoryFallbackAction: ResolveErrorPageInMemoryFallback,
  });
