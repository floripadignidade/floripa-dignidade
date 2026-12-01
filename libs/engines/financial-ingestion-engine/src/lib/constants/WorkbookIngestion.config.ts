/**
 * @file libs/engines/financial-ingestion-engine/src/lib/constants/WorkbookIngestion.config.ts
 * @section Financial Ingestion - Standards Configuration
 * @description Define las constantes físicas inmutables de las plantillas XLSX institucionales.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Mantenibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

export const WORKBOOK_INGESTION_STANDARDS = Object.freeze({
  /** Fila donde residen los literales de meses y años. */
  HEADER_ROW_INDEX_QUANTITY: 8,

  /** Rango de columnas técnicas (C a N). */
  TEMPORAL_AXIS_RANGE: Object.freeze({
    START_COLUMN: 3,
    END_COLUMN: 14,
  }),

  /** Marcadores visuales de la plantilla presupuestaria. */
  MARKERS: Object.freeze({
    CURRENCY_SYMBOL: 'R$',
    HUMAN_EXECUTION_CHECK: '✓',
  }),
} as const);
