/**
 * @file libs/engines/financial-ingestion-engine/src/lib/logic/atoms/TriageContextualRow.ts
 * @section Financial Ingestion - Row Triage Engine
 * @description Átomo encargado de clasificar la naturaleza de cada fila entrante
 * (Categoría Presupuestaria frente a Asignación Profesional) y delegar su captura.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Mantenibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { Row } from 'exceljs';

import { WORKBOOK_INGESTION_STANDARDS } from '../../constants/WorkbookIngestion.config';
import type { IMutableExtractionContext } from '../../schemas/ExtractionContext.schema';
import { CaptureMonthlyAmounts } from './CaptureMonthlyAmounts';
import { ReportProfessionalContext } from './ReportProfessionalContext';

/**
 * Analiza una fila física y clasifica su propósito según los marcadores institucionales.
 *
 * @param currentRowInstance - Fila física extraída por ExcelJS.
 * @param rowNumberNumeric - Índice de posición en la matriz XLSX.
 * @param processContext - Contexto mutable interno de la transacción de extracción.
 */
export const TriageContextualRow = (
  currentRowInstance: Row,
  rowNumberNumeric: number,
  processContext: IMutableExtractionContext,
): void => {
  if (rowNumberNumeric <= WORKBOOK_INGESTION_STANDARDS.HEADER_ROW_INDEX_QUANTITY) {
    return;
  }

  const firstCellContentLiteral = currentRowInstance.getCell(1).text?.trim();
  const thirdCellContentLiteral = currentRowInstance.getCell(3).text?.trim();

  const isCategoryHeaderRecordBoolean =
    Boolean(firstCellContentLiteral) &&
    Boolean(
      thirdCellContentLiteral?.includes(WORKBOOK_INGESTION_STANDARDS.MARKERS.CURRENCY_SYMBOL),
    );

  if (isCategoryHeaderRecordBoolean && firstCellContentLiteral) {
    processContext.activeCategorySpecificationLiteral = firstCellContentLiteral;
    CaptureMonthlyAmounts(currentRowInstance, processContext);
    return;
  }

  const isHumanExecutionRecordBoolean =
    thirdCellContentLiteral === WORKBOOK_INGESTION_STANDARDS.MARKERS.HUMAN_EXECUTION_CHECK &&
    processContext.activeCategorySpecificationLiteral.length > 0;

  if (isHumanExecutionRecordBoolean) {
    ReportProfessionalContext(
      currentRowInstance,
      processContext.activeCategorySpecificationLiteral,
      processContext.correlationIdentifier,
    );
  }
};
