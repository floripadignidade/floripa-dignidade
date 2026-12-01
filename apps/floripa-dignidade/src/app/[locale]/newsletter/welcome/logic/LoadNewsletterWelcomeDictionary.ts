/**
 * @file apps/floripa-dignidade/src/app/[locale]/newsletter/welcome/logic/LoadNewsletterWelcomeDictionary.ts
 * @section Newsletter Welcome Logic - Resilient Dictionary Loader
 * @description Cargador resiliente de diccionarios para `/[locale]/newsletter/welcome`
 * sobre `LoadResilientNamespace` con imports estáticos compatibles con Turbopack.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179 e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { LoadResilientNamespace } from '../../../logic/CreateResilientDictionaryLoader';
import {
  type INewsletterWelcomeI18n,
  NewsletterWelcomeI18nSchema,
} from '../schemas/NewsletterWelcomeI18n.schema';
import { ResolveNewsletterWelcomeInMemoryFallback } from './NewsletterWelcomeFallbackDictionaries';

const loadLocalWelcomeSiloAction = async (localeIdentifier: string): Promise<unknown> => {
  switch (localeIdentifier) {
    case 'es-ES':
      return await import('../i18n/es-ES.json');
    case 'en-US':
      return await import('../i18n/en-US.json');
    case 'pt-BR':
    default:
      return await import('../i18n/pt-BR.json');
  }
};

/**
 * Carga y valida el diccionario localizado para `/[locale]/newsletter/welcome`.
 */
export const LoadNewsletterWelcomeDictionary = async (
  localeIdentifier: string,
): Promise<INewsletterWelcomeI18n> =>
  await LoadResilientNamespace({
    requestedLocaleLiteral: localeIdentifier,
    moduleIdentifierLiteral: 'NEWSLETTER_WELCOME_DICTIONARY_LOADER',
    weaverModuleKeyLiteral: 'apps/floripa-dignidade/newsletter/welcome',
    namespaceKeyLiteral: 'default',
    schema: NewsletterWelcomeI18nSchema,
    loadLocalSiloAction: loadLocalWelcomeSiloAction,
    resolveInMemoryFallbackAction: ResolveNewsletterWelcomeInMemoryFallback,
  });
