'use client';

/**
 * @file libs/shared/ui-foundry/src/lib/organisms/navigation-header/molecules/NavigationActionsSwarm.tsx
 * @section UI Foundry - Header Actions Group (Molecule)
 * @description Agrupación interactiva derecha del encabezado: campo de búsqueda conectado a
 * `/api/search`, selector dinámico de idioma (`LanguageSwitcher`), botón unificado de
 * acceso cívico (`Unirse / Acceder`), CTA principal y disparador de menú móvil.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & WCAG 2.2 AAA).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 40500.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { User } from 'lucide-react';
import Link from 'next/link';
import React from 'react';

import type { TSupportedLocale } from '@floripa-dignidade/contracts';
import type { IGlobalSearchWidgetPropertiesInput } from '@floripa-dignidade/shared-ui-contracts';

import { GlobalActionButton } from '../../../atoms/GlobalActionButton';
import { GlobalSearchWidget } from '../../../molecules/GlobalSearchWidget';
import { LanguageSwitcher } from '../atoms/LanguageSwitcher';
import { NavigationMobileTrigger } from '../atoms/NavigationMobileTrigger';
import { ResolveLocalizedNavigationPath } from '../logic/ResolveLocalizedNavigationPath';

export interface INavigationActionsSwarmProperties {
  readonly activeLocaleIdentifier: TSupportedLocale;
  readonly searchConfiguration: IGlobalSearchWidgetPropertiesInput;
  readonly donateButtonLabelLiteral: string;
  readonly donateButtonHrefLiteral?: string;
  readonly authModalTriggerLabelLiteral?: string;
  readonly onOpenAuthModalAction?: () => void;
  readonly mobileTriggerLabelLiteral: string;
  readonly isScrolledBoolean: boolean;
  readonly isMobileMenuOpenBoolean: boolean;
  readonly onToggleMobileMenuAction: () => void;
  readonly onActionTelemetry: (actionIdentifierLiteral: string) => void;
}

/**
 * Agrupación derecha del encabezado de navegación con búsqueda, idioma y CTA ciudadano.
 */
export const NavigationActionsSwarm: React.FC<INavigationActionsSwarmProperties> = ({
  activeLocaleIdentifier,
  searchConfiguration,
  donateButtonLabelLiteral,
  donateButtonHrefLiteral = '/denuncia',
  authModalTriggerLabelLiteral,
  onOpenAuthModalAction,
  mobileTriggerLabelLiteral,
  isScrolledBoolean,
  isMobileMenuOpenBoolean,
  onToggleMobileMenuAction,
  onActionTelemetry,
}) => {
  const localizedDonateHref = ResolveLocalizedNavigationPath(
    donateButtonHrefLiteral,
    activeLocaleIdentifier,
  );

  return (
    <div className="flex items-center gap-2.5 lg:gap-3">
      <div className="hidden md:block">
        <GlobalSearchWidget
          {...searchConfiguration}
          activeLocaleIdentifier={activeLocaleIdentifier}
        />
      </div>

      <div className="hidden lg:block">
        <LanguageSwitcher activeLocaleIdentifier={activeLocaleIdentifier} />
      </div>

      {authModalTriggerLabelLiteral && onOpenAuthModalAction && (
        <div className="hidden md:block">
          <GlobalActionButton
            visualIntentConfigurationLiteral="OUTLINE"
            isPolymorphicBoolean={false}
            onClick={() => {
              onActionTelemetry('HEADER_AUTH_MODAL_TRIGGER');
              onOpenAuthModalAction();
            }}
            externalClassName="px-4 py-2.5 text-xs font-bold bg-white text-navy-950 border-slate-200 hover:bg-slate-50"
          >
            <User className="h-3.5 w-3.5 text-navy-900" aria-hidden="true" />
            <span>{authModalTriggerLabelLiteral}</span>
          </GlobalActionButton>
        </div>
      )}

      <div className="hidden sm:block">
        <GlobalActionButton
          visualIntentConfigurationLiteral="CONVERSION"
          isPolymorphicBoolean={true}
          onClick={() => onActionTelemetry('HEADER_DONATE_CTA')}
          externalClassName="px-5 py-2.5 text-xs font-bold tracking-tight shadow-sm"
        >
          <Link href={{ pathname: localizedDonateHref }}>{donateButtonLabelLiteral}</Link>
        </GlobalActionButton>
      </div>

      <NavigationMobileTrigger
        isOpenBoolean={isMobileMenuOpenBoolean}
        isScrolledBoolean={isScrolledBoolean}
        toggleAction={onToggleMobileMenuAction}
        ariaLabelLiteral={mobileTriggerLabelLiteral}
      />
    </div>
  );
};
