/**
 * @file libs/engines/financial-ingestion-engine/src/lib/constants/FinancialPersistence.config.ts
 * @section Financial Ingestion - Persistence Configuration
 * @description Única Fuente de Verdad (SSOT) para los parámetros de red y
 * persistencia PostgREST del motor de ingesta financiera.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

export const FINANCIAL_PERSISTENCE_CONFIG = Object.freeze({
  /** Nombre físico de la tabla en PostgreSQL (Supabase). */
  TARGET_DATABASE_TABLE_NAME_LITERAL: 'project_financial_ledger',

  /** Clave natural compuesta (uq_project_financial_natural_key) para upsert idempotente. */
  ON_CONFLICT_COLUMNS_LITERAL:
    'organization_name_literal,project_name_literal,specification_category_literal,reference_month_year_literal',

  /** Tiempo máximo de espera para ingestas masivas (30 segundos). */
  NETWORK_TRANSMISSION_TIMEOUT_MILLISECONDS_QUANTITY: 30000,

  /** Identificador del módulo para trazabilidad SRE. */
  MODULE_IDENTIFIER: 'FINANCIAL_PERSISTENCE_ATOM',
} as const);
