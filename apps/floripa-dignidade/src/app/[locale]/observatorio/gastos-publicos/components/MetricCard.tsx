/**
 * @file apps/floripa-dignidade/src/app/[locale]/observatorio/gastos-publicos/components/MetricCard.tsx
 * @section Observatory UI - Atomic Metric Card
 * @description Átomo presentacional para KPIs fiscales del Observatorio con paleta
 * institucional ADR 0029 y contraste WCAG 2.2 AAA.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & WCAG 2.2 AAA).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { ReactNode } from 'react';

import { GlobalStyleClassMerger } from '@floripa-dignidade/shared-utility';

interface IMetricCardProperties {
  readonly labelLiteral: string;
  readonly valueLiteral: string;
  readonly iconNode: ReactNode;
  readonly subtitleLiteral?: string;
  readonly isWarningStateBoolean?: boolean;
  readonly externalClassName?: string;
}

/**
 * Tarjeta atómica de indicador cuantitativo fiscal.
 */
export const MetricCard = ({
  labelLiteral,
  valueLiteral,
  iconNode,
  subtitleLiteral,
  isWarningStateBoolean = false,
  externalClassName,
}: IMetricCardProperties) => {
  return (
    <div
      className={GlobalStyleClassMerger(
        'flex flex-col justify-between rounded-xl border bg-white p-6 shadow-sm transition-all duration-200 hover:shadow-md',
        isWarningStateBoolean ? 'border-amber-500/40 bg-amber-500/5' : 'border-slate-200',
        externalClassName,
      )}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
          {labelLiteral}
        </span>
        <div
          className={GlobalStyleClassMerger(
            'rounded-lg p-2',
            isWarningStateBoolean ? 'bg-amber-500/15 text-amber-600' : 'bg-navy-50 text-navy-900',
          )}
          aria-hidden="true"
        >
          {iconNode}
        </div>
      </div>

      <div className="mt-4">
        <div className="font-display text-2xl font-extrabold tracking-tight text-navy-900 sm:text-3xl">
          {valueLiteral}
        </div>
        {subtitleLiteral && (
          <p className="mt-1 text-xs font-medium text-slate-600">{subtitleLiteral}</p>
        )}
      </div>
    </div>
  );
};
