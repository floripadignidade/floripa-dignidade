'use client';

/**
 * @file libs/shared/ui-foundry/src/lib/organisms/MainNavigationHeader.tsx
 * @section Shared UI Foundry - Main Navigation Header (Organism)
 * @description Cabecera principal accesible del portal ciudadano. Coordina contraste
 * dinámico WCAG 2.2 AAA (`ResolveHeaderPresentationState`), menú desktop, acciones
 * derechas (`GlobalSearchWidget`, `LanguageSwitcher`, botón unificado de acceso ciudadano
 * con `PortalAccessModalDialog`, CTA conectado) y cajón móvil.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & WCAG 2.2 AAA).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 40500.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import React, { useCallback, useMemo, useState } from 'react';

import {
  DEFAULT_LOCALE_IDENTIFIER,
  SupportedLocaleSchema,
  type TSupportedLocale,
} from '@floripa-dignidade/contracts';
import {
  type IMainNavigationHeaderProperties,
  MainNavigationHeaderPropertiesSchema,
} from '@floripa-dignidade/shared-ui-contracts';
import { GlobalStyleClassMerger } from '@floripa-dignidade/shared-utility';
import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

import { GlobalBrandLogo } from '../atoms/GlobalBrandLogo';
import { PortalAccessModalDialog } from '../molecules/PortalAccessModalDialog';
import { useHeaderMountTelemetry } from './navigation-header/hooks/useHeaderMountTelemetry';
import { useHeaderSentry } from './navigation-header/hooks/useHeaderSentry';
import { ResolveDefaultAccessModalLabels } from './navigation-header/logic/ResolveDefaultAccessModalLabels';
import { ResolveHeaderPresentationState } from './navigation-header/logic/ResolveHeaderPresentationState';
import { DesktopNavigationMenu } from './navigation-header/molecules/DesktopNavigationMenu';
import { MobileNavigationDrawer } from './navigation-header/molecules/MobileNavigationDrawer';
import { NavigationActionsSwarm } from './navigation-header/molecules/NavigationActionsSwarm';

const HEADER_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('GLOBAL_MAIN_NAVIGATION_HEADER');
const ACTION_CLICKED_OPERATION_CODE = OperationCodeSchema.parse('HEADER_ACTION_TRIGGERED');

/**
 * Organismo principal de navegación institucional en escritorio y dispositivos móviles.
 */
export const GlobalMainNavigationHeader: React.FC<IMainNavigationHeaderProperties> = (
  unvalidatedProps,
) => {
  const [isAuthModalOpenBoolean, setIsAuthModalOpenBoolean] = useState<boolean>(false);

  const validatedProperties = useMemo(
    () => MainNavigationHeaderPropertiesSchema.parse(unvalidatedProps),
    [unvalidatedProps],
  );

  const validatedLocaleIdentifier: TSupportedLocale = useMemo(() => {
    const localeResult = SupportedLocaleSchema.safeParse(
      validatedProperties.activeLocaleIdentifier,
    );
    return localeResult.success ? localeResult.data : DEFAULT_LOCALE_IDENTIFIER;
  }, [validatedProperties.activeLocaleIdentifier]);

  const {
    isMobileMenuOpenBoolean,
    isScrollThresholdExceededBoolean,
    toggleMobileMenuAction,
    closeMobileMenuAction,
  } = useHeaderSentry(HEADER_MODULE_IDENTIFIER);

  useHeaderMountTelemetry(HEADER_MODULE_IDENTIFIER);

  const presentationSnapshot = useMemo(
    () =>
      ResolveHeaderPresentationState({
        isScrollThresholdExceededBoolean,
        surfaceToneLiteral: 'LIGHT',
      }),
    [isScrollThresholdExceededBoolean],
  );

  const emitActionTelemetry = useCallback(
    (actionIdentifierLiteral: string) => {
      void EmitTelemetrySignal({
        occurrenceTimestampISO: new Date().toISOString(),
        severityLevelLiteral: 'INFO',
        moduleIdentifierLiteral: HEADER_MODULE_IDENTIFIER,
        operationCodeLiteral: ACTION_CLICKED_OPERATION_CODE,
        correlationIdentifier: ResolveCorrelationIdentifier(),
        messageContentLiteral: `Interacción en cabecera principal: [${actionIdentifierLiteral}].`,
        semanticIntentTag: 'UI_HEADER_INTERACTION',
        contextMetadataSnapshot: Object.freeze({
          actionIdentifierLiteral,
          activeLocaleIdentifier: validatedLocaleIdentifier,
        }),
      });
    },
    [validatedLocaleIdentifier],
  );

  const defaultModalLabels = useMemo(
    () =>
      ResolveDefaultAccessModalLabels(
        validatedProperties.navigationDictionary.actions.authModalTriggerLabel,
      ),
    [validatedProperties.navigationDictionary.actions.authModalTriggerLabel],
  );

  return (
    <header
      className={GlobalStyleClassMerger(
        presentationSnapshot.containerStylesLiteral,
        'sticky top-0',
      )}
    >
      <div className="container-standard flex h-20 items-center justify-between gap-4">
        <GlobalBrandLogo
          {...validatedProperties.brandLogo}
          imageWidthPixelQuantity={presentationSnapshot.logoWidthPixelQuantity}
          visualVariantLiteral={presentationSnapshot.logoVariantLiteral}
        />

        <DesktopNavigationMenu
          translationDictionarySnapshot={validatedProperties.navigationDictionary.navigationPaths}
        />

        <NavigationActionsSwarm
          activeLocaleIdentifier={validatedLocaleIdentifier}
          searchConfiguration={{
            placeholderLabelLiteral:
              validatedProperties.navigationDictionary.actions.searchPlaceholder,
          }}
          donateButtonLabelLiteral={
            validatedProperties.navigationDictionary.actions.donateCallToAction
          }
          authModalTriggerLabelLiteral={
            validatedProperties.navigationDictionary.actions.authModalTriggerLabel
          }
          onOpenAuthModalAction={() => setIsAuthModalOpenBoolean(true)}
          mobileTriggerLabelLiteral={
            validatedProperties.navigationDictionary.actions.mobileMenuToggle
          }
          isScrolledBoolean={presentationSnapshot.isDarkForegroundRequiredBoolean}
          isMobileMenuOpenBoolean={isMobileMenuOpenBoolean}
          onToggleMobileMenuAction={toggleMobileMenuAction}
          onActionTelemetry={emitActionTelemetry}
        />
      </div>

      <MobileNavigationDrawer
        isOpenBoolean={isMobileMenuOpenBoolean}
        onCloseMenuAction={closeMobileMenuAction}
        activeLocaleIdentifier={validatedLocaleIdentifier}
        navigationDictionary={validatedProperties.navigationDictionary}
        onActionTelemetry={emitActionTelemetry}
      />

      <PortalAccessModalDialog
        isOpenBoolean={isAuthModalOpenBoolean}
        onCloseAction={() => setIsAuthModalOpenBoolean(false)}
        activeLocaleIdentifier={validatedLocaleIdentifier}
        labels={defaultModalLabels}
      />
    </header>
  );
};
