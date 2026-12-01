/**
 * @file libs/engines/financial-ingestion-engine/src/lib/logic/atoms/ReportProfessionalContext.ts
 * @section Financial Ingestion - Professional Context Sensor (Atom)
 * @description Átomo encargado de emitir señales de telemetría cuando se detecta
 * la asignación de un profesional vinculado a una categoría de gasto, aplicando
 * enmascaramiento síncrono de identidad (LGPD) conforme a `TelemetrySignalSchema`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica), ISO/IEC 25010 y LGPD (Lei 13.709/2018).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { Row } from 'exceljs';

import {
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

const SENSOR_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'FINANCIAL_WORKBOOK_SENSOR',
);

const VINCULATION_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'PROFESSIONAL_VINCULATION_DETECTED',
);

const SOURCE_PROFESSIONAL_COLUMN_INDEX_QUANTITY = 2;

const maskProfessionalNameForAudit = (rawNameLiteral: string): string => {
  const trimmedNameLiteral = rawNameLiteral.trim();
  if (trimmedNameLiteral.length === 0) {
    return 'IDENTIDADE_NAO_CAPTURADA';
  }

  const nameSegmentsCollection = trimmedNameLiteral.toUpperCase().split(/\s+/);
  const firstSegmentLiteral = nameSegmentsCollection[0] ?? '';

  if (nameSegmentsCollection.length === 1) {
    return `${firstSegmentLiteral.charAt(0)}***`;
  }

  const lastSegmentLiteral = nameSegmentsCollection[nameSegmentsCollection.length - 1] ?? '';
  return `${firstSegmentLiteral.charAt(0)}*** ${lastSegmentLiteral.charAt(0)}.`;
};

/**
 * Reporta el rastro anonimizado de un ejecutor humano identificado en la matriz.
 *
 * @param currentRowInstance - Fila física que contiene los datos del profesional.
 * @param activeCategorySpecificationLiteral - Categoría presupuestaria de vínculo.
 * @param correlationIdentifier - Identificador único de trazabilidad de la transacción.
 */
export const ReportProfessionalContext = (
  currentRowInstance: Row,
  activeCategorySpecificationLiteral: string,
  correlationIdentifier: string,
): void => {
  const resolvedCorrelationIdentifier = ResolveCorrelationIdentifier(correlationIdentifier);
  const rawProfessionalNameLiteral =
    currentRowInstance.getCell(SOURCE_PROFESSIONAL_COLUMN_INDEX_QUANTITY).text ?? '';
  const maskedProfessionalIdentityLiteral = maskProfessionalNameForAudit(
    rawProfessionalNameLiteral,
  );

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'DEBUG',
    moduleIdentifierLiteral: SENSOR_MODULE_IDENTIFIER,
    operationCodeLiteral: VINCULATION_OPERATION_CODE,
    correlationIdentifier: resolvedCorrelationIdentifier,
    messageContentLiteral: `Vínculo institucional detectado para a partida [${activeCategorySpecificationLiteral}].`,
    semanticIntentTag: 'HUMAN_RESOURCE_ALLOCATION',
    contextMetadataSnapshot: Object.freeze({
      professionalIdentityMaskLiteral: maskedProfessionalIdentityLiteral,
      targetCategoryLiteral: activeCategorySpecificationLiteral,
      sourceColumnIndexQuantity: SOURCE_PROFESSIONAL_COLUMN_INDEX_QUANTITY,
    }),
  });
};
