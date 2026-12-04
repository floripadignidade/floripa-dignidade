'use client';

/**
 * @file apps/floripa-dignidade/src/app/[locale]/observatorio/gastos-publicos/components/ObservatoryInteractiveDashboard.tsx
 * @section Observatory UI - Client Interactive Dashboard & Multi-Criteria Explorer
 * @description Orquestador interactivo para ciudadanos verificados (`IDENTITY_REGISTERED`+).
 * Aplica filtros por secretaría/función, rango temporal y búsqueda con debounce (`200 ms`)
 * vía `useMemo`, actualizando KPIs, gráficos SVG (`AccessibleBarChart` / `BudgetTrendLine`),
 * tabla presupuestaria enmascarada y exportación CSV segura.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & LGPD).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import React, { useEffect, useMemo, useState } from 'react';

import type { TSupportedLocale } from '@floripa-dignidade/contracts';

import type { IObservatoryI18n } from '../../i18n/ObservatoryI18n.schema';
import { BuildObservatoryChartSeries } from '../logic/BuildObservatoryChartSeries';
import { CalculateObservatoryMetrics } from '../logic/CalculateObservatoryMetrics';
import type { IObservatoryCognitiveRiskSnapshot } from '../logic/EvaluateObservatoryCognitiveRisk';
import { ExpenditureTable } from './ExpenditureTable';
import type { IExpenditureRowPresentationItem } from './ExpenditureTableRow';
import { ObservatoryChartsSection } from './ObservatoryChartsSection';
import { ObservatoryCognitiveRiskBadge } from './ObservatoryCognitiveRiskBadge';
import { ObservatoryFiltersBar } from './ObservatoryFiltersBar';
import {
  type ISanitizedObservatoryExportRecord,
  ObservatoryInteractiveHeader,
} from './ObservatoryInteractiveHeader';
import { ObservatoryMetricsGrid } from './ObservatoryMetricsGrid';

interface IObservatoryInteractiveDashboardProperties {
  readonly rowsCollection: readonly IExpenditureRowPresentationItem[];
  readonly localeIdentifier: TSupportedLocale;
  readonly dictionarySnapshot: IObservatoryI18n;
  readonly cognitiveRiskSnapshot: IObservatoryCognitiveRiskSnapshot;
  readonly canExportForensicDataBoolean: boolean;
}

const SEARCH_DEBOUNCE_DELAY_MILLISECONDS_QUANTITY = 200;

/**
 * Panel cívico interactivo completo para cuentas verificadas del Observatorio.
 */
export const ObservatoryInteractiveDashboard: React.FC<
  IObservatoryInteractiveDashboardProperties
> = ({
  rowsCollection,
  localeIdentifier,
  dictionarySnapshot,
  cognitiveRiskSnapshot,
  canExportForensicDataBoolean,
}) => {
  const [searchQueryInputLiteral, setSearchQueryInputLiteral] = useState<string>('');
  const [debouncedQueryLiteral, setDebouncedQueryLiteral] = useState<string>('');
  const [selectedSecretariatLiteral, setSelectedSecretariatLiteral] = useState<string>('ALL');
  const [selectedInitialPeriodLiteral, setSelectedInitialPeriodLiteral] = useState<string>('ALL');
  const [selectedFinalPeriodLiteral, setSelectedFinalPeriodLiteral] = useState<string>('ALL');

  useEffect(() => {
    const timerHandle = setTimeout(() => {
      setDebouncedQueryLiteral(searchQueryInputLiteral.trim().toLowerCase());
    }, SEARCH_DEBOUNCE_DELAY_MILLISECONDS_QUANTITY);

    return () => {
      clearTimeout(timerHandle);
    };
  }, [searchQueryInputLiteral]);

  const { availableSecretariatsCollection, availablePeriodsCollection } = useMemo(() => {
    const secretariatsSet = new Set<string>();
    const periodsSet = new Set<string>();

    for (const rowItem of rowsCollection) {
      secretariatsSet.add(rowItem.expenditureRecord.functionalCategory.functionNameLiteral);
      const periodLiteral = rowItem.expenditureRecord.auditMetadata.extractionTimestampISO.slice(
        0,
        7,
      );
      if (/^\d{4}-\d{2}$/.test(periodLiteral)) {
        periodsSet.add(periodLiteral);
      }
    }

    return {
      availableSecretariatsCollection: Array.from(secretariatsSet).sort(),
      availablePeriodsCollection: Array.from(periodsSet).sort(),
    };
  }, [rowsCollection]);

  const filteredRowsCollection = useMemo(() => {
    return rowsCollection.filter(({ expenditureRecord, maskedDocumentLiteral }) => {
      if (
        selectedSecretariatLiteral !== 'ALL' &&
        expenditureRecord.functionalCategory.functionNameLiteral !== selectedSecretariatLiteral
      ) {
        return false;
      }

      const periodLiteral = expenditureRecord.auditMetadata.extractionTimestampISO.slice(0, 7);
      if (selectedInitialPeriodLiteral !== 'ALL' && periodLiteral < selectedInitialPeriodLiteral) {
        return false;
      }
      if (selectedFinalPeriodLiteral !== 'ALL' && periodLiteral > selectedFinalPeriodLiteral) {
        return false;
      }

      if (debouncedQueryLiteral.length > 0) {
        const searchableTextLiteral = [
          expenditureRecord.providerMetadata.legalNameLiteral,
          maskedDocumentLiteral,
          expenditureRecord.functionalCategory.functionNameLiteral,
          expenditureRecord.serviceDescriptionLiteral,
          expenditureRecord.targetTerritoryIdentifier,
        ]
          .join(' ')
          .toLowerCase();

        if (!searchableTextLiteral.includes(debouncedQueryLiteral)) {
          return false;
        }
      }

      return true;
    });
  }, [
    debouncedQueryLiteral,
    rowsCollection,
    selectedFinalPeriodLiteral,
    selectedInitialPeriodLiteral,
    selectedSecretariatLiteral,
  ]);

  const { metricsSnapshot, chartSeriesSnapshot, sanitizedExportRecordsCollection } = useMemo(() => {
    const filteredRecords = filteredRowsCollection.map((rowItem) => rowItem.expenditureRecord);
    const metrics = CalculateObservatoryMetrics(filteredRecords);
    const series = BuildObservatoryChartSeries(filteredRecords);

    const exportRecords: readonly ISanitizedObservatoryExportRecord[] = canExportForensicDataBoolean
      ? filteredRowsCollection.map(({ expenditureRecord, maskedDocumentLiteral }) =>
          Object.freeze({
            organizationNameLiteral: expenditureRecord.providerMetadata.legalNameLiteral,
            maskedDocumentLiteral,
            expenditureCategoryLiteral: expenditureRecord.functionalCategory.functionNameLiteral,
            territoryIdentifierLiteral: expenditureRecord.targetTerritoryIdentifier,
            allocatedAmountNumeric: expenditureRecord.totalExecutedAmountNumeric,
            anomalyScoreNumeric: expenditureRecord.auditMetadata.lastAnomalyScoreNumeric,
            referencePeriodLiteral: expenditureRecord.auditMetadata.extractionTimestampISO.slice(
              0,
              7,
            ),
          }),
        )
      : [];

    return {
      metricsSnapshot: metrics,
      chartSeriesSnapshot: series,
      sanitizedExportRecordsCollection: exportRecords,
    };
  }, [canExportForensicDataBoolean, filteredRowsCollection]);

  const handleResetFiltersAction = (): void => {
    setSearchQueryInputLiteral('');
    setDebouncedQueryLiteral('');
    setSelectedSecretariatLiteral('ALL');
    setSelectedInitialPeriodLiteral('ALL');
    setSelectedFinalPeriodLiteral('ALL');
  };

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <ObservatoryInteractiveHeader
          headlineTitleLiteral={dictionarySnapshot.hero.headlineTitleLiteral}
          subtitleDescriptionLiteral={dictionarySnapshot.hero.subtitleDescriptionLiteral}
          exportButtonLabelLiteral={dictionarySnapshot.hero.exportButtonLabelLiteral}
          csvColumns={dictionarySnapshot.table.csvColumns}
          sanitizedRecordsCollection={sanitizedExportRecordsCollection}
          localeIdentifier={localeIdentifier}
          canExportForensicDataBoolean={canExportForensicDataBoolean}
          restrictedExportHintLiteral={dictionarySnapshot.restrictedAccess.badgeLabelLiteral}
        />

        <ObservatoryCognitiveRiskBadge
          riskSnapshot={cognitiveRiskSnapshot}
          riskLabels={dictionarySnapshot.cognitiveRisk}
        />
      </div>

      <ObservatoryMetricsGrid
        metricsSnapshot={metricsSnapshot}
        metricsLabels={dictionarySnapshot.metrics}
      />

      <ObservatoryChartsSection
        categoryBarsCollection={chartSeriesSnapshot.categoryBarsCollection}
        monthlyTrendPointsCollection={chartSeriesSnapshot.monthlyTrendPointsCollection}
        chartsLabels={dictionarySnapshot.charts}
        emptyNoticeLiteral={dictionarySnapshot.filters.emptyResultsLiteral}
      />

      <ObservatoryFiltersBar
        filterLabels={dictionarySnapshot.filters}
        availableSecretariatsCollection={availableSecretariatsCollection}
        availablePeriodsCollection={availablePeriodsCollection}
        searchQueryInputLiteral={searchQueryInputLiteral}
        selectedSecretariatLiteral={selectedSecretariatLiteral}
        selectedInitialPeriodLiteral={selectedInitialPeriodLiteral}
        selectedFinalPeriodLiteral={selectedFinalPeriodLiteral}
        shownCountQuantity={filteredRowsCollection.length}
        totalCountQuantity={rowsCollection.length}
        onSearchQueryChangeAction={setSearchQueryInputLiteral}
        onSecretariatChangeAction={setSelectedSecretariatLiteral}
        onInitialPeriodChangeAction={setSelectedInitialPeriodLiteral}
        onFinalPeriodChangeAction={setSelectedFinalPeriodLiteral}
        onResetFiltersAction={handleResetFiltersAction}
      />

      {filteredRowsCollection.length > 0 ? (
        <ExpenditureTable
          rowsCollection={filteredRowsCollection}
          localeIdentifier={localeIdentifier}
          tableLabels={dictionarySnapshot.table}
        />
      ) : (
        <section className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="text-sm font-semibold text-slate-700">
            {dictionarySnapshot.filters.emptyResultsLiteral}
          </p>
        </section>
      )}
    </div>
  );
};
