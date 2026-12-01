/**
 * @file apps/floripa-dignidade/src/app/[locale]/unauthorized/logic/LoadUnauthorizedPageDictionary.ts
 * @section Security Contingency Logic - Resilient Dictionary Loader
 * @description Cargador resiliente de diccionarios para `/[locale]/unauthorized` sobre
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
  type IUnauthorizedPageI18n,
  UnauthorizedPageI18nSchema,
} from '../i18n/schemas/UnauthorizedPage.i18n.schema';
import { ResolveUnauthorizedPageInMemoryFallback } from './UnauthorizedPageFallbackDictionaries';

const loadLocalUnauthorizedSiloAction = async (localeIdentifier: string): Promise<unknown> => {
  switch (localeIdentifier) {
    case 'es-ES':
      return await import('../i18n/es-ES/unauthorized.json');
    case 'en-US':
      return await import('../i18n/en-US/unauthorized.json');
    case 'pt-BR':
    default:
      return await import('../i18n/pt-BR/unauthorized.json');
  }
};

/**
 * Carga y valida el diccionario localizado para `/[locale]/unauthorized`.
 */
export const LoadUnauthorizedPageDictionary = async (
  localeIdentifier: string,
): Promise<IUnauthorizedPageI18n> =>
  await LoadResilientNamespace({
    requestedLocaleLiteral: localeIdentifier,
    moduleIdentifierLiteral: 'UNAUTHORIZED_DICTIONARY_LOADER',
    weaverModuleKeyLiteral: 'apps/floripa-dignidade/unauthorized',
    namespaceKeyLiteral: 'unauthorized',
    schema: UnauthorizedPageI18nSchema,
    loadLocalSiloAction: loadLocalUnauthorizedSiloAction,
    resolveInMemoryFallbackAction: ResolveUnauthorizedPageInMemoryFallback,
  });
