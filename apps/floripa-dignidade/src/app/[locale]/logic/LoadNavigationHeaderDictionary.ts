/**
 * @file apps/floripa-dignidade/src/app/[locale]/logic/LoadNavigationHeaderDictionary.ts
 * @section Layout Logic - Resilient Header Dictionary Loader
 * @description Resuelve el diccionario de navegación (`shared/ui-contracts -> header`)
 * mediante `LoadResilientNamespace` con respaldo inmutable en memoria y ensambla
 * `IMainNavigationHeaderProperties`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179 e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { DEFAULT_LOCALE_IDENTIFIER, SupportedLocaleSchema } from '@floripa-dignidade/contracts';
import {
  type IMainNavigationHeaderI18n,
  type IMainNavigationHeaderProperties,
  MainNavigationHeaderI18nSchema,
} from '@floripa-dignidade/shared-ui-contracts';

import { LoadResilientNamespace } from './CreateResilientDictionaryLoader';

const DEFAULT_PORTUGUESE_HEADER_DICTIONARY: IMainNavigationHeaderI18n =
  MainNavigationHeaderI18nSchema.parse({
    navigationPaths: {
      identity: 'Identidade',
      transparency: 'Transparência',
      press: 'Imprensa & Voz',
      complaint: 'Denúncia Cívica',
    },
    actions: {
      donateCallToAction: 'Apoiar Causa',
      searchPlaceholder: 'Buscar no observatório...',
      mobileMenuToggle: 'Alternar menu',
      reportEmergencyLabel: 'Denúncia Urgente',
      authModalTriggerLabel: 'Entrar / Unir-se',
    },
  });

const HEADER_FALLBACK_BY_LANGUAGE_MAP: ReadonlyMap<string, IMainNavigationHeaderI18n> = new Map<
  string,
  IMainNavigationHeaderI18n
>([
  ['pt', DEFAULT_PORTUGUESE_HEADER_DICTIONARY],
  [
    'es',
    MainNavigationHeaderI18nSchema.parse({
      navigationPaths: {
        identity: 'Identidad',
        transparency: 'Transparencia',
        press: 'Prensa y Voz',
        complaint: 'Denuncia Cívica',
      },
      actions: {
        donateCallToAction: 'Apoyar Causa',
        searchPlaceholder: 'Buscar en el observatorio...',
        mobileMenuToggle: 'Alternar menú',
        reportEmergencyLabel: 'Denuncia Urgente',
        authModalTriggerLabel: 'Acceder / Unirse',
      },
    }),
  ],
  [
    'en',
    MainNavigationHeaderI18nSchema.parse({
      navigationPaths: {
        identity: 'Identity',
        transparency: 'Transparency',
        press: 'Press & Voice',
        complaint: 'Citizen Report',
      },
      actions: {
        donateCallToAction: 'Support Cause',
        searchPlaceholder: 'Search observatory...',
        mobileMenuToggle: 'Toggle menu',
        reportEmergencyLabel: 'Urgent Report',
        authModalTriggerLabel: 'Sign In / Join',
      },
    }),
  ],
]);

const resolveHeaderInMemoryFallback = (localeIdentifier: string): IMainNavigationHeaderI18n => {
  const baseLanguageLiteral = localeIdentifier.split('-')[0]?.toLowerCase() ?? 'pt';
  return (
    HEADER_FALLBACK_BY_LANGUAGE_MAP.get(baseLanguageLiteral) ?? DEFAULT_PORTUGUESE_HEADER_DICTIONARY
  );
};

/**
 * Carga el contrato completo de propiedades para `GlobalMainNavigationHeader`.
 */
export const LoadNavigationHeaderDictionary = async (
  localeIdentifier: string,
): Promise<IMainNavigationHeaderProperties> => {
  const localeValidation = SupportedLocaleSchema.safeParse(localeIdentifier);
  const validatedLocaleLiteral = localeValidation.success
    ? localeValidation.data
    : DEFAULT_LOCALE_IDENTIFIER;

  const navigationDictionary = await LoadResilientNamespace({
    requestedLocaleLiteral: validatedLocaleLiteral,
    moduleIdentifierLiteral: 'NAVIGATION_HEADER_DICTIONARY_LOADER',
    weaverModuleKeyLiteral: 'shared/ui-contracts',
    namespaceKeyLiteral: 'header',
    schema: MainNavigationHeaderI18nSchema,
    loadLocalSiloAction: async (candidateLocale) => resolveHeaderInMemoryFallback(candidateLocale),
    resolveInMemoryFallbackAction: resolveHeaderInMemoryFallback,
  });

  return Object.freeze({
    activeLocaleIdentifier: validatedLocaleLiteral,
    brandLogo: Object.freeze({
      imageWidthPixelQuantity: 180,
      imageHeightPixelQuantity: 60,
      isNavigationLinkEnabledBoolean: true,
      isPolymorphicBoolean: false,
      visualVariantLiteral: 'STANDARD' as const,
      labels: Object.freeze({
        logoAlternativeTextLiteral: 'Floripa Dignidade',
        navigationAriaLabelLiteral: 'Floripa Dignidade',
      }),
    }),
    navigationDictionary,
  });
};
