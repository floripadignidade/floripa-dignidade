/**
 * @file apps/floripa-dignidade/src/app/[locale]/logic/LoadFrontpageDictionaries.ts
 * @section Frontpage Logic - Resilient Dictionary Loader
 * @description Orquestador de carga paralela para los diccionarios de portada y
 * formulario de boletín ciudadano sobre la factoría unificada `LoadResilientNamespace`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179 e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  type INewsletterSubscriptionFormI18n,
  NewsletterSubscriptionFormI18nSchema,
} from '@floripa-dignidade/shared-ui-contracts';

import { FrontpageI18nSchema, type IFrontpageI18n } from '../schemas/FrontpageI18n.schema';
import { LoadResilientNamespace } from './CreateResilientDictionaryLoader';
import { ResolveFrontpageInMemoryFallback } from './FrontpageFallbackDictionaries';

export interface IFrontpageDictionariesBundle {
  readonly localizedContent: IFrontpageI18n;
  readonly newsletterUi: INewsletterSubscriptionFormI18n;
}

const loadLocalFrontpageSiloAction = async (localeIdentifier: string): Promise<unknown> => {
  switch (localeIdentifier) {
    case 'es-ES':
      return await import('../i18n/es-ES/frontpage.json');
    case 'en-US':
      return await import('../i18n/en-US/frontpage.json');
    case 'pt-BR':
    default:
      return await import('../i18n/pt-BR/frontpage.json');
  }
};

/**
 * Carga y valida en paralelo los diccionarios de portada y formulario Newsletter.
 */
export const LoadFrontpageDictionaries = async (
  localeIdentifier: string,
): Promise<IFrontpageDictionariesBundle> => {
  const [localizedContent, newsletterUi] = await Promise.all([
    LoadResilientNamespace({
      requestedLocaleLiteral: localeIdentifier,
      moduleIdentifierLiteral: 'FRONTPAGE_DICTIONARY_LOADER',
      weaverModuleKeyLiteral: 'apps/floripa-dignidade',
      namespaceKeyLiteral: 'frontpage',
      schema: FrontpageI18nSchema,
      loadLocalSiloAction: loadLocalFrontpageSiloAction,
      resolveInMemoryFallbackAction: (candidateLocale) =>
        ResolveFrontpageInMemoryFallback(candidateLocale).localizedContent,
    }),
    LoadResilientNamespace({
      requestedLocaleLiteral: localeIdentifier,
      moduleIdentifierLiteral: 'FRONTPAGE_NEWSLETTER_FORM_LOADER',
      weaverModuleKeyLiteral: 'shared/ui-contracts',
      namespaceKeyLiteral: 'newsletterForm',
      schema: NewsletterSubscriptionFormI18nSchema,
      loadLocalSiloAction: async (candidateLocale) =>
        ResolveFrontpageInMemoryFallback(candidateLocale).newsletterUi,
      resolveInMemoryFallbackAction: (candidateLocale) =>
        ResolveFrontpageInMemoryFallback(candidateLocale).newsletterUi,
    }),
  ]);

  return Object.freeze({ localizedContent, newsletterUi });
};
