/**
 * @file apps/floripa-dignidade/src/app/[locale]/_shared/dashboards/logic/BuildRoleDashboardMetadata.ts
 * @section Role Dashboards Logic - Private SEO Metadata Builder (Atom)
 * @description Construye metadatos localizados con `robots: noindex, nofollow, nocache`
 * para proteger vistas privadas especializadas por rol contra indexación.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Security Hardening).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179 e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { Metadata } from 'next';

import { DEFAULT_LOCALE_IDENTIFIER, SupportedLocaleSchema } from '@floripa-dignidade/contracts';

import type { TRoleDashboardTierKeyLiteral } from '../i18n/schemas/RoleDashboards.i18n.schema';
import { LoadRoleDashboardsDictionary } from './LoadRoleDashboardsDictionary';

/**
 * Genera metadatos privados (`noindex`) para cualquier panel especializado por rol.
 */
export const BuildRoleDashboardMetadata = async (
  requestedLocaleCandidate: string,
  tierKeyLiteral: TRoleDashboardTierKeyLiteral,
): Promise<Metadata> => {
  const localeValidationResult = SupportedLocaleSchema.safeParse(requestedLocaleCandidate);
  const validatedLocaleLiteral = localeValidationResult.success
    ? localeValidationResult.data
    : DEFAULT_LOCALE_IDENTIFIER;

  const dictionarySnapshot = await LoadRoleDashboardsDictionary(validatedLocaleLiteral);
  const tierMetadata = dictionarySnapshot.tiers[tierKeyLiteral];

  return {
    title: `${tierMetadata.seoTitleLiteral} | Floripa Dignidade`,
    description: tierMetadata.seoDescriptionLiteral,
    robots: {
      index: false,
      follow: false,
      nocache: true,
    },
  };
};
