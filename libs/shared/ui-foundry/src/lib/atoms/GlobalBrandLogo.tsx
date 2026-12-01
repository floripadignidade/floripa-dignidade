'use client';

/**
 * @file libs/shared/ui-foundry/src/lib/atoms/GlobalBrandLogo.tsx
 * @section Shared UI Foundry - Global Brand Logo (Atom)
 * @description Identidad visual institucional con optimización LCP (`priority`),
 * enlace localizado BCP 47 (`typedRoutes: true`) y telemetría SRE de navegación.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179, ISO/IEC 25010, ADR 0029, ADR 0030, W3C WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import React, { useCallback, useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import {
  GlobalBrandLogoPropertiesSchema,
  type IGlobalBrandLogoProperties,
} from '@floripa-dignidade/shared-ui-contracts';
import { GlobalStyleClassMerger } from '@floripa-dignidade/shared-utility';
import {
  EmitTelemetrySignal,
  GenerateCorrelationIdentifier,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
} from '@floripa-dignidade/telemetry';

import { ResolveLocalizedNavigationPath } from '../organisms/navigation-header/logic/ResolveLocalizedNavigationPath';

const VARIANT_ASSETS_MAPPING: Readonly<Record<'STANDARD' | 'MONOCHROME_WHITE', string>> =
  Object.freeze({
    STANDARD: '/brand/floripa-dignidade-logo-color.png',
    MONOCHROME_WHITE: '/brand/floripa-dignidade-logo-white.png',
  });

const ATOM_MODULE_IDENTIFIER: ModuleIdentifier =
  ModuleIdentifierSchema.parse('GLOBAL_BRAND_LOGO_ATOM');

const HOME_NAVIGATION_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'BRAND_HOME_NAVIGATION_TRIGGERED',
);

/**
 * Renderiza el logotipo institucional validado por contrato y enlazado al inicio localizado.
 *
 * @param rawPropertiesSnapshot - Propiedades de dimensiones, variante cromática y accesibilidad.
 * @returns {React.ReactElement} Logotipo institucional accesible y optimizado para LCP.
 */
export const GlobalBrandLogo: React.FC<IGlobalBrandLogoProperties> = (rawPropertiesSnapshot) => {
  const currentPathnameLiteral = usePathname();
  const {
    imageWidthPixelQuantity,
    imageHeightPixelQuantity,
    isNavigationLinkEnabledBoolean,
    labels,
    visualVariantLiteral,
    externalClassName,
    forensicTestIdentifier,
    accessibilityConfiguration,
  } = rawPropertiesSnapshot;

  const validatedPropertiesSnapshot = useMemo(
    () =>
      GlobalBrandLogoPropertiesSchema.parse({
        imageWidthPixelQuantity,
        imageHeightPixelQuantity,
        isNavigationLinkEnabledBoolean,
        labels,
        visualVariantLiteral,
        externalClassName,
        forensicTestIdentifier,
        accessibilityConfiguration,
      }),
    [
      imageWidthPixelQuantity,
      imageHeightPixelQuantity,
      isNavigationLinkEnabledBoolean,
      labels,
      visualVariantLiteral,
      externalClassName,
      forensicTestIdentifier,
      accessibilityConfiguration,
    ],
  );

  const localizedHomePathnameLiteral = useMemo(
    () => ResolveLocalizedNavigationPath('/', currentPathnameLiteral),
    [currentPathnameLiteral],
  );

  const handleLogoInteractionAction = useCallback((): void => {
    void EmitTelemetrySignal({
      occurrenceTimestampISO: new Date().toISOString(),
      severityLevelLiteral: 'INFO',
      moduleIdentifierLiteral: ATOM_MODULE_IDENTIFIER,
      operationCodeLiteral: HOME_NAVIGATION_OPERATION_CODE,
      correlationIdentifier: GenerateCorrelationIdentifier(),
      messageContentLiteral: 'Navegación institucional hacia inicio localizada desde el logotipo.',
      semanticIntentTag: 'NAVIGATION_TO_ROOT',
      contextMetadataSnapshot: Object.freeze({
        variantLiteral: validatedPropertiesSnapshot.visualVariantLiteral,
        destinationPathnameLiteral: localizedHomePathnameLiteral,
      }),
    });
  }, [validatedPropertiesSnapshot.visualVariantLiteral, localizedHomePathnameLiteral]);

  const derivedConfigurationSnapshot = useMemo(
    () => ({
      containerMergedStylesLiteral: GlobalStyleClassMerger(
        'flex items-center justify-center transition-all duration-500',
        'hover:opacity-85 active:scale-[0.97]',
        validatedPropertiesSnapshot.externalClassName,
      ),
      linkMergedStylesLiteral: GlobalStyleClassMerger(
        'outline-none rounded-xl transition-all duration-300',
        'focus-visible:ring-4 focus-visible:ring-amber-500/30 focus-visible:ring-offset-2',
      ),
      computedAriaLabelLiteral:
        validatedPropertiesSnapshot.labels.navigationAriaLabelLiteral ||
        validatedPropertiesSnapshot.accessibilityConfiguration?.accessibilityLabelLiteral,
      imageSourceLiteral: VARIANT_ASSETS_MAPPING[validatedPropertiesSnapshot.visualVariantLiteral],
    }),
    [validatedPropertiesSnapshot],
  );

  const brandLogoVisualElement = (
    <div
      className={derivedConfigurationSnapshot.containerMergedStylesLiteral}
      data-testid={validatedPropertiesSnapshot.forensicTestIdentifier}
    >
      <div
        className="relative"
        style={{
          width: validatedPropertiesSnapshot.imageWidthPixelQuantity,
          height: validatedPropertiesSnapshot.imageHeightPixelQuantity,
        }}
      >
        <Image
          src={derivedConfigurationSnapshot.imageSourceLiteral}
          alt={validatedPropertiesSnapshot.labels.logoAlternativeTextLiteral}
          fill
          priority
          className="object-contain"
          sizes="(max-width: 768px) 100vw, 200px"
        />
      </div>
    </div>
  );

  if (!validatedPropertiesSnapshot.isNavigationLinkEnabledBoolean) {
    return brandLogoVisualElement;
  }

  return (
    <Link
      href={{ pathname: localizedHomePathnameLiteral }}
      onClick={handleLogoInteractionAction}
      aria-label={derivedConfigurationSnapshot.computedAriaLabelLiteral}
      className={derivedConfigurationSnapshot.linkMergedStylesLiteral}
    >
      {brandLogoVisualElement}
    </Link>
  );
};
