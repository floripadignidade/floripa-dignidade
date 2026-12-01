'use client';

/**
 * @file libs/shared/ui-foundry/src/lib/organisms/navigation-header/molecules/DesktopNavigationMenu.tsx
 * @section Shared UI Foundry - Desktop Navigation Menu (Molecule)
 * @description Ensamble de enlaces institucionales para hardware de escritorio.
 * Orquesta las rutas primarias del portal mediante Radix UI para accesibilidad
 * WAI-ARIA, con protección ante doble montaje en React 19 y telemetría SRE
 * conforme a `TelemetrySignalSchema`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y W3C WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import React, { useEffect, useMemo, useRef } from 'react';
import * as NavigationMenu from '@radix-ui/react-navigation-menu';

import type { IMainNavigationHeaderI18n } from '@floripa-dignidade/shared-ui-contracts';
import { GlobalStyleClassMerger } from '@floripa-dignidade/shared-utility';
import {
  EmitTelemetrySignal,
  GenerateCorrelationIdentifier,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
} from '@floripa-dignidade/telemetry';

import { NavigationLink } from '../atoms/NavigationLink';

const MOLECULE_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'DESKTOP_NAVIGATION_MENU_MOLECULE',
);

const DESKTOP_MENU_MOUNTED_OPERATION_CODE: OperationCode =
  OperationCodeSchema.parse('DESKTOP_MENU_MOUNTED');

/**
 * @interface IDesktopNavigationMenuProperties
 * @description Contrato inmutable para la parametrización del menú de escritorio.
 */
export interface IDesktopNavigationMenuProperties {
  /** Fragmento del diccionario lingüístico dedicado a las rutas de navegación. */
  readonly translationDictionarySnapshot: IMainNavigationHeaderI18n['navigationPaths'];
  /** Clases CSS externas para ajustes de posicionamiento perimetral. */
  readonly externalClassName?: string;
  /** Etiqueta WAI-ARIA localizada opcional para la lista de navegación. */
  readonly ariaLabelLiteral?: string;
}

/**
 * Dispone la jerarquía de enlaces primarios en resoluciones de escritorio.
 *
 * @param propertiesSnapshot - Diccionario de rutas, etiqueta ARIA y clases opcionales.
 * @returns {React.ReactElement} Menú de navegación WAI-ARIA accesible y auditado.
 */
export const DesktopNavigationMenu: React.FC<IDesktopNavigationMenuProperties> = ({
  translationDictionarySnapshot,
  externalClassName,
  ariaLabelLiteral,
}) => {
  const hasMountedBooleanReference = useRef(false);

  useEffect(() => {
    if (hasMountedBooleanReference.current) {
      return;
    }
    hasMountedBooleanReference.current = true;

    const occurrenceTimestampISO = new Date().toISOString();

    void EmitTelemetrySignal({
      occurrenceTimestampISO,
      severityLevelLiteral: 'DEBUG',
      moduleIdentifierLiteral: MOLECULE_MODULE_IDENTIFIER,
      operationCodeLiteral: DESKTOP_MENU_MOUNTED_OPERATION_CODE,
      correlationIdentifier: GenerateCorrelationIdentifier(),
      messageContentLiteral: 'Menú de navegación de escritorio ensamblado e inicializado.',
      semanticIntentTag: 'UI_COMPONENT_MOUNT',
      contextMetadataSnapshot: Object.freeze({
        timestampISO: occurrenceTimestampISO,
      }),
    });
  }, []);

  const containerStylesLiteral = useMemo(
    () => GlobalStyleClassMerger('hidden lg:flex relative', externalClassName),
    [externalClassName],
  );

  const listAriaLabelLiteral =
    ariaLabelLiteral ??
    `${translationDictionarySnapshot.identity} — ${translationDictionarySnapshot.transparency} — ${translationDictionarySnapshot.press}`;

  return (
    <NavigationMenu.Root className={containerStylesLiteral}>
      <NavigationMenu.List className="flex gap-12 items-center" aria-label={listAriaLabelLiteral}>
        <NavigationLink
          hrefLiteral="/identidad"
          labelLiteral={translationDictionarySnapshot.identity}
          linkIdentifierLiteral="NAV_LINK_IDENTITY"
        />

        <NavigationLink
          hrefLiteral="/transparencia"
          labelLiteral={translationDictionarySnapshot.transparency}
          linkIdentifierLiteral="NAV_LINK_TRANSPARENCY"
        />

        <NavigationLink
          hrefLiteral="/prensa"
          labelLiteral={translationDictionarySnapshot.press}
          linkIdentifierLiteral="NAV_LINK_PRESS"
        />
      </NavigationMenu.List>
    </NavigationMenu.Root>
  );
};
