'use client';

/**
 * @file apps/content-manager-system/src/app/(app)/components/CmsTelemetryTableRows.tsx
 * @section CMS UI Molecule - Forensic Telemetry Table Rows
 * @description Renderiza las filas accesibles de la tabla forense de telemetría SRE
 * formateando fechas en zona horaria oficial (`America/Sao_Paulo`) y severidades AAA.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0029).
 * Normas: ISO/IEC 11179, ISO/IEC 25010 y W3C WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { Eye } from 'lucide-react';
import React from 'react';

import type { ICmsTelemetryLogEntry } from '../../../infrastructure/telemetry/schemas/CmsTelemetryViewer.schema';

interface ICmsTelemetryTableRowsProperties {
  readonly itemsCollection: readonly ICmsTelemetryLogEntry[];
  readonly onInspectEntryAction: (entrySnapshot: ICmsTelemetryLogEntry) => void;
}

const SEVERITY_BADGE_CLASS_MAPPING: Readonly<
  Record<ICmsTelemetryLogEntry['severityLevelLiteral'], string>
> = Object.freeze({
  CRITICAL: 'cms-severity-badge cms-severity-badge-critical',
  ERROR: 'cms-severity-badge cms-severity-badge-error',
  WARNING: 'cms-severity-badge cms-severity-badge-warning',
  INFO: 'cms-severity-badge cms-severity-badge-info',
  DEBUG: 'cms-severity-badge cms-severity-badge-debug',
});

const formatSaoPauloTimestampLiteral = (isoTimestampLiteral: string): string => {
  try {
    const parsedDate = new Date(isoTimestampLiteral);
    if (Number.isNaN(parsedDate.getTime())) {
      return isoTimestampLiteral;
    }

    return new Intl.DateTimeFormat('pt-BR', {
      dateStyle: 'short',
      timeStyle: 'medium',
      timeZone: 'America/Sao_Paulo',
    }).format(parsedDate);
  } catch {
    return isoTimestampLiteral;
  }
};

/**
 * Renderiza el cuerpo tabular de eventos telemétricos SRE.
 *
 * @param propertiesSnapshot - Colección de eventos sanitizados y callback de inspección.
 * @returns {React.ReactElement} Conjunto de filas `<tbody>`.
 */
export const CmsTelemetryTableRows: React.FC<ICmsTelemetryTableRowsProperties> = ({
  itemsCollection,
  onInspectEntryAction,
}) => {
  if (itemsCollection.length === 0) {
    return (
      <tbody>
        <tr>
          <td colSpan={5} className="cms-telemetry-empty-cell">
            Nenhum evento de telemetria encontrado para o filtro selecionado.
          </td>
        </tr>
      </tbody>
    );
  }

  return (
    <tbody>
      {itemsCollection.map((entrySnapshot) => (
        <tr key={entrySnapshot.logIdentifier}>
          <td className="cms-monospace-value">
            {formatSaoPauloTimestampLiteral(entrySnapshot.occurrenceTimestampISO)}
          </td>
          <td>
            <span className={SEVERITY_BADGE_CLASS_MAPPING[entrySnapshot.severityLevelLiteral]}>
              {entrySnapshot.severityLevelLiteral}
            </span>
          </td>
          <td>
            <span className="cms-telemetry-module-title">
              {entrySnapshot.moduleIdentifierLiteral}
            </span>
            <span className="cms-telemetry-operation-code">
              {entrySnapshot.operationCodeLiteral}
            </span>
          </td>
          <td className="cms-telemetry-message-cell">{entrySnapshot.messageContentLiteral}</td>
          <td>
            <button
              type="button"
              onClick={() => onInspectEntryAction(entrySnapshot)}
              className="cms-telemetry-inspect-button"
              aria-label={`Inspecionar metadados de ${entrySnapshot.operationCodeLiteral}`}
            >
              <Eye size={16} aria-hidden="true" />
              <span>Detalhes</span>
            </button>
          </td>
        </tr>
      ))}
    </tbody>
  );
};
