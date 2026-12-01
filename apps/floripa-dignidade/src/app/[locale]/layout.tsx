/**
 * @file apps/floripa-dignidade/src/app/[locale]/layout.tsx
 * @section Application Shell - Localized Master Layout
 * @description Layout principal de rutas localizadas `/[locale]`. Genera rutas estáticas
 * desde `SUPPORTED_LOCALE_CODES_COLLECTION`, carga `LoadNavigationHeaderDictionary` y
 * ensambla `GlobalMainNavigationHeader` + `{children}` + `GlobalPortalFooter`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179 e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { ReactNode } from 'react';

import {
  DEFAULT_LOCALE_IDENTIFIER,
  SUPPORTED_LOCALE_CODES_COLLECTION,
  SupportedLocaleSchema,
} from '@floripa-dignidade/contracts';
import { GlobalMainNavigationHeader } from '@floripa-dignidade/shared-ui-foundry';

import { GlobalPortalFooter } from './components/GlobalPortalFooter';
import { LoadNavigationHeaderDictionary } from './logic/LoadNavigationHeaderDictionary';

export const generateStaticParams = () => {
  return SUPPORTED_LOCALE_CODES_COLLECTION.map((supportedLocaleCodeLiteral) => ({
    locale: supportedLocaleCodeLiteral,
  }));
};

interface ILocalizedLayoutProperties {
  readonly children: ReactNode;
  readonly params: Promise<{ readonly locale: string }>;
}

/**
 * Envuelve cada página localizada con encabezado de navegación y pie de página institucional.
 */
export default async function LocalizedLayout({ children, params }: ILocalizedLayoutProperties) {
  const { locale: requestedLocaleCandidate } = await params;

  const localeValidationResult = SupportedLocaleSchema.safeParse(requestedLocaleCandidate);
  const validatedLocaleLiteral = localeValidationResult.success
    ? localeValidationResult.data
    : DEFAULT_LOCALE_IDENTIFIER;

  const headerPropertiesSnapshot = await LoadNavigationHeaderDictionary(validatedLocaleLiteral);

  return (
    <div className="flex min-h-screen flex-col">
      <GlobalMainNavigationHeader {...headerPropertiesSnapshot} />
      <main className="flex-1">{children}</main>
      <GlobalPortalFooter activeLocaleIdentifier={validatedLocaleLiteral} />
    </div>
  );
}
