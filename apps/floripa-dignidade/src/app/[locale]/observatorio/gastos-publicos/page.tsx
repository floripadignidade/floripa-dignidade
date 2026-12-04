/**
 * @file apps/floripa-dignidade/src/app/[locale]/observatorio/gastos-publicos/page.tsx
 * @section Observatory Page - Public Expenditure Dashboard
 * @description Orquestador Server-Side (`force-dynamic`) del Observatorio de Gastos Públicos.
 * Ejecuta `ValidateObservatoryAccess` fuera de `try/catch` y `TraceExecutionTime`, calcula
 * riesgo cognitivo en vivo con `@floripa-dignidade/health-analysis-engine`, expone métricas
 * y gráficos SVG agregados al público general y habilita filtros multi-criterio + tabla
 * nominal + exportación CSV para sesiones verificadas (`IDENTITY_REGISTERED`+) sin filtrar filas.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & LGPD).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179, ISO/IEC 25010 y WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { Metadata } from 'next';

import {
  DEFAULT_LOCALE_IDENTIFIER,
  type IPublicExpenditure,
  PublicExpenditureSchema,
  SupportedLocaleSchema,
} from '@floripa-dignidade/contracts';
import {
  GetCertifiedBaselineFiscalRecords,
  SyncMunicipalityExpenditure,
} from '@floripa-dignidade/data-ingestion-engine';
import { MaskCitizenIdentity } from '@floripa-dignidade/shared-utility';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import type { IExpenditureRowPresentationItem } from './components/ExpenditureTableRow';
import { ObservatoryChartsSection } from './components/ObservatoryChartsSection';
import { ObservatoryCognitiveRiskBadge } from './components/ObservatoryCognitiveRiskBadge';
import { ObservatoryInteractiveDashboard } from './components/ObservatoryInteractiveDashboard';
import { ObservatoryInteractiveHeader } from './components/ObservatoryInteractiveHeader';
import { ObservatoryMetricsGrid } from './components/ObservatoryMetricsGrid';
import { ObservatoryRestrictedBreakdownCard } from './components/ObservatoryRestrictedBreakdownCard';
import { BuildObservatoryChartSeries } from './logic/BuildObservatoryChartSeries';
import { BuildObservatoryMetadata } from './logic/BuildObservatoryMetadata';
import { CalculateObservatoryMetrics } from './logic/CalculateObservatoryMetrics';
import { EvaluateObservatoryCognitiveRisk } from './logic/EvaluateObservatoryCognitiveRisk';
import { LoadObservatoryDictionary } from './logic/LoadObservatoryDictionary';
import { ValidateObservatoryAccess } from './logic/ValidateObservatoryAccess';

export const dynamic = 'force-dynamic';

interface IObservatoryPageProperties {
  readonly params: Promise<{ readonly locale: string }>;
}

const OBSERVATORY_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('OBSERVATORY_DASHBOARD_PAGE');
const RENDER_TRACE_OPERATION_CODE = OperationCodeSchema.parse('RENDER_OBSERVATORY_PAGE');
const SYNC_DEGRADED_OPERATION_CODE = OperationCodeSchema.parse(
  'OBSERVATORY_SYNC_DEGRADED_FALLBACK',
);

const certifyBaselineFiscalFallbackAction = (): readonly IPublicExpenditure[] =>
  GetCertifiedBaselineFiscalRecords().flatMap((rawRecordCandidate) => {
    const parsedRecordResult = PublicExpenditureSchema.safeParse(rawRecordCandidate);
    return parsedRecordResult.success ? [parsedRecordResult.data] : [];
  });

const buildMaskedPresentationRowsAction = async (
  fiscalRecordsCollection: readonly IPublicExpenditure[],
  correlationIdentifier: CorrelationIdentifier,
): Promise<readonly IExpenditureRowPresentationItem[]> =>
  await Promise.all(
    fiscalRecordsCollection.map(async (expenditureRecord) => {
      const maskedDocumentLiteral = await MaskCitizenIdentity(
        {
          rawIdentityLiteral: expenditureRecord.providerMetadata.taxIdentificationNumber,
          maskingStrategyLiteral: 'BRAZILIAN_DOCUMENT',
        },
        correlationIdentifier,
      );

      return Object.freeze({
        expenditureRecord,
        maskedDocumentLiteral,
      });
    }),
  );

export const generateMetadata = async ({
  params,
}: IObservatoryPageProperties): Promise<Metadata> => {
  const { locale: requestedLocaleCandidate } = await params;
  return await BuildObservatoryMetadata(requestedLocaleCandidate);
};

/**
 * Orquestador RSC del Observatorio con acceso diferenciado, gráficos SVG e IA en vivo.
 */
export default async function PublicExpenditureObservatoryPage({
  params,
}: IObservatoryPageProperties) {
  const correlationIdentifier = ResolveCorrelationIdentifier();
  const { locale: requestedLocaleCandidate } = await params;

  const localeValidationResult = SupportedLocaleSchema.safeParse(requestedLocaleCandidate);
  const validatedLocaleLiteral = localeValidationResult.success
    ? localeValidationResult.data
    : DEFAULT_LOCALE_IDENTIFIER;

  const accessContext = await ValidateObservatoryAccess(validatedLocaleLiteral, {
    correlationIdentifier,
  });

  return await TraceExecutionTime(
    OBSERVATORY_MODULE_IDENTIFIER,
    RENDER_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async () => {
      const dictionarySnapshot = await LoadObservatoryDictionary(validatedLocaleLiteral);
      let fiscalRecordsCollection: readonly IPublicExpenditure[];

      try {
        fiscalRecordsCollection = await SyncMunicipalityExpenditure({
          municipalitySlugLiteral: 'florianopolis',
          periodRange: {
            initialMonthYearLiteral: '01/2026',
            finalMonthYearLiteral: '04/2026',
          },
          correlationIdentifier,
        });
      } catch (caughtSyncError: unknown) {
        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'WARNING',
          moduleIdentifierLiteral: OBSERVATORY_MODULE_IDENTIFIER,
          operationCodeLiteral: SYNC_DEGRADED_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral:
            'Fallo consultando datos fiscales externos; activada contingencia certificada.',
          semanticIntentTag: 'OBSERVATORY_RESILIENT_FALLBACK',
          contextMetadataSnapshot: Object.freeze({
            validatedLocaleLiteral,
            errorTraceLiteral:
              caughtSyncError instanceof Error ? caughtSyncError.message : String(caughtSyncError),
          }),
        });

        fiscalRecordsCollection = certifyBaselineFiscalFallbackAction();
      }

      const metricsSnapshot = CalculateObservatoryMetrics(fiscalRecordsCollection);
      const cognitiveRiskSnapshot = await EvaluateObservatoryCognitiveRisk(
        metricsSnapshot,
        fiscalRecordsCollection,
        validatedLocaleLiteral,
        dictionarySnapshot.cognitiveRisk.fallbackSummaryLiteral,
        correlationIdentifier,
      );

      if (accessContext.canViewDetailedBreakdownBoolean) {
        const maskedRowsCollection = await buildMaskedPresentationRowsAction(
          fiscalRecordsCollection,
          correlationIdentifier,
        );

        return (
          <div className="container-standard py-12">
            <ObservatoryInteractiveDashboard
              rowsCollection={maskedRowsCollection}
              localeIdentifier={validatedLocaleLiteral}
              dictionarySnapshot={dictionarySnapshot}
              cognitiveRiskSnapshot={cognitiveRiskSnapshot}
              canExportForensicDataBoolean={accessContext.canExportForensicDataBoolean}
            />
          </div>
        );
      }

      const aggregatedChartsSnapshot = BuildObservatoryChartSeries(fiscalRecordsCollection);

      return (
        <div className="container-standard space-y-10 py-12">
          <div className="space-y-4">
            <ObservatoryInteractiveHeader
              headlineTitleLiteral={dictionarySnapshot.hero.headlineTitleLiteral}
              subtitleDescriptionLiteral={dictionarySnapshot.hero.subtitleDescriptionLiteral}
              exportButtonLabelLiteral={dictionarySnapshot.hero.exportButtonLabelLiteral}
              csvColumns={dictionarySnapshot.table.csvColumns}
              sanitizedRecordsCollection={[]}
              localeIdentifier={validatedLocaleLiteral}
              canExportForensicDataBoolean={false}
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
            categoryBarsCollection={aggregatedChartsSnapshot.categoryBarsCollection}
            monthlyTrendPointsCollection={aggregatedChartsSnapshot.monthlyTrendPointsCollection}
            chartsLabels={dictionarySnapshot.charts}
            emptyNoticeLiteral={dictionarySnapshot.filters.emptyResultsLiteral}
          />

          <ObservatoryRestrictedBreakdownCard
            localeIdentifier={validatedLocaleLiteral}
            restrictedAccessLabels={dictionarySnapshot.restrictedAccess}
          />
        </div>
      );
    },
  );
}
