'use client';

/**
 * @file apps/content-manager-system/src/app/(app)/components/CmsTelemetryLogsViewer.tsx
 * @section CMS UI Organism - Forensic Telemetry SRE Viewer
 * @description Consola interactiva accesible (WCAG 2.2 AAA) para consultar en vivo
 * `public.system_telemetry_logs` mediante `/api/sre/telemetry` con filtro por severidad
 * (`CRITICAL`, `ERROR`, `WARNING`, `ALL`), paginación acotada (`limit=20`) e inspección modal.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0029).
 * Normas: ISO/IEC 11179, ISO/IEC 25010, ISO/IEC 27001, LGPD y W3C WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { Activity, AlertTriangle, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import React, { useCallback, useState } from 'react';

import type {
  ICmsTelemetryLogEntry,
  ICmsTelemetryLogsPage,
  TCmsTelemetrySeverityFilter,
} from '../../../infrastructure/telemetry/schemas/CmsTelemetryViewer.schema';
import { CmsTelemetryDetailModal } from './CmsTelemetryDetailModal';
import { CmsTelemetryTableRows } from './CmsTelemetryTableRows';

interface ICmsTelemetryLogsViewerProperties {
  readonly initialTelemetryPageSnapshot: ICmsTelemetryLogsPage;
}

const SEVERITY_FILTER_OPTIONS_COLLECTION: readonly {
  readonly valueLiteral: TCmsTelemetrySeverityFilter;
  readonly labelLiteral: string;
}[] = Object.freeze([
  { valueLiteral: 'ALL', labelLiteral: 'ALL (Todos)' },
  { valueLiteral: 'CRITICAL', labelLiteral: 'CRITICAL' },
  { valueLiteral: 'ERROR', labelLiteral: 'ERROR' },
  { valueLiteral: 'WARNING', labelLiteral: 'WARNING' },
]);

/**
 * Visor forense interactivo de eventos SRE en `system_telemetry_logs`.
 *
 * @param propertiesSnapshot - Página inicial hidratada en servidor.
 * @returns {React.ReactElement} Panel interactivo accesible de telemetría SRE.
 */
export const CmsTelemetryLogsViewer: React.FC<ICmsTelemetryLogsViewerProperties> = ({
  initialTelemetryPageSnapshot,
}) => {
  const [telemetryPageSnapshot, setTelemetryPageSnapshot] = useState<ICmsTelemetryLogsPage>(
    initialTelemetryPageSnapshot,
  );
  const [isLoadingBoolean, setIsLoadingBoolean] = useState(false);
  const [errorMessageLiteral, setErrorMessageLiteral] = useState<string | null>(null);
  const [selectedLogEntry, setSelectedLogEntry] = useState<ICmsTelemetryLogEntry | null>(null);

  const loadTelemetryPageAction = useCallback(
    async (
      nextSeverityFilterLiteral: TCmsTelemetrySeverityFilter,
      nextPageNumberQuantity: number,
    ): Promise<void> => {
      setIsLoadingBoolean(true);
      setErrorMessageLiteral(null);

      try {
        const queryStringLiteral = `severity=${encodeURIComponent(nextSeverityFilterLiteral)}&page=${nextPageNumberQuantity}`;
        const telemetryResponse = await fetch(`/api/sre/telemetry?${queryStringLiteral}`, {
          method: 'GET',
          credentials: 'include',
          signal: AbortSignal.timeout(8000),
        });

        if (!telemetryResponse.ok) {
          throw new Error(`HTTP_${telemetryResponse.status}`);
        }

        const nextSnapshot = (await telemetryResponse.json()) as ICmsTelemetryLogsPage;
        setTelemetryPageSnapshot(nextSnapshot);
      } catch {
        setErrorMessageLiteral(
          'Não foi possível atualizar os eventos de telemetria SRE neste momento.',
        );
      } finally {
        setIsLoadingBoolean(false);
      }
    },
    [],
  );

  const canGoPreviousBoolean = telemetryPageSnapshot.pageNumberQuantity > 1 && !isLoadingBoolean;
  const canGoNextBoolean =
    telemetryPageSnapshot.pageNumberQuantity < telemetryPageSnapshot.totalPagesQuantity &&
    !isLoadingBoolean;

  return (
    <section
      className="cms-telemetry-section"
      aria-labelledby="cms-telemetry-viewer-heading"
      aria-busy={isLoadingBoolean}
    >
      <div className="cms-telemetry-header">
        <div>
          <h2 id="cms-telemetry-viewer-heading" className="cms-section-heading">
            <Activity size={22} className="cms-learning-heading-icon" aria-hidden="true" />
            <span>Console Forense de Telemetria SRE</span>
          </h2>
          <p className="cms-telemetry-subtitle">
            Eventos ordenados por ocorrência recente (máx. 20 por página, mascaramento LGPD ativo).
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            void loadTelemetryPageAction(
              telemetryPageSnapshot.severityFilterLiteral,
              telemetryPageSnapshot.pageNumberQuantity,
            )
          }
          disabled={isLoadingBoolean}
          className="cms-telemetry-refresh-button"
          aria-label="Atualizar eventos de telemetria SRE"
        >
          <RefreshCw size={16} aria-hidden="true" />
          <span>{isLoadingBoolean ? 'Atualizando...' : 'Atualizar'}</span>
        </button>
      </div>

      <div
        className="cms-telemetry-filter-group"
        role="group"
        aria-label="Filtrar telemetria por severidade"
      >
        {SEVERITY_FILTER_OPTIONS_COLLECTION.map((filterOption) => {
          const isSelectedFilterBoolean =
            telemetryPageSnapshot.severityFilterLiteral === filterOption.valueLiteral;

          return (
            <button
              key={filterOption.valueLiteral}
              type="button"
              aria-pressed={isSelectedFilterBoolean}
              disabled={isLoadingBoolean}
              onClick={() => void loadTelemetryPageAction(filterOption.valueLiteral, 1)}
              className={
                isSelectedFilterBoolean
                  ? 'cms-telemetry-filter-button cms-telemetry-filter-button-active'
                  : 'cms-telemetry-filter-button'
              }
            >
              {filterOption.labelLiteral}
            </button>
          );
        })}
      </div>

      {(errorMessageLiteral !== null || telemetryPageSnapshot.isDegradedFallbackBoolean) && (
        <div className="cms-telemetry-alert" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <span>
            {errorMessageLiteral ??
              'Consulta em modo de contingência: verifique a conectividade com Supabase PostgREST.'}
          </span>
        </div>
      )}

      <div className="cms-telemetry-table-wrapper">
        <table className="cms-telemetry-table">
          <thead>
            <tr>
              <th scope="col">Data / Hora (BRT)</th>
              <th scope="col">Severidade</th>
              <th scope="col">Módulo / Operação</th>
              <th scope="col">Mensagem</th>
              <th scope="col">Metadados</th>
            </tr>
          </thead>
          <CmsTelemetryTableRows
            itemsCollection={telemetryPageSnapshot.itemsCollection}
            onInspectEntryAction={setSelectedLogEntry}
          />
        </table>
      </div>

      <div className="cms-telemetry-pagination">
        <span className="cms-telemetry-pagination-summary" aria-live="polite">
          Página {telemetryPageSnapshot.pageNumberQuantity} de{' '}
          {telemetryPageSnapshot.totalPagesQuantity} •{' '}
          {new Intl.NumberFormat('pt-BR').format(telemetryPageSnapshot.totalItemsQuantity)} eventos
        </span>

        <div className="cms-telemetry-pagination-controls">
          <button
            type="button"
            disabled={!canGoPreviousBoolean}
            onClick={() =>
              void loadTelemetryPageAction(
                telemetryPageSnapshot.severityFilterLiteral,
                telemetryPageSnapshot.pageNumberQuantity - 1,
              )
            }
            className="cms-telemetry-page-button"
            aria-label="Página anterior de telemetria"
          >
            <ChevronLeft size={16} aria-hidden="true" />
            <span>Anterior</span>
          </button>

          <button
            type="button"
            disabled={!canGoNextBoolean}
            onClick={() =>
              void loadTelemetryPageAction(
                telemetryPageSnapshot.severityFilterLiteral,
                telemetryPageSnapshot.pageNumberQuantity + 1,
              )
            }
            className="cms-telemetry-page-button"
            aria-label="Próxima página de telemetria"
          >
            <span>Próxima</span>
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      <CmsTelemetryDetailModal
        selectedLogEntry={selectedLogEntry}
        onCloseAction={() => setSelectedLogEntry(null)}
      />
    </section>
  );
};
