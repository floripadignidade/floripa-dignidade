'use client';

/**
 * @file apps/floripa-dignidade/src/app/[locale]/observatorio/gastos-publicos/components/ObservatoryFiltersBar.tsx
 * @section Observatory UI - Multi-Criteria Filter Bar (Molecule)
 * @description Barra accesible de filtrado multi-criterio (secretaría/función, rango
 * temporal y buscador textual) con objetivos táctiles `>= 44x44 px` (WCAG 2.2 AAA).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & WCAG 2.2 AAA).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 40500.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { Filter, RotateCcw, Search } from 'lucide-react';
import React from 'react';

import type { IObservatoryI18n } from '../../i18n/ObservatoryI18n.schema';

export interface IObservatoryFiltersBarProperties {
  readonly filterLabels: IObservatoryI18n['filters'];
  readonly availableSecretariatsCollection: readonly string[];
  readonly availablePeriodsCollection: readonly string[];
  readonly searchQueryInputLiteral: string;
  readonly selectedSecretariatLiteral: string;
  readonly selectedInitialPeriodLiteral: string;
  readonly selectedFinalPeriodLiteral: string;
  readonly shownCountQuantity: number;
  readonly totalCountQuantity: number;
  readonly onSearchQueryChangeAction: (nextQueryLiteral: string) => void;
  readonly onSecretariatChangeAction: (nextSecretariatLiteral: string) => void;
  readonly onInitialPeriodChangeAction: (nextPeriodLiteral: string) => void;
  readonly onFinalPeriodChangeAction: (nextPeriodLiteral: string) => void;
  readonly onResetFiltersAction: () => void;
}

/**
 * Barra interactiva de filtros multi-criterio para auditoría ciudadana en vivo.
 */
export const ObservatoryFiltersBar: React.FC<IObservatoryFiltersBarProperties> = ({
  filterLabels,
  availableSecretariatsCollection,
  availablePeriodsCollection,
  searchQueryInputLiteral,
  selectedSecretariatLiteral,
  selectedInitialPeriodLiteral,
  selectedFinalPeriodLiteral,
  shownCountQuantity,
  totalCountQuantity,
  onSearchQueryChangeAction,
  onSecretariatChangeAction,
  onInitialPeriodChangeAction,
  onFinalPeriodChangeAction,
  onResetFiltersAction,
}) => {
  const resultsSummaryLiteral = filterLabels.resultsSummaryTemplateLiteral
    .replace('{shown}', String(shownCountQuantity))
    .replace('{total}', String(totalCountQuantity));

  return (
    <section
      aria-label={filterLabels.sectionAriaLabelLiteral}
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider text-navy-900">
          <Filter className="h-4 w-4 text-amber-600" aria-hidden="true" />
          <span>{filterLabels.sectionAriaLabelLiteral}</span>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-xs font-bold text-slate-700">
            {resultsSummaryLiteral}
          </span>
          <button
            type="button"
            onClick={onResetFiltersAction}
            className="touch-target-min inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{filterLabels.resetFiltersLabelLiteral}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <label
            htmlFor="observatory-filter-search"
            className="mb-1 block text-xs font-bold text-slate-800"
          >
            {filterLabels.searchLabelLiteral}
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-500"
              aria-hidden="true"
            />
            <input
              id="observatory-filter-search"
              type="search"
              value={searchQueryInputLiteral}
              onChange={(event) => onSearchQueryChangeAction(event.target.value)}
              placeholder={filterLabels.searchPlaceholderLiteral}
              className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 focus:border-navy-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="observatory-filter-secretariat"
            className="mb-1 block text-xs font-bold text-slate-800"
          >
            {filterLabels.secretariatLabelLiteral}
          </label>
          <select
            id="observatory-filter-secretariat"
            value={selectedSecretariatLiteral}
            onChange={(event) => onSecretariatChangeAction(event.target.value)}
            className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-navy-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
          >
            <option value="ALL">{filterLabels.allSecretariatsLabelLiteral}</option>
            {availableSecretariatsCollection.map((secretariatLiteral) => (
              <option key={secretariatLiteral} value={secretariatLiteral}>
                {secretariatLiteral}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="observatory-filter-period-start"
            className="mb-1 block text-xs font-bold text-slate-800"
          >
            {filterLabels.periodStartLabelLiteral}
          </label>
          <select
            id="observatory-filter-period-start"
            value={selectedInitialPeriodLiteral}
            onChange={(event) => onInitialPeriodChangeAction(event.target.value)}
            className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-navy-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
          >
            <option value="ALL">{filterLabels.allPeriodsLabelLiteral}</option>
            {availablePeriodsCollection.map((periodLiteral) => (
              <option key={periodLiteral} value={periodLiteral}>
                {periodLiteral}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="observatory-filter-period-end"
            className="mb-1 block text-xs font-bold text-slate-800"
          >
            {filterLabels.periodEndLabelLiteral}
          </label>
          <select
            id="observatory-filter-period-end"
            value={selectedFinalPeriodLiteral}
            onChange={(event) => onFinalPeriodChangeAction(event.target.value)}
            className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-navy-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
          >
            <option value="ALL">{filterLabels.allPeriodsLabelLiteral}</option>
            {availablePeriodsCollection.map((periodLiteral) => (
              <option key={periodLiteral} value={periodLiteral}>
                {periodLiteral}
              </option>
            ))}
          </select>
        </div>
      </div>
    </section>
  );
};
