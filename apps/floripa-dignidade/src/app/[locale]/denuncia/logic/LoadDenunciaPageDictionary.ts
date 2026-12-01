/**
 * @file apps/floripa-dignidade/src/app/[locale]/denuncia/logic/LoadDenunciaPageDictionary.ts
 * @section Citizen Reporting Logic - Resilient Dictionary Loader
 * @description Cargador resiliente de diccionarios para `/[locale]/denuncia` sobre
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
  DenunciaPageI18nSchema,
  type IDenunciaPageI18n,
} from '../i18n/schemas/DenunciaPage.i18n.schema';
import { ResolveDenunciaPageInMemoryFallback } from './DenunciaPageFallbackDictionaries';

const loadLocalDenunciaSiloAction = async (localeIdentifier: string): Promise<unknown> => {
  switch (localeIdentifier) {
    case 'es-ES':
      return await import('../i18n/es-ES/denuncia.json');
    case 'en-US':
      return await import('../i18n/en-US/denuncia.json');
    case 'pt-BR':
    default:
      return await import('../i18n/pt-BR/denuncia.json');
  }
};

/**
 * Carga y valida el diccionario localizado para `/[locale]/denuncia`.
 */
export const LoadDenunciaPageDictionary = async (
  localeIdentifier: string,
): Promise<IDenunciaPageI18n> =>
  await LoadResilientNamespace({
    requestedLocaleLiteral: localeIdentifier,
    moduleIdentifierLiteral: 'DENUNCIA_DICTIONARY_LOADER',
    weaverModuleKeyLiteral: 'apps/floripa-dignidade/denuncia',
    namespaceKeyLiteral: 'denuncia',
    schema: DenunciaPageI18nSchema,
    loadLocalSiloAction: loadLocalDenunciaSiloAction,
    resolveInMemoryFallbackAction: ResolveDenunciaPageInMemoryFallback,
  });
