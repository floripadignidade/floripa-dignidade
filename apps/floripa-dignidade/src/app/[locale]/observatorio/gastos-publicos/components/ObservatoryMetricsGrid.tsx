/**
 * @file apps/floripa-dignidade/src/app/[locale]/observatorio/gastos-publicos/components/ObservatoryMetricsGrid.tsx
 * @section Observatory UI - Metrics Dashboard Grid (Molecule)
 * @description Grilla de indicadores calculados dinámicamente desde las partidas
 * fiscales reales (volumen BRL, cobertura territorial real y tasa de conformidad fiscal)
 * sin métricas ni etiquetas fijas.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { Activity, DollarSign, MapPin } from 'lucide-react';

import type { IObservatoryI18n } from '../../i18n/ObservatoryI18n.schema';
import type { IObservatoryMetricsResult } from '../logic/CalculateObservatoryMetrics';
import { MetricCard } from './MetricCard';

interface IObservatoryMetricsGridProperties {
  readonly metricsSnapshot: IObservatoryMetricsResult;
  readonly metricsLabels: IObservatoryI18n['metrics'];
}

/**
 * Grilla de KPIs financieros, territoriales y de cumplimiento algorítmico.
 */
export const ObservatoryMetricsGrid = ({
  metricsSnapshot,
  metricsLabels,
}: IObservatoryMetricsGridProperties) => {
  const formattedTotalVolumeLiteral = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  }).format(metricsSnapshot.totalAuditedAmountNumeric);

  const territorialCoverageLiteral = metricsLabels.territorialCoverageTemplateLiteral.replace(
    '{count}',
    String(metricsSnapshot.uniqueTerritoriesCountQuantity),
  );

  const nominalRecordsQuantity = Math.max(
    0,
    metricsSnapshot.recordsCountQuantity - metricsSnapshot.anomalyCountQuantity,
  );
  const compliancePercentageNumeric =
    metricsSnapshot.recordsCountQuantity > 0
      ? Math.round((nominalRecordsQuantity / metricsSnapshot.recordsCountQuantity) * 100)
      : 100;

  return (
    <section
      aria-label={metricsLabels.dashboardAriaLabelLiteral}
      className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
    >
      <MetricCard
        labelLiteral={metricsLabels.totalVolumeLabelLiteral}
        valueLiteral={formattedTotalVolumeLiteral}
        iconNode={<DollarSign className="h-5 w-5" />}
      />

      <MetricCard
        labelLiteral={metricsLabels.territorialCoverageLabelLiteral}
        valueLiteral={territorialCoverageLiteral}
        iconNode={<MapPin className="h-5 w-5" />}
      />

      <MetricCard
        labelLiteral={metricsLabels.algorithmHealthLabelLiteral}
        valueLiteral={`${compliancePercentageNumeric}%`}
        subtitleLiteral={metricsLabels.algorithmHealthSubtitleLiteral}
        isWarningStateBoolean={metricsSnapshot.anomalyCountQuantity > 0}
        iconNode={<Activity className="h-5 w-5" />}
      />
    </section>
  );
};
