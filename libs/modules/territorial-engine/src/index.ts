/**
 * @file libs/modules/territorial-engine/src/index.ts
 * @section Territorial Module - Master Entry Point (Barrel)
 * @description Único punto de exportación nominal autorizado para el módulo de
 * inteligencia territorial y sincronización geográfica del IBGE hacia PostgreSQL.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Mantenibilidad y Modularidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

/** Versión técnica sincronizada con `package.json`. */
export const TERRITORIAL_ENGINE_VERSION = '1.2.1';

/**
 * @section 1. Contratos de Entidad Territorial (SSOT)
 */
export {
  AdministrativeHierarchySchema,
  BoundedTerritorialTechnicalIdentifierSchema,
  GeographicCoordinatesSchema,
  TerritorialEntitySchema,
  TerritorialTechnicalIdentifierSchema,
  type ITerritorialEntity,
  type TAdministrativeHierarchy,
  type TGeographicCoordinates,
  type TTerritorialTechnicalIdentifier,
} from './lib/schemas/TerritorialEntity.schema';

/**
 * @section 2. Protocolos Externos IBGE
 */
export {
  IbgeDistrictCollectionSchema,
  IbgeDistrictRawResponseSchema,
  type IIbgeDistrictCollection,
  type IIbgeDistrictRawResponse,
} from './lib/schemas/IbgeTerritorialProtocols.schema';

/**
 * @section 3. Contratos y Resolución Lingüística (i18n)
 */
export {
  TerritorialEngineI18nSchema,
  type ITerritorialEngineI18n,
} from './lib/i18n/TerritorialEngineI18n.schema';
export { ResolveTerritorialDictionary } from './lib/i18n/ResolveTerritorialDictionary';

/**
 * @section 4. Átomos Puros y Orquestadores de Dominio
 */
export {
  AssembleTerritorialEntity,
  type ITerritorialAssemblerParameters,
} from './lib/logic/atomic/AssembleTerritorialEntity';
export { MapIbgeToTerritorialEntity } from './lib/logic/atomic/MapIbgeToTerritorialEntity';
export {
  MapTerritoryToCloudLedger,
  type ITerritorialCloudLedgerRecord,
} from './lib/logic/atomic/MapTerritoryToCloudLedger';
export {
  ProcessTerritorialBatch,
  type IBatchProcessingResult,
} from './lib/logic/atomic/ProcessTerritorialBatch';
export { SanitizeTerritoryName } from './lib/logic/atomic/SanitizeTerritoryName';
export { SyncFlorianopolisTerritorialData } from './lib/logic/SyncFlorianopolisTerritorialData';
