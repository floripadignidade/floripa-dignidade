/**
 * @file apps/floripa-dignidade/src/app/[locale]/observatorio/gastos-publicos/components/ObservatoryRestrictedBreakdownCard.tsx
 * @section Observatory UI - Restricted Breakdown Notice Card (Molecule)
 * @description Tarjeta accesible (WCAG 2.2 AAA) exhibida a visitantes anónimos cuando los
 * indicadores agregados del Observatorio permanecen abiertos y el desglose nominal detallado
 * junto con la exportación CSV requieren sesión verificada (`IDENTITY_REGISTERED`+).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & LGPD).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y W3C WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { Lock, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import React from 'react';

import type { TSupportedLocale } from '@floripa-dignidade/contracts';
import { GlobalActionButton } from '@floripa-dignidade/shared-ui-foundry';

import type { IObservatoryI18n } from '../../i18n/ObservatoryI18n.schema';

export interface IObservatoryRestrictedBreakdownCardProperties {
  readonly localeIdentifier: TSupportedLocale;
  readonly restrictedAccessLabels: IObservatoryI18n['restrictedAccess'];
}

/**
 * Informa al visitante anónimo la política diferenciada de acceso al desglose nominal.
 */
export const ObservatoryRestrictedBreakdownCard: React.FC<
  IObservatoryRestrictedBreakdownCardProperties
> = ({ localeIdentifier, restrictedAccessLabels }) => (
  <section
    aria-label={restrictedAccessLabels.headlineTitleLiteral}
    className="rounded-xl border border-navy-100 bg-white p-8 shadow-sm"
  >
    <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
      <div className="space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-4 py-1 text-xs font-extrabold uppercase tracking-wider text-navy-900">
          <Lock className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
          <span>{restrictedAccessLabels.badgeLabelLiteral}</span>
        </div>

        <h2 className="font-display text-2xl font-black tracking-tight text-slate-900">
          {restrictedAccessLabels.headlineTitleLiteral}
        </h2>

        <p className="max-w-3xl text-base leading-relaxed text-slate-600">
          {restrictedAccessLabels.descriptionLiteral}
        </p>
      </div>

      <GlobalActionButton
        visualIntentConfigurationLiteral="CONVERSION"
        isPolymorphicBoolean={true}
        actionIdentifierLiteral="OBSERVATORY_RESTRICTED_ACCESS_INFO"
        forensicTestIdentifier="OBSERVATORY_RESTRICTED_ACCESS_CTA"
        externalClassName="shrink-0 px-6 py-3.5 text-sm font-bold"
      >
        <Link href={{ pathname: `/${localeIdentifier}/identidad` }}>
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          <span>{restrictedAccessLabels.actionLabelLiteral}</span>
        </Link>
      </GlobalActionButton>
    </div>
  </section>
);
