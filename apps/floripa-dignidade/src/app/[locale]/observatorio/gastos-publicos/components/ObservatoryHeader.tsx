'use client';

/**
 * @file apps/floripa-dignidade/src/app/[locale]/observatorio/gastos-publicos/components/ObservatoryHeader.tsx
 * @section UI Atom - Observatory Header
 * @description Encabezado institucional del Observatorio de Gastos Públicos.
 * Memoiza la validación estructural en `ObservatoryHeaderPropertiesSchema`, oculta el
 * disparador de exportación cuando el visitante no posee rol `IDENTITY_REGISTERED` o
 * superior y registra telemetría SRE en `EmitObservatoryExportTelemetry`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y W3C WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { FileText, Lock, ShieldCheck } from 'lucide-react';
import React, { useCallback, useId, useMemo } from 'react';

import { GlobalActionButton } from '@floripa-dignidade/shared-ui-foundry';

import { EmitObservatoryExportTelemetry } from '../logic/EmitObservatoryExportTelemetry';
import {
  type IObservatoryHeaderProperties,
  ObservatoryHeaderPropertiesSchema,
} from '../schemas/ObservatoryHeader.schema';

export { type IObservatoryHeaderProperties, ObservatoryHeaderPropertiesSchema };

/**
 * Renderiza la cabecera semántica del observatorio con accesibilidad WCAG y control RBAC.
 *
 * @param propertiesSnapshot - Propiedades de contenido localizadas e inyectadas por el servidor.
 * @returns {React.JSX.Element} Encabezado HTML5 accesible, validado y auditado.
 */
export const ObservatoryHeader = (
  propertiesSnapshot: IObservatoryHeaderProperties,
): React.JSX.Element => {
  const validatedProperties = useMemo(
    () => ObservatoryHeaderPropertiesSchema.parse(propertiesSnapshot),
    [propertiesSnapshot],
  );

  const {
    titleLiteral,
    descriptionLiteral,
    exportActionLabelLiteral,
    isExportAllowedBoolean = true,
    restrictedExportHintLiteral,
    onExportAction,
  } = validatedProperties;

  const reactInstanceIdentifier = useId();
  const headingElementIdentifier = `observatory-header-title-${reactInstanceIdentifier}`;

  const handleExportAction = useCallback((): void => {
    if (!isExportAllowedBoolean || onExportAction === undefined) {
      return;
    }

    EmitObservatoryExportTelemetry(exportActionLabelLiteral);
    onExportAction();
  }, [exportActionLabelLiteral, isExportAllowedBoolean, onExportAction]);

  return (
    <header
      className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-6 print:hidden animate-in fade-in slide-in-from-top-4 duration-700"
      aria-labelledby={headingElementIdentifier}
    >
      <div className="flex flex-col gap-2">
        <h1
          id={headingElementIdentifier}
          className="text-3xl md:text-4xl font-black text-slate-900 tracking-tighter flex items-center gap-3 uppercase"
        >
          <ShieldCheck className="text-amber-500 w-8 h-8 md:w-10 md:h-10" aria-hidden="true" />
          <span>{titleLiteral}</span>
        </h1>
        <p className="text-slate-500 font-medium border-l-4 border-amber-500/30 pl-4 py-1">
          {descriptionLiteral}
        </p>
      </div>

      <div className="w-full md:w-auto flex gap-4">
        {isExportAllowedBoolean && onExportAction !== undefined ? (
          <GlobalActionButton
            visualIntentConfigurationLiteral="OUTLINE"
            actionIdentifierLiteral="EXPORT_OBSERVATORY_DATA"
            isPolymorphicBoolean={false}
            forensicTestIdentifier="OBSERVATORY_EXPORT_DATA_BUTTON"
            accessibilityConfiguration={{
              accessibilityLabelLiteral: exportActionLabelLiteral,
            }}
            externalClassName="bg-white w-full md:w-auto px-8"
            onClick={handleExportAction}
          >
            <FileText className="w-4 h-4" aria-hidden="true" />
            <span className="text-sm uppercase tracking-widest">{exportActionLabelLiteral}</span>
          </GlobalActionButton>
        ) : (
          <div
            role="status"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-700"
          >
            <Lock className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
            <span>{restrictedExportHintLiteral ?? exportActionLabelLiteral}</span>
          </div>
        )}
      </div>
    </header>
  );
};
