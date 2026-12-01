/**
 * @file apps/floripa-dignidade/src/app/[locale]/observatorio/gastos-publicos/logic/BuildObservatoryMetadata.ts
 * @section Observatory Logic - Dynamic SEO & Hreflang Metadata Builder (Atom)
 * @description Construye metadatos SEO, enlace canónico, OpenGraph y etiquetas `hreflang`
 * localizadas desde el diccionario validado del Observatorio y el catálogo SSOT BCP 47.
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

import { LoadObservatoryDictionary } from './LoadObservatoryDictionary';

const OBSERVATORY_ROUTE_SEGMENT_LITERAL = 'observatorio/gastos-publicos';

/**
 * Genera metadatos SEO localizados y mapa dinámico `hreflang` para el Observatorio.
 */
export const BuildObservatoryMetadata = async (
  rawLocaleIdentifierLiteral: string,
): Promise<Metadata> => {
  const localeValidationResult = SupportedLocaleSchema.safeParse(rawLocaleIdentifierLiteral);
  const resolvedLocaleLiteral = localeValidationResult.success
    ? localeValidationResult.data
    : DEFAULT_LOCALE_IDENTIFIER;

  const dictionarySnapshot = await LoadObservatoryDictionary(resolvedLocaleLiteral);

  const alternateLanguagesMapping: Record<string, string> = {};
  for (const activeLocaleCodeLiteral of SUPPORTED_LOCALE_CODES_COLLECTION) {
    alternateLanguagesMapping[activeLocaleCodeLiteral] =
      `/${activeLocaleCodeLiteral}/${OBSERVATORY_ROUTE_SEGMENT_LITERAL}`;
  }
  alternateLanguagesMapping['x-default'] =
    `/${DEFAULT_LOCALE_IDENTIFIER}/${OBSERVATORY_ROUTE_SEGMENT_LITERAL}`;

  const localizedTitleLiteral = `${dictionarySnapshot.metadata.pageTitleLiteral} | Floripa Dignidade`;
  const localizedDescriptionLiteral = dictionarySnapshot.metadata.pageDescriptionLiteral;

  return {
    title: localizedTitleLiteral,
    description: localizedDescriptionLiteral,
    alternates: {
      canonical: `/${resolvedLocaleLiteral}/${OBSERVATORY_ROUTE_SEGMENT_LITERAL}`,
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
