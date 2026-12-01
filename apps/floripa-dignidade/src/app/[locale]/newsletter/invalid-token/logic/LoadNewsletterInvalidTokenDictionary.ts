/**
 * @file apps/floripa-dignidade/src/app/[locale]/newsletter/invalid-token/logic/LoadNewsletterInvalidTokenDictionary.ts
 * @section Newsletter Invalid Token Logic - Resilient Dictionary Loader
 * @description Cargador resiliente de diccionarios para `/[locale]/newsletter/invalid-token`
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
  type INewsletterInvalidTokenI18n,
  NewsletterInvalidTokenI18nSchema,
} from '../i18n/schemas/InvalidToken.i18n.schema';
import { ResolveNewsletterInvalidTokenInMemoryFallback } from './NewsletterInvalidTokenFallbackDictionaries';

const loadLocalInvalidTokenSiloAction = async (localeIdentifier: string): Promise<unknown> => {
  switch (localeIdentifier) {
    case 'es-ES':
      return await import('../i18n/es-ES/invalidToken.json');
    case 'en-US':
      return await import('../i18n/en-US/invalidToken.json');
    case 'pt-BR':
    default:
      return await import('../i18n/pt-BR/invalidToken.json');
  }
};

/**
 * Carga y valida el diccionario localizado para `/[locale]/newsletter/invalid-token`.
 */
export const LoadNewsletterInvalidTokenDictionary = async (
  localeIdentifier: string,
): Promise<INewsletterInvalidTokenI18n> =>
  await LoadResilientNamespace({
    requestedLocaleLiteral: localeIdentifier,
    moduleIdentifierLiteral: 'NEWSLETTER_INVALID_TOKEN_LOADER',
    weaverModuleKeyLiteral: 'apps/floripa-dignidade/newsletter/invalid-token',
    namespaceKeyLiteral: 'invalidToken',
    schema: NewsletterInvalidTokenI18nSchema,
    loadLocalSiloAction: loadLocalInvalidTokenSiloAction,
    resolveInMemoryFallbackAction: ResolveNewsletterInvalidTokenInMemoryFallback,
  });
