/**
 * @file apps/floripa-dignidade/src/app/[locale]/observatorio/gastos-publicos/page.tsx
 * @section Observatory Page - Public Expenditure Dashboard
 * @description Orquestador Server-Side (`force-dynamic`) del Observatorio de Gastos Públicos.
 * Ejecuta `ValidateObservatoryAccess` fuera de `try/catch` y `TraceExecutionTime` para
 * preservar `NEXT_REDIRECT`, enmascara documentos LGPD una sola vez en servidor y ensambla
 * cabecera exportable CSV, métricas dinámicas y tabla localizada.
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
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { ExpenditureTable } from './components/ExpenditureTable';
import type { IExpenditureRowPresentationItem } from './components/ExpenditureTableRow';
import {
  type ISanitizedObservatoryExportRecord,
  ObservatoryInteractiveHeader,
} from './components/ObservatoryInteractiveHeader';
import { ObservatoryMetricsGrid } from './components/ObservatoryMetricsGrid';
import { BuildObservatoryMetadata } from './logic/BuildObservatoryMetadata';
import { CalculateObservatoryMetrics } from './logic/CalculateObservatoryMetrics';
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

export const generateMetadata = async ({
  params,
}: IObservatoryPageProperties): Promise<Metadata> => {
  const { locale: requestedLocaleCandidate } = await params;
  return await BuildObservatoryMetadata(requestedLocaleCandidate);
};

/**
 * Orquestador RSC del Observatorio de Gastos Públicos con degradación controlada ante fallos externos.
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

  await ValidateObservatoryAccess(validatedLocaleLiteral, { correlationIdentifier });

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

      const maskedRowsCollection: readonly IExpenditureRowPresentationItem[] = await Promise.all(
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

      const sanitizedExportRecordsCollection: readonly ISanitizedObservatoryExportRecord[] =
        maskedRowsCollection.map(({ expenditureRecord, maskedDocumentLiteral }) =>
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
        );

      const metricsSnapshot = CalculateObservatoryMetrics(fiscalRecordsCollection);

      return (
        <div className="container-standard space-y-12 py-12">
          <ObservatoryInteractiveHeader
            headlineTitleLiteral={dictionarySnapshot.hero.headlineTitleLiteral}
            subtitleDescriptionLiteral={dictionarySnapshot.hero.subtitleDescriptionLiteral}
            exportButtonLabelLiteral={dictionarySnapshot.hero.exportButtonLabelLiteral}
            csvColumns={dictionarySnapshot.table.csvColumns}
            sanitizedRecordsCollection={sanitizedExportRecordsCollection}
            localeIdentifier={validatedLocaleLiteral}
          />

          <ObservatoryMetricsGrid
            metricsSnapshot={metricsSnapshot}
            metricsLabels={dictionarySnapshot.metrics}
          />

          <ExpenditureTable
            rowsCollection={maskedRowsCollection}
            localeIdentifier={validatedLocaleLiteral}
            tableLabels={dictionarySnapshot.table}
          />
        </div>
      );
    },
  );
}
