/**
 * @file apps/floripa-dignidade/src/app/[locale]/identidad/logic/LoadIdentityPageDictionary.ts
 * @section Institutional Identity - Resilient Dictionary Loader
 * @description Cargador resiliente de diccionarios para `/[locale]/identidad` sobre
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
  IdentityPageI18nSchema,
  type IIdentityPageI18n,
} from '../i18n/schemas/IdentityPage.i18n.schema';
import { ResolveIdentityPageInMemoryFallback } from './IdentityPageFallbackDictionaries';

const loadLocalIdentitySiloAction = async (localeIdentifier: string): Promise<unknown> => {
  switch (localeIdentifier) {
    case 'es-ES':
      return await import('../i18n/es-ES/identity.json');
    case 'en-US':
      return await import('../i18n/en-US/identity.json');
    case 'pt-BR':
    default:
      return await import('../i18n/pt-BR/identity.json');
  }
};

/**
 * Carga y valida el diccionario localizado para `/[locale]/identidad`.
 */
export const LoadIdentityPageDictionary = async (
  localeIdentifier: string,
): Promise<IIdentityPageI18n> =>
  await LoadResilientNamespace({
    requestedLocaleLiteral: localeIdentifier,
    moduleIdentifierLiteral: 'IDENTITY_DICTIONARY_LOADER',
    weaverModuleKeyLiteral: 'apps/floripa-dignidade/identidad',
    namespaceKeyLiteral: 'identity',
    schema: IdentityPageI18nSchema,
    loadLocalSiloAction: loadLocalIdentitySiloAction,
    resolveInMemoryFallbackAction: ResolveIdentityPageInMemoryFallback,
  });
