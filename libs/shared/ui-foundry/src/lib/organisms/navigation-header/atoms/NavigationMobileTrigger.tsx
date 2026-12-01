'use client';

/**
 * @file libs/shared/ui-foundry/src/lib/organisms/navigation-header/atoms/NavigationMobileTrigger.tsx
 * @section Shared UI Foundry - Navigation Mobile Trigger (Atom)
 * @description Botón táctil accesible (`>= 44x44 px`) que alterna la apertura del
 * cajón de navegación móvil y registra la interacción en `@floripa-dignidade/telemetry`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179, ISO/IEC 25010, ISO/IEC 40500 / W3C WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import React, { useCallback } from 'react';
import { Menu, X } from 'lucide-react';

import { GlobalStyleClassMerger } from '@floripa-dignidade/shared-utility';
import {
  EmitTelemetrySignal,
  GenerateCorrelationIdentifier,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
} from '@floripa-dignidade/telemetry';

const ATOM_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'NAVIGATION_MOBILE_TRIGGER_ATOM',
);

const MOBILE_TRIGGER_INTERACTED_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'MOBILE_TRIGGER_INTERACTED',
);

/**
 * @interface INavigationMobileTriggerProperties
 * @description Contrato inmutable para la parametrización del disparador móvil.
 */
export interface INavigationMobileTriggerProperties {
  /** Indica si el cajón de navegación está actualmente desplegado. */
  readonly isOpenBoolean: boolean;
  /** Indica si el encabezado requiere primer plano oscuro por contraste. */
  readonly isScrolledBoolean: boolean;
  /** Acción atómica para alternar el estado de visibilidad en el orquestador superior. */
  readonly toggleAction: () => void;
  /** Etiqueta de accesibilidad localizada para lectores de pantalla (WCAG). */
  readonly ariaLabelLiteral: string;
}

/**
 * Renderiza el disparador táctil accesible del menú móvil con telemetría SRE.
 *
 * @param propertiesSnapshot - Estado de apertura, contraste, acción y etiqueta ARIA.
 * @returns {React.ReactElement} Botón táctil optimizado y auditado.
 */
export const NavigationMobileTrigger: React.FC<INavigationMobileTriggerProperties> = ({
  isOpenBoolean,
  isScrolledBoolean,
  toggleAction,
  ariaLabelLiteral,
}) => {
  const handleInternalClickAction = useCallback((): void => {
    void EmitTelemetrySignal({
      occurrenceTimestampISO: new Date().toISOString(),
      severityLevelLiteral: 'INFO',
      moduleIdentifierLiteral: ATOM_MODULE_IDENTIFIER,
      operationCodeLiteral: MOBILE_TRIGGER_INTERACTED_OPERATION_CODE,
      correlationIdentifier: GenerateCorrelationIdentifier(),
      messageContentLiteral: `Interacción táctil detectada: menú móvil transicionando a [${!isOpenBoolean}].`,
      semanticIntentTag: 'UI_NAVIGATION_TOGGLE',
      contextMetadataSnapshot: Object.freeze({
        targetStateBoolean: !isOpenBoolean,
        isHeaderSolidBoolean: isScrolledBoolean,
      }),
    });

    toggleAction();
  }, [isOpenBoolean, isScrolledBoolean, toggleAction]);

  const composedTriggerStylesLiteral = GlobalStyleClassMerger(
    'lg:hidden p-3 rounded-2xl backdrop-blur shadow-sm border transition-all active:scale-90 touch-target-min',
    isScrolledBoolean
      ? 'text-navy-900 bg-slate-50 border-slate-200'
      : 'text-white bg-white/10 border-white/20',
  );

  return (
    <button
      type="button"
      className={composedTriggerStylesLiteral}
      onClick={handleInternalClickAction}
      aria-expanded={isOpenBoolean}
      aria-label={ariaLabelLiteral}
      aria-haspopup="menu"
    >
      {isOpenBoolean ? (
        <X size={28} className="animate-in spin-in-90 duration-300" aria-hidden="true" />
      ) : (
        <Menu size={28} className="animate-in fade-in zoom-in-95 duration-300" aria-hidden="true" />
      )}
    </button>
  );
};
