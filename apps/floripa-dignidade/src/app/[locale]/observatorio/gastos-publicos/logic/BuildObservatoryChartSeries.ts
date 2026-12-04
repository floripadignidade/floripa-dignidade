/**
 * @file apps/floripa-dignidade/src/app/[locale]/observatorio/gastos-publicos/logic/BuildObservatoryChartSeries.ts
 * @section Observatory Logic - Pure Vector Chart Series Aggregator (Atom)
 * @description Transforma colecciones de partidas presupuestarias en series agregadas
 * sin PII para `AccessibleBarChart` (por secretaría/función) y `BudgetTrendLine` (por mes).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Isomorphic).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { IPublicExpenditure } from '@floripa-dignidade/contracts';
import type {
  IAccessibleBarChartItem,
  IBudgetTrendLinePoint,
} from '@floripa-dignidade/shared-ui-foundry';

export interface IObservatoryChartSeriesSnapshot {
  readonly categoryBarsCollection: readonly IAccessibleBarChartItem[];
  readonly monthlyTrendPointsCollection: readonly IBudgetTrendLinePoint[];
}

const formatCompactBrlCurrencyLiteral = (amountNumeric: number): string =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  }).format(amountNumeric);

/**
 * Construye series agregadas para los gráficos SVG del Observatorio sin exponer PII.
 */
export const BuildObservatoryChartSeries = (
  fiscalRecordsCollection: readonly IPublicExpenditure[],
): IObservatoryChartSeriesSnapshot => {
  const categoryTotalsMap = new Map<string, number>();
  const monthlyTotalsMap = new Map<string, number>();

  for (const recordItem of fiscalRecordsCollection) {
    const categoryKeyLiteral = recordItem.functionalCategory.functionNameLiteral;
    categoryTotalsMap.set(
      categoryKeyLiteral,
      (categoryTotalsMap.get(categoryKeyLiteral) ?? 0) + recordItem.totalExecutedAmountNumeric,
    );

    const periodKeyLiteral = recordItem.auditMetadata.extractionTimestampISO.slice(0, 7);
    if (/^\d{4}-\d{2}$/.test(periodKeyLiteral)) {
      monthlyTotalsMap.set(
        periodKeyLiteral,
        (monthlyTotalsMap.get(periodKeyLiteral) ?? 0) + recordItem.totalExecutedAmountNumeric,
      );
    }
  }

  const categoryBarsCollection: readonly IAccessibleBarChartItem[] = Object.freeze(
    Array.from(categoryTotalsMap.entries())
      .sort((entryA, entryB) => entryB[1] - entryA[1])
      .slice(0, 6)
      .map(([labelLiteral, valueNumeric]) =>
        Object.freeze({
          labelLiteral,
          valueNumeric,
          formattedValueLiteral: formatCompactBrlCurrencyLiteral(valueNumeric),
        }),
      ),
  );

  const monthlyTrendPointsCollection: readonly IBudgetTrendLinePoint[] = Object.freeze(
    Array.from(monthlyTotalsMap.entries())
      .sort((entryA, entryB) => entryA[0].localeCompare(entryB[0]))
      .map(([periodLabelLiteral, valueNumeric]) =>
        Object.freeze({
          periodLabelLiteral,
          valueNumeric,
          formattedValueLiteral: formatCompactBrlCurrencyLiteral(valueNumeric),
        }),
      ),
  );

  return Object.freeze({
    categoryBarsCollection,
    monthlyTrendPointsCollection,
  });
};
