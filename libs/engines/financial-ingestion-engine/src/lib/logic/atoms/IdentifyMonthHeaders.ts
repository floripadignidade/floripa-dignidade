/**
 * @file libs/engines/financial-ingestion-engine/src/lib/logic/atoms/IdentifyMonthHeaders.ts
 * @section Financial Ingestion - Temporal Axis Identifier
 * @description Átomo de lógica pura encargado de extraer los literales de mes y año
 * desde la fila de cabecera técnica del libro Excel, generando el mapa inmutable de
 * coordenadas necesario para la captura de montos mensuales.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Mantenibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { Row } from 'exceljs';

import { WORKBOOK_INGESTION_STANDARDS } from '../../constants/WorkbookIngestion.config';

/**
 * Analiza una fila física y mapea las columnas C a N (3 a 14) con sus literales de periodo.
 *
 * @param headerRowInstance - Instancia de la fila que contiene las etiquetas cronológicas.
 * @returns {Readonly<Record<number, string>>} Mapeo congelado [Índice de Columna]: "Mes Año".
 */
export const IdentifyMonthHeaders = (headerRowInstance: Row): Readonly<Record<number, string>> => {
  const monthYearMappingCollection: Record<number, string> = {};
  const { START_COLUMN, END_COLUMN } = WORKBOOK_INGESTION_STANDARDS.TEMPORAL_AXIS_RANGE;

  for (let columnNumeric = START_COLUMN; columnNumeric <= END_COLUMN; columnNumeric++) {
    const monthYearLiteral = headerRowInstance.getCell(columnNumeric).text?.trim();

    if (monthYearLiteral) {
      monthYearMappingCollection[columnNumeric] = monthYearLiteral;
    }
  }

  return Object.freeze(monthYearMappingCollection);
};
