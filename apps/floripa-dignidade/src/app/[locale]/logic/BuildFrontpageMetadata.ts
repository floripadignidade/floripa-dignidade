/**
 * @file apps/floripa-dignidade/src/app/[locale]/logic/BuildFrontpageMetadata.ts
 * @section Frontpage Logic - Dynamic SEO & Hreflang Metadata Builder (Atom)
 * @description Construye metadatos SEO, enlace canónico, OpenGraph (`locale` normalizado)
 * y mapa `hreflang` para cualquier código BCP 47 habilitado desde `@floripa-dignidade/contracts`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179 e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { Metadata } from 'next';

import {
  DEFAULT_LOCALE_IDENTIFIER,
  SUPPORTED_LOCALE_CODES_COLLECTION,
  SupportedLocaleSchema,
} from '@floripa-dignidade/contracts';

import { LoadFrontpageDictionaries } from './LoadFrontpageDictionaries';

/**
 * Genera metadatos SEO localizados y mapa dinámico `hreflang` para la portada principal.
 */
export const BuildFrontpageMetadata = async (
  rawLocaleIdentifierLiteral: string,
): Promise<Metadata> => {
  const localeValidationResult = SupportedLocaleSchema.safeParse(rawLocaleIdentifierLiteral);
  const resolvedLocaleLiteral = localeValidationResult.success
    ? localeValidationResult.data
    : DEFAULT_LOCALE_IDENTIFIER;

  const { localizedContent } = await LoadFrontpageDictionaries(resolvedLocaleLiteral);

  const alternateLanguagesMapping: Record<string, string> = {};
  for (const activeLocaleCodeLiteral of SUPPORTED_LOCALE_CODES_COLLECTION) {
    alternateLanguagesMapping[activeLocaleCodeLiteral] = `/${activeLocaleCodeLiteral}`;
  }
  alternateLanguagesMapping['x-default'] = `/${DEFAULT_LOCALE_IDENTIFIER}`;

  const localizedTitleLiteral = `${localizedContent.hero.headlineMainLiteral} ${localizedContent.hero.headlineAccentLiteral}`;

  return {
    title: localizedTitleLiteral,
    description: localizedContent.hero.descriptionLiteral,
    alternates: {
      canonical: `/${resolvedLocaleLiteral}`,
      languages: alternateLanguagesMapping,
    },
    openGraph: {
      title: localizedTitleLiteral,
      description: localizedContent.hero.descriptionLiteral,
      locale: resolvedLocaleLiteral.replace(/-/g, '_'),
      type: 'website',
    },
  };
};
