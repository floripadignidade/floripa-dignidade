/**
 * @file apps/floripa-dignidade/src/app/sitemap.ts
 * @section Technical SEO - Dynamic Multi-Locale Sitemap Generator
 * @description Genera `/sitemap.xml` dinámico por cada código BCP 47 activo en
 * `@floripa-dignidade/contracts`, con alternativas `hreflang` para indexación ciudadana.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: Sitemaps XML 0.9, BCP 47 (RFC 5646), ISO/IEC 11179 e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { MetadataRoute } from 'next';

import {
  DEFAULT_LOCALE_IDENTIFIER,
  SUPPORTED_LOCALE_CODES_COLLECTION,
} from '@floripa-dignidade/contracts';
import { GatherEnvironmentMetadata } from '@floripa-dignidade/environment-validator';

interface ISitemapRouteDefinition {
  readonly segmentLiteral: string;
  readonly changeFrequencyLiteral: 'daily' | 'weekly' | 'monthly';
  readonly priorityNumeric: number;
}

const PUBLIC_SITEMAP_ROUTES_COLLECTION: readonly ISitemapRouteDefinition[] = Object.freeze([
  { segmentLiteral: '', changeFrequencyLiteral: 'daily', priorityNumeric: 1.0 },
  { segmentLiteral: '/transparencia', changeFrequencyLiteral: 'daily', priorityNumeric: 0.95 },
  {
    segmentLiteral: '/observatorio/gastos-publicos',
    changeFrequencyLiteral: 'daily',
    priorityNumeric: 0.95,
  },
  { segmentLiteral: '/prensa', changeFrequencyLiteral: 'daily', priorityNumeric: 0.9 },
  { segmentLiteral: '/denuncia', changeFrequencyLiteral: 'weekly', priorityNumeric: 0.9 },
  { segmentLiteral: '/identidad', changeFrequencyLiteral: 'monthly', priorityNumeric: 0.8 },
]);

const resolveCanonicalSiteBaseUrlLiteral = (): string => {
  const environmentMetadata = GatherEnvironmentMetadata();
  const configuredSiteUrlLiteral = environmentMetadata['NEXT_PUBLIC_SITE_URL']?.trim();
  if (configuredSiteUrlLiteral && /^https?:\/\//i.test(configuredSiteUrlLiteral)) {
    return configuredSiteUrlLiteral.replace(/\/+$/, '');
  }

  return 'https://floripa-dignidade.org';
};

/**
 * Emite el mapa del sitio multi-idioma consolidando rutas públicas reales del portal.
 *
 * @returns {MetadataRoute.Sitemap} Colección indexable para `/sitemap.xml`.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const siteBaseUrlLiteral = resolveCanonicalSiteBaseUrlLiteral();
  const lastModifiedDate = new Date();
  const sitemapEntriesCollection: MetadataRoute.Sitemap = [];

  for (const routeDefinition of PUBLIC_SITEMAP_ROUTES_COLLECTION) {
    const alternateLanguagesMapping: Record<string, string> = {};
    for (const localeCodeLiteral of SUPPORTED_LOCALE_CODES_COLLECTION) {
      alternateLanguagesMapping[localeCodeLiteral] =
        `${siteBaseUrlLiteral}/${localeCodeLiteral}${routeDefinition.segmentLiteral}`;
    }
    alternateLanguagesMapping['x-default'] =
      `${siteBaseUrlLiteral}/${DEFAULT_LOCALE_IDENTIFIER}${routeDefinition.segmentLiteral}`;

    for (const localeCodeLiteral of SUPPORTED_LOCALE_CODES_COLLECTION) {
      sitemapEntriesCollection.push({
        url: `${siteBaseUrlLiteral}/${localeCodeLiteral}${routeDefinition.segmentLiteral}`,
        lastModified: lastModifiedDate,
        changeFrequency: routeDefinition.changeFrequencyLiteral,
        priority: routeDefinition.priorityNumeric,
        alternates: {
          languages: alternateLanguagesMapping,
        },
      });
    }
  }

  return sitemapEntriesCollection;
}
