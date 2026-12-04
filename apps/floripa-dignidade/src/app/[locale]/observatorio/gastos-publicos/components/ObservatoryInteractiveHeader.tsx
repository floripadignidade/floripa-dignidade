'use client';

/**
 * @file apps/floripa-dignidade/src/app/[locale]/observatorio/gastos-publicos/components/ObservatoryInteractiveHeader.tsx
 * @section Observatory UI - Interactive Header & Safe CSV Exporter
 * @description Wrapper cliente que conecta `ObservatoryHeader` con una exportación CSV
 * segura (UTF-8 con BOM, escape contra CSV Injection y documentos fiscales enmascarados
 * en servidor), habilitada únicamente para sesiones verificadas (`IDENTITY_REGISTERED`+).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & LGPD).
 * Normas: ISO/IEC 11179, ISO/IEC 25010 y WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import React, { useCallback } from 'react';

import type { IObservatoryI18n } from '../../i18n/ObservatoryI18n.schema';
import { ObservatoryHeader } from './ObservatoryHeader';

export interface ISanitizedObservatoryExportRecord {
  readonly organizationNameLiteral: string;
  readonly maskedDocumentLiteral: string;
  readonly expenditureCategoryLiteral: string;
  readonly territoryIdentifierLiteral: string;
  readonly allocatedAmountNumeric: number;
  readonly anomalyScoreNumeric: number;
  readonly referencePeriodLiteral: string;
}

export interface IObservatoryInteractiveHeaderProperties {
  readonly headlineTitleLiteral: string;
  readonly subtitleDescriptionLiteral: string;
  readonly exportButtonLabelLiteral: string;
  readonly csvColumns: IObservatoryI18n['table']['csvColumns'];
  readonly sanitizedRecordsCollection: readonly ISanitizedObservatoryExportRecord[];
  readonly localeIdentifier: string;
  readonly canExportForensicDataBoolean?: boolean;
  readonly restrictedExportHintLiteral?: string;
}

const escapeCsvCellLiteral = (rawCellValue: string | number): string => {
  const stringValueLiteral = String(rawCellValue);
  const formulaSafeLiteral = /^[=+\-@\t\r]/.test(stringValueLiteral)
    ? `'${stringValueLiteral}`
    : stringValueLiteral;

  return `"${formulaSafeLiteral.replace(/"/g, '""')}"`;
};

/**
 * Cabecera interactiva del Observatorio con exportación CSV restringida por rol verificado.
 */
export const ObservatoryInteractiveHeader: React.FC<IObservatoryInteractiveHeaderProperties> = ({
  headlineTitleLiteral,
  subtitleDescriptionLiteral,
  exportButtonLabelLiteral,
  csvColumns,
  sanitizedRecordsCollection,
  localeIdentifier,
  canExportForensicDataBoolean = true,
  restrictedExportHintLiteral,
}) => {
  const handleExportCsvAction = useCallback(() => {
    if (!canExportForensicDataBoolean || sanitizedRecordsCollection.length === 0) {
      return;
    }

    const headerRowLiteral = [
      csvColumns.organization,
      csvColumns.document,
      csvColumns.category,
      csvColumns.territory,
      csvColumns.amountBrl,
      csvColumns.anomalyScore,
      csvColumns.referencePeriod,
    ]
      .map(escapeCsvCellLiteral)
      .join(',');

    const bodyRowsCollection = sanitizedRecordsCollection.map((recordItem) =>
      [
        recordItem.organizationNameLiteral,
        recordItem.maskedDocumentLiteral,
        recordItem.expenditureCategoryLiteral,
        recordItem.territoryIdentifierLiteral,
        recordItem.allocatedAmountNumeric.toFixed(2),
        recordItem.anomalyScoreNumeric.toFixed(2),
        recordItem.referencePeriodLiteral,
      ]
        .map(escapeCsvCellLiteral)
        .join(','),
    );

    const csvPayloadLiteral = `\uFEFF${[headerRowLiteral, ...bodyRowsCollection].join('\n')}`;
    const csvBlob = new Blob([csvPayloadLiteral], { type: 'text/csv;charset=utf-8;' });
    const objectUrlLiteral = URL.createObjectURL(csvBlob);

    const temporaryAnchor = document.createElement('a');
    temporaryAnchor.href = objectUrlLiteral;
    temporaryAnchor.download = `floripa-dignidade-gastos-${localeIdentifier}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(temporaryAnchor);
    temporaryAnchor.click();
    document.body.removeChild(temporaryAnchor);
    URL.revokeObjectURL(objectUrlLiteral);
  }, [canExportForensicDataBoolean, csvColumns, localeIdentifier, sanitizedRecordsCollection]);

  return (
    <ObservatoryHeader
      titleLiteral={headlineTitleLiteral}
      descriptionLiteral={subtitleDescriptionLiteral}
      exportActionLabelLiteral={exportButtonLabelLiteral}
      isExportAllowedBoolean={canExportForensicDataBoolean}
      restrictedExportHintLiteral={restrictedExportHintLiteral}
      onExportAction={canExportForensicDataBoolean ? handleExportCsvAction : undefined}
    />
  );
};
