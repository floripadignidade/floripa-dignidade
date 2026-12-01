/**
 * @file apps/floripa-dignidade/src/app/[locale]/prensa/logic/BuildPrensaPageMetadata.ts
 * @section Press & Voice Logic - Dynamic SEO & Hreflang Metadata Builder (Atom)
 * @description Construye dinámicamente los metadatos SEO, enlace canónico, OpenGraph
 * y etiquetas `hreflang` para `/[locale]/prensa` desde el catálogo único BCP 47.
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

import { LoadPrensaPageDictionary } from './LoadPrensaPageDictionary';

const PRENSA_ROUTE_SEGMENT_LITERAL = 'prensa';

/**
 * Genera metadatos SEO localizados y mapa dinámico `hreflang` para `/[locale]/prensa`.
 *
 * @param rawLocaleIdentifierLiteral - Segmento `[locale]` recibido en la ruta.
 * @returns {Promise<Metadata>} Metadatos Next.js 16 validados y localizados.
 */
export const BuildPrensaPageMetadata = async (
  rawLocaleIdentifierLiteral: string,
): Promise<Metadata> => {
  const localeValidationResult = SupportedLocaleSchema.safeParse(rawLocaleIdentifierLiteral);
  const resolvedLocaleLiteral = localeValidationResult.success
    ? localeValidationResult.data
    : DEFAULT_LOCALE_IDENTIFIER;

  const dictionarySnapshot = await LoadPrensaPageDictionary(resolvedLocaleLiteral);

  const alternateLanguagesMapping: Record<string, string> = {};
  for (const activeLocaleCodeLiteral of SUPPORTED_LOCALE_CODES_COLLECTION) {
    alternateLanguagesMapping[activeLocaleCodeLiteral] =
      `/${activeLocaleCodeLiteral}/${PRENSA_ROUTE_SEGMENT_LITERAL}`;
  }
  alternateLanguagesMapping['x-default'] =
    `/${DEFAULT_LOCALE_IDENTIFIER}/${PRENSA_ROUTE_SEGMENT_LITERAL}`;

  const localizedTitleLiteral = `${dictionarySnapshot.metadata.pageTitleLiteral} | Floripa Dignidade`;
  const localizedDescriptionLiteral = dictionarySnapshot.metadata.pageDescriptionLiteral;

  return {
    title: localizedTitleLiteral,
    description: localizedDescriptionLiteral,
    alternates: {
      canonical: `/${resolvedLocaleLiteral}/${PRENSA_ROUTE_SEGMENT_LITERAL}`,
      languages: alternateLanguagesMapping,
    },
    openGraph: {
      title: localizedTitleLiteral,
      description: localizedDescriptionLiteral,
      locale: resolvedLocaleLiteral.replace(/-/g, '_'),
      type: 'website',
    },
  };
};
