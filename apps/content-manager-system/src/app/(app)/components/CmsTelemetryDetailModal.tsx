'use client';

/**
 * @file apps/content-manager-system/src/app/(app)/components/CmsTelemetryDetailModal.tsx
 * @section CMS UI Molecule - Forensic Telemetry Metadata Detail Modal
 * @description Modal accesible WCAG 2.2 AAA (`role="dialog"`, `aria-modal="true"`, cierre
 * por `Escape` y restauración de foco) para inspeccionar `contextMetadataSnapshot` formateado
 * bajo enmascaramiento LGPD.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0029).
 * Normas: ISO/IEC 11179, ISO/IEC 25010, LGPD y W3C WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { X } from 'lucide-react';
import React, { useEffect, useRef } from 'react';

import type { ICmsTelemetryLogEntry } from '../../../infrastructure/telemetry/schemas/CmsTelemetryViewer.schema';

interface ICmsTelemetryDetailModalProperties {
  readonly selectedLogEntry: ICmsTelemetryLogEntry | null;
  readonly onCloseAction: () => void;
}

const formatSnapshotJsonLiteral = (
  sanitizedSnapshot: Readonly<Record<string, unknown>> | null,
): string => {
  if (!sanitizedSnapshot || Object.keys(sanitizedSnapshot).length === 0) {
    return '{\n  "estado": "Sem metadados contextuais registrados para este evento."\n}';
  }

  return JSON.stringify(sanitizedSnapshot, null, 2);
};

/**
 * Renderiza el diálogo modal accesible con el detalle forense de una señal SRE.
 *
 * @param propertiesSnapshot - Evento seleccionado y callback de cierre.
 * @returns {React.ReactElement | null} Modal accesible o `null` si está cerrado.
 */
export const CmsTelemetryDetailModal: React.FC<ICmsTelemetryDetailModalProperties> = ({
  selectedLogEntry,
  onCloseAction,
}) => {
  const closeButtonReference = useRef<HTMLButtonElement | null>(null);
  const previousFocusedElementReference = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (selectedLogEntry === null) {
      return;
    }

    const activeDocument = globalThis.document;
    previousFocusedElementReference.current =
      activeDocument?.activeElement instanceof HTMLElement ? activeDocument.activeElement : null;
    closeButtonReference.current?.focus();

    const handleKeyDownAction = (keyboardEvent: KeyboardEvent): void => {
      if (keyboardEvent.key === 'Escape') {
        onCloseAction();
      }
    };

    activeDocument?.addEventListener('keydown', handleKeyDownAction);
    return () => {
      activeDocument?.removeEventListener('keydown', handleKeyDownAction);
      previousFocusedElementReference.current?.focus();
    };
  }, [onCloseAction, selectedLogEntry]);

  if (selectedLogEntry === null) {
    return null;
  }

  return (
    <div
      className="cms-modal-backdrop"
      role="presentation"
      onClick={(clickEvent) => {
        if (clickEvent.target === clickEvent.currentTarget) {
          onCloseAction();
        }
      }}
    >
      <div
        className="cms-modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cms-telemetry-modal-title"
      >
        <div className="cms-modal-header">
          <div>
            <p className="cms-modal-eyebrow">Auditoria Forense SRE • LGPD</p>
            <h3 id="cms-telemetry-modal-title" className="cms-modal-title">
              {selectedLogEntry.moduleIdentifierLiteral} / {selectedLogEntry.operationCodeLiteral}
            </h3>
          </div>
          <button
            ref={closeButtonReference}
            type="button"
            onClick={onCloseAction}
            className="cms-modal-close-button"
            aria-label="Fechar detalhes de telemetria"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <dl className="cms-modal-metadata-list">
          <div>
            <dt>Severidade</dt>
            <dd>{selectedLogEntry.severityLevelLiteral}</dd>
          </div>
          <div>
            <dt>Timestamp ISO</dt>
            <dd>{selectedLogEntry.occurrenceTimestampISO}</dd>
          </div>
          <div>
            <dt>Correlação</dt>
            <dd className="cms-monospace-value">{selectedLogEntry.correlationIdentifier}</dd>
          </div>
          <div>
            <dt>Intenção Semântica</dt>
            <dd>{selectedLogEntry.semanticIntentTag ?? 'N/A'}</dd>
          </div>
        </dl>

        <p className="cms-modal-message">{selectedLogEntry.messageContentLiteral}</p>

        <div className="cms-modal-snapshot-section">
          <p className="cms-modal-snapshot-label">
            contextMetadataSnapshot (Dados sensíveis mascarados por política LGPD):
          </p>
          <pre className="cms-modal-pre">
            <code>
              {formatSnapshotJsonLiteral(selectedLogEntry.sanitizedContextMetadataSnapshot)}
            </code>
          </pre>
        </div>
      </div>
    </div>
  );
};
