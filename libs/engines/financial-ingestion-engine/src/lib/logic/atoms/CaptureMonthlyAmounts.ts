/**
 * @file libs/engines/financial-ingestion-engine/src/lib/logic/atoms/CaptureMonthlyAmounts.ts
 * @section Financial Ingestion - Monthly Amount Capture
 * @description Átomo encargado de transformar las celdas financieras de una fila
 * en registros individuales vinculados a la categoría activa, filtrando montos nulos
 * o iguales a cero para optimizar el almacenamiento.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Eficiencia).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { Row } from 'exceljs';

import type { IMutableExtractionContext } from '../../schemas/ExtractionContext.schema';

const isZeroOrEmptyAmountBoolean = (rawAmountLiteral: string | undefined): boolean => {
  if (!rawAmountLiteral) {
    return true;
  }

  const normalizedLiteral = rawAmountLiteral.replace(/\s+/g, '');
  return (
    normalizedLiteral.length === 0 ||
    normalizedLiteral === '0' ||
    normalizedLiteral === '0,00' ||
    normalizedLiteral === '0.00' ||
    normalizedLiteral === 'R$0,00' ||
    normalizedLiteral === 'R$0.00'
  );
};

/**
 * Itera sobre las columnas temporales de una fila y extrae los montos no nulos.
 *
 * @param currentRowInstance - Fila física bajo evaluación proporcionada por ExcelJS.
 * @param processContext - Contexto mutable interno de la transacción de extracción.
 */
export const CaptureMonthlyAmounts = (
  currentRowInstance: Row,
  processContext: IMutableExtractionContext,
): void => {
  Object.entries(processContext.monthHeadersMapping).forEach(
    ([columnIdentifier, monthYearLiteral]) => {
      const rawAmountLiteral = currentRowInstance.getCell(Number(columnIdentifier)).text?.trim();

      if (!isZeroOrEmptyAmountBoolean(rawAmountLiteral)) {
        processContext.recordsCollection.push({
          ...(processContext.organizationNameLiteral !== undefined && {
            organizationNameLiteral: processContext.organizationNameLiteral,
          }),
          ...(processContext.projectNameLiteral !== undefined && {
            projectNameLiteral: processContext.projectNameLiteral,
          }),
          specificationCategoryLiteral: processContext.activeCategorySpecificationLiteral,
          referenceMonthYearLiteral: monthYearLiteral,
          allocatedAmountNumeric: rawAmountLiteral,
        });
      }
    },
  );
};
