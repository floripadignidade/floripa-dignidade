'use client';

/**
 * @file apps/floripa-dignidade/src/app/[locale]/observatorio/gastos-publicos/components/ObservatoryChartsSection.tsx
 * @section Observatory UI - Vector Charts Grid (Molecule)
 * @description Ensambla las visualizaciones vectoriales SVG accesibles (`AccessibleBarChart`
 * y `BudgetTrendLine`) con textos localizados desde `ObservatoryI18nSchema`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & WCAG 2.2 AAA).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 40500.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import React from 'react';

import {
  AccessibleBarChart,
  BudgetTrendLine,
  type IAccessibleBarChartItem,
  type IBudgetTrendLinePoint,
} from '@floripa-dignidade/shared-ui-foundry';

import type { IObservatoryI18n } from '../../i18n/ObservatoryI18n.schema';

interface IObservatoryChartsSectionProperties {
  readonly categoryBarsCollection: readonly IAccessibleBarChartItem[];
  readonly monthlyTrendPointsCollection: readonly IBudgetTrendLinePoint[];
  readonly chartsLabels: IObservatoryI18n['charts'];
  readonly emptyNoticeLiteral: string;
}

/**
 * Grilla responsiva de gráficos vectoriales SVG puros para el Observatorio.
 */
export const ObservatoryChartsSection: React.FC<IObservatoryChartsSectionProperties> = ({
  categoryBarsCollection,
  monthlyTrendPointsCollection,
  chartsLabels,
  emptyNoticeLiteral,
}) => {
  return (
    <section
      aria-label={chartsLabels.sectionAriaLabelLiteral}
      className="grid grid-cols-1 gap-6 lg:grid-cols-2"
    >
      <AccessibleBarChart
        titleLiteral={chartsLabels.barChartTitleLiteral}
        descriptionLiteral={chartsLabels.barChartDescriptionLiteral}
        categoryColumnLabelLiteral={chartsLabels.barChartCategoryHeaderLiteral}
        valueColumnLabelLiteral={chartsLabels.barChartValueHeaderLiteral}
        emptyNoticeLiteral={emptyNoticeLiteral}
        itemsCollection={categoryBarsCollection}
      />

      <BudgetTrendLine
        titleLiteral={chartsLabels.trendChartTitleLiteral}
        descriptionLiteral={chartsLabels.trendChartDescriptionLiteral}
        periodColumnLabelLiteral={chartsLabels.trendChartPeriodHeaderLiteral}
        valueColumnLabelLiteral={chartsLabels.trendChartValueHeaderLiteral}
        emptyNoticeLiteral={emptyNoticeLiteral}
        pointsCollection={monthlyTrendPointsCollection}
      />
    </section>
  );
};
