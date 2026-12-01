/**
 * @file libs/engines/financial-ingestion-engine/src/lib/logic/atoms/MapProjectFinancialRecordToLedgerRow.ts
 * @section Financial Ingestion - Single Ledger Row Mapper (Atom)
 * @description Átomo de lógica pura encargado de transformar un registro financiero
 * validado (`IProjectFinancialRecord`) al formato físico inmutable de fila SQL
 * requerido por la tabla `public.project_financial_ledger` en Supabase PostgREST.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Mantenibilidad y Precisión).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { IProjectFinancialRecord } from '../../schemas/ProjectFinancialLedger.schema';

/**
 * @interface IFinancialLedgerRow
 * @description Representación física inmutable de una fila en la tabla
 * `public.project_financial_ledger` de la base de datos en Supabase.
 */
export interface IFinancialLedgerRow {
  readonly organization_name_literal: string;
  readonly project_name_literal: string;
  readonly specification_category_literal: string;
  readonly reference_month_year_literal: string;
  readonly allocated_amount_numeric: number;
  readonly correlation_id: string;
  readonly last_ingestion_at: string;
}

/**
 * Mapea una partida presupuestaria purificada hacia una fila física inmutable de Ledger.
 *
 * @param recordSnapshot - Registro financiero validado contra `ProjectFinancialRecordSchema`.
 * @param ingestionTimestampISO - Marca temporal ISO 8601 compartida del lote de ingesta.
 * @param correlationIdentifier - Identificador UUID v4 de trazabilidad forense.
 * @returns {IFinancialLedgerRow} Fila sellada en formato snake_case para PostgREST.
 */
export const MapProjectFinancialRecordToLedgerRow = (
  recordSnapshot: IProjectFinancialRecord,
  ingestionTimestampISO: string,
  correlationIdentifier: string,
): IFinancialLedgerRow => {
  return Object.freeze({
    organization_name_literal: recordSnapshot.organizationNameLiteral,
    project_name_literal: recordSnapshot.projectNameLiteral,
    specification_category_literal: recordSnapshot.specificationCategoryLiteral,
    reference_month_year_literal: recordSnapshot.referenceMonthYearLiteral,
    allocated_amount_numeric: recordSnapshot.allocatedAmountNumeric,
    correlation_id: correlationIdentifier,
    last_ingestion_at: ingestionTimestampISO,
  });
};
