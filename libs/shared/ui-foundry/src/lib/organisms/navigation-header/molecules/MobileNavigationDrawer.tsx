'use client';

/**
 * @file libs/shared/ui-foundry/src/lib/organisms/navigation-header/molecules/MobileNavigationDrawer.tsx
 * @section Shared UI Foundry - Mobile Navigation Drawer (Molecule)
 * @description Cajón lateral móvil animado (120 FPS) con soporte completo WCAG 2.2 AAA:
 * cierre por `Escape`, backdrop o selección de enlace, `LanguageSwitcher` integrado,
 * `<div>` semántico sin `<main>` anidado y CTA conectado vía `<Link>`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y W3C WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import React, { useEffect, useMemo, useRef } from 'react';

import type { TSupportedLocale } from '@floripa-dignidade/contracts';
import type { IMainNavigationHeaderI18n } from '@floripa-dignidade/shared-ui-contracts';
import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

import { GlobalActionButton } from '../../../atoms/GlobalActionButton';
import { GlobalSearchWidget } from '../../../molecules/GlobalSearchWidget';
import { LanguageSwitcher } from '../atoms/LanguageSwitcher';
import { MobileEmergencyAction } from '../atoms/MobileEmergencyAction';
import { ResolveLocalizedNavigationPath } from '../logic/ResolveLocalizedNavigationPath';
import { MobileNavigationLinkList } from './MobileNavigationLinkList';

export interface IMobileNavigationDrawerProperties {
  readonly isOpenBoolean: boolean;
  readonly onCloseMenuAction: () => void;
  readonly activeLocaleIdentifier: TSupportedLocale;
  readonly navigationDictionary: IMainNavigationHeaderI18n;
  readonly onActionTelemetry: (actionIdentifierLiteral: string) => void;
}

const DRAWER_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('MOBILE_NAVIGATION_DRAWER_UI');
const DRAWER_OPENED_OPERATION_CODE = OperationCodeSchema.parse('MOBILE_DRAWER_VISIBILITY_CHANGED');

/**
 * Cajón lateral móvil accesible con enlaces localizados, búsqueda, selector de idioma y CTA.
 */
export const MobileNavigationDrawer: React.FC<IMobileNavigationDrawerProperties> = ({
  isOpenBoolean,
  onCloseMenuAction,
  activeLocaleIdentifier,
  navigationDictionary,
  onActionTelemetry,
}) => {
  const previousOpenStateReference = useRef<boolean>(false);

  useEffect(() => {
    if (!previousOpenStateReference.current && isOpenBoolean) {
      void EmitTelemetrySignal({
        occurrenceTimestampISO: new Date().toISOString(),
        severityLevelLiteral: 'INFO',
        moduleIdentifierLiteral: DRAWER_MODULE_IDENTIFIER,
        operationCodeLiteral: DRAWER_OPENED_OPERATION_CODE,
        correlationIdentifier: ResolveCorrelationIdentifier(),
        messageContentLiteral: 'Menú lateral móvil abierto por el ciudadano.',
        semanticIntentTag: 'UI_MOBILE_DRAWER_OPENED',
        contextMetadataSnapshot: Object.freeze({
          activeLocaleIdentifier,
        }),
      });
    }
    previousOpenStateReference.current = isOpenBoolean;
  }, [activeLocaleIdentifier, isOpenBoolean]);

  useEffect(() => {
    if (!isOpenBoolean) {
      return;
    }

    const handleKeyDownAction = (keyboardEvent: KeyboardEvent): void => {
      if (keyboardEvent.key === 'Escape') {
        onCloseMenuAction();
      }
    };

    window.addEventListener('keydown', handleKeyDownAction);
    return () => {
      window.removeEventListener('keydown', handleKeyDownAction);
    };
  }, [isOpenBoolean, onCloseMenuAction]);

  const localizedDonateHref = useMemo(
    () => ResolveLocalizedNavigationPath('/denuncia', activeLocaleIdentifier),
    [activeLocaleIdentifier],
  );

  return (
    <AnimatePresence>
      {isOpenBoolean && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onCloseMenuAction}
            className="fixed inset-0 top-20 z-30 bg-navy-950/60 backdrop-blur-sm lg:hidden"
            aria-hidden="true"
          />

          <motion.nav
            id="mobile-navigation-drawer"
            aria-label={navigationDictionary.actions.mobileMenuToggle}
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="fixed inset-x-0 top-20 z-40 max-h-[calc(100vh-5rem)] overflow-y-auto border-b border-slate-200 bg-white px-4 pb-8 pt-6 shadow-2xl lg:hidden"
          >
            <div className="container-standard space-y-6">
              <GlobalSearchWidget
                placeholderLabelLiteral={navigationDictionary.actions.searchPlaceholder}
                activeLocaleIdentifier={activeLocaleIdentifier}
              />

              <MobileNavigationLinkList
                translationDictionary={navigationDictionary.navigationPaths}
                onNavigateAction={onCloseMenuAction}
                ariaLabelLiteral={navigationDictionary.actions.mobileMenuToggle}
              />

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
                <LanguageSwitcher
                  activeLocaleIdentifier={activeLocaleIdentifier}
                  onLocaleChangedAction={onCloseMenuAction}
                />

                <GlobalActionButton
                  visualIntentConfigurationLiteral="CONVERSION"
                  isPolymorphicBoolean={true}
                  onClick={() => {
                    onActionTelemetry('MOBILE_DRAWER_DONATE_CTA');
                    onCloseMenuAction();
                  }}
                  externalClassName="px-5 py-2.5 text-xs font-bold shadow-sm"
                >
                  <Link href={{ pathname: localizedDonateHref }}>
                    {navigationDictionary.actions.donateCallToAction}
                  </Link>
                </GlobalActionButton>
              </div>

              <MobileEmergencyAction
                labelLiteral={navigationDictionary.actions.reportEmergencyLabel}
                hrefLiteral="/denuncia"
                onNavigateAction={onCloseMenuAction}
              />
            </div>
          </motion.nav>
        </>
      )}
    </AnimatePresence>
  );
};
