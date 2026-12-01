/**
 * @file libs/engines/financial-ingestion-engine/src/index.ts
 * @section Financial Ingestion Engine - Package Entry Point (Barrel)
 * @description Único punto de exportación autorizado para el motor de extracción
 * y persistencia de matrices financieras y presupuestos institucionales.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Modularidad y Mantenibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

/**
 * @version 1.2.0
 * Identificador de versión sincronizado con package.json.
 */
export const MODULE_FINANCIAL_INGESTION_ENGINE_VERSION = '1.2.0';

/**
 * @section Capa 1: Contratos Estructurales (Schemas & Types)
 */
export {
  FinancialIngestionBatchSchema,
  ProjectFinancialRecordSchema,
} from './lib/schemas/ProjectFinancialLedger.schema';

export type { IProjectFinancialRecord } from './lib/schemas/ProjectFinancialLedger.schema';
export type { IExtractionContext } from './lib/schemas/ExtractionContext.schema';

/**
 * @section Capa 2: Configuración y Estándares de Plantilla
 */
export { WORKBOOK_INGESTION_STANDARDS } from './lib/constants/WorkbookIngestion.config';

/**
 * @section Capa 3: Orquestadores de Ingesta y Persistencia Cloud
 */
export {
  ExtractWorkbookData,
  type IExtractionParameters,
} from './lib/logic/orchestrators/ExtractWorkbookData';
export { PersistFinancialLedgerToCloud } from './lib/logic/orchestrators/PersistFinancialLedgerToCloud';
