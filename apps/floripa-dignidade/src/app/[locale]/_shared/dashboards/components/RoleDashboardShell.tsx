/**
 * @file apps/floripa-dignidade/src/app/[locale]/_shared/dashboards/components/RoleDashboardShell.tsx
 * @section Role Dashboards UI - Accessible Role Dashboard Shell (Organism)
 * @description Carcasa compartida accesible (WCAG 2.2 AAA) para los cuatro paneles
 * especializados (`/perfil`, `/gestion`, `/administracion`, `/auditoria`). Presenta
 * claims públicos no sensibles de la sesión verificada y accesos rápidos localizados.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & WCAG 2.2 AAA).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { Activity, Clock, ShieldCheck, UserCheck } from 'lucide-react';
import Link from 'next/link';
import React from 'react';

import type { TSupportedLocale } from '@floripa-dignidade/contracts';
import { GlobalActionButton } from '@floripa-dignidade/shared-ui-foundry';

import type { IPortalRoleAccessContext } from '../../access/ValidatePortalRoleAccess';
import type {
  IRoleDashboardsI18n,
  TRoleDashboardTierKeyLiteral,
} from '../i18n/schemas/RoleDashboards.i18n.schema';
import { PortalLogoutButton } from './PortalLogoutButton';

export interface IRoleDashboardShellProperties {
  readonly localeIdentifier: TSupportedLocale;
  readonly accessContext: IPortalRoleAccessContext;
  readonly dictionarySnapshot: IRoleDashboardsI18n;
  readonly tierKeyLiteral: TRoleDashboardTierKeyLiteral;
  readonly primaryRouteSubpathLiteral: '/observatorio/gastos-publicos';
  readonly secondaryRouteSubpathLiteral: '/denuncia' | '/transparencia' | '/prensa';
}

const formatRemainingSessionDurationAction = (
  remainingSecondsQuantity: number,
  commonLabels: IRoleDashboardsI18n['common'],
): string => {
  if (remainingSecondsQuantity >= 86_400) {
    const daysQuantity = Math.floor(remainingSecondsQuantity / 86_400);
    return `${daysQuantity}${commonLabels.daysUnitLiteral}`;
  }

  if (remainingSecondsQuantity >= 3_600) {
    const hoursQuantity = Math.floor(remainingSecondsQuantity / 3_600);
    return `${hoursQuantity}${commonLabels.hoursUnitLiteral}`;
  }

  const minutesQuantity = Math.max(1, Math.floor(remainingSecondsQuantity / 60));
  return `${minutesQuantity}${commonLabels.minutesUnitLiteral}`;
};

/**
 * Contenedor accesible del panel especializado para un rol autenticado verificado.
 */
export const RoleDashboardShell: React.FC<IRoleDashboardShellProperties> = ({
  localeIdentifier,
  accessContext,
  dictionarySnapshot,
  tierKeyLiteral,
  primaryRouteSubpathLiteral,
  secondaryRouteSubpathLiteral,
}) => {
  const { common, tiers } = dictionarySnapshot;
  const tierLabels = tiers[tierKeyLiteral];
  const remainingDurationLiteral = formatRemainingSessionDurationAction(
    accessContext.sessionMaxAgeInSecondsQuantity,
    common,
  );
  const opaqueTraceLiteral = `${accessContext.correlationIdentifier.slice(0, 8)}...`;

  return (
    <div className="container-standard space-y-10 py-12">
      <header className="flex flex-col justify-between gap-6 border-b border-slate-200 pb-8 md:flex-row md:items-center">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-navy-100 bg-navy-50 px-4 py-1.5 text-xs font-black uppercase tracking-widest text-navy-900">
            <ShieldCheck className="h-4 w-4 text-amber-600" aria-hidden="true" />
            <span>{tierLabels.badgeLabelLiteral}</span>
          </div>

          <h1 className="font-display text-3xl font-black tracking-tight text-slate-900 md:text-4xl">
            {tierLabels.headlineTitleLiteral}
          </h1>

          <p className="max-w-3xl text-base leading-relaxed text-slate-600">
            {tierLabels.subtitleDescriptionLiteral}
          </p>
        </div>

        <PortalLogoutButton
          activeLocaleIdentifier={localeIdentifier}
          buttonLabelLiteral={common.logoutButtonLabelLiteral}
          processingLabelLiteral={common.logoutProcessingLabelLiteral}
          ariaLabelLiteral={common.logoutAriaLabelLiteral}
        />
      </header>

      <section
        aria-label={tierLabels.badgeLabelLiteral}
        className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4"
      >
        <article className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
            <UserCheck className="h-4 w-4 text-navy-900" aria-hidden="true" />
            <span>{common.activeIdentityLabelLiteral}</span>
          </div>
          <p className="font-display text-xl font-extrabold text-slate-900">
            {accessContext.anonymizedPublicNameLiteral ?? accessContext.activeAuthorityRoleLiteral}
          </p>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
            <ShieldCheck className="h-4 w-4 text-navy-900" aria-hidden="true" />
            <span>{common.assignedRoleLabelLiteral}</span>
          </div>
          <p className="font-mono text-sm font-bold text-navy-900">
            {accessContext.activeAuthorityRoleLiteral}
          </p>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
            <Activity className="h-4 w-4 text-amber-600" aria-hidden="true" />
            <span>{common.trustScoreLabelLiteral}</span>
          </div>
          <p className="font-display text-2xl font-extrabold text-slate-900">
            {accessContext.trustWeightScoreNumeric.toFixed(1)}
          </p>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
            <Clock className="h-4 w-4 text-navy-900" aria-hidden="true" />
            <span>{common.remainingTimeLabelLiteral}</span>
          </div>
          <p className="font-display text-2xl font-extrabold text-slate-900">
            {remainingDurationLiteral}
          </p>
          <p className="mt-1 font-mono text-xs text-slate-500">
            {common.correlationTraceLabelLiteral}: {opaqueTraceLiteral}
          </p>
        </article>
      </section>

      <section className="flex flex-wrap items-center gap-4">
        <GlobalActionButton
          visualIntentConfigurationLiteral="CONVERSION"
          isPolymorphicBoolean={true}
          actionIdentifierLiteral="DASHBOARD_PRIMARY_SHORTCUT"
          forensicTestIdentifier="DASHBOARD_PRIMARY_SHORTCUT"
          externalClassName="px-6 py-3.5 text-sm font-bold"
        >
          <Link href={{ pathname: `/${localeIdentifier}${primaryRouteSubpathLiteral}` }}>
            {tierLabels.primaryActionLabelLiteral}
          </Link>
        </GlobalActionButton>

        <GlobalActionButton
          visualIntentConfigurationLiteral="OUTLINE"
          isPolymorphicBoolean={true}
          actionIdentifierLiteral="DASHBOARD_SECONDARY_SHORTCUT"
          forensicTestIdentifier="DASHBOARD_SECONDARY_SHORTCUT"
          externalClassName="bg-white px-6 py-3.5 text-sm font-bold"
        >
          <Link href={{ pathname: `/${localeIdentifier}${secondaryRouteSubpathLiteral}` }}>
            {tierLabels.secondaryActionLabelLiteral}
          </Link>
        </GlobalActionButton>
      </section>
    </div>
  );
};
