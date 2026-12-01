/**
 * @file libs/engines/search-engine/src/index.ts
 * @section Search Engine - Package Entry Point (Barrel)
 * @description Único punto de exportación autorizado para el módulo de búsqueda difusa
 * institucional (`@floripa-dignidade/search-engine`). Expone contratos Zod, opciones de
 * configuración, esquema lingüístico y el orquestador con filtrado RBAC previo bajo
 * arquitectura Source-First (encapsulando `ExecuteTechnicalFuzzySearch`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Mantenibilidad y Rendimiento).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

/** Versión técnica sincronizada con `package.json`. */
export const MODULE_SEARCH_ENGINE_VERSION = '1.3.0';

/**
 * @section 1. Contratos Estructurales de Indexación y Descubrimiento (SSOT)
 */
export {
  LegacySearchAuthorityRoleAliasSchema,
  SearchAuthorityRoleSchema,
  SearchEntityCategorySchema,
  SearchIndexSchema,
  SearchResponseSchema,
  SearchableEntityIdentifierSchema,
} from './lib/schemas/SearchEngine.schema';

export type {
  ISearchResponse,
  ISearchableEntity,
  SearchAuthorityRole,
  SearchEntityCategory,
  SearchableEntityIdentifier,
  TCanonicalSearchAuthorityRole,
} from './lib/schemas/SearchEngine.schema';

export {
  ExecuteFuzzySearchParametersSchema,
  MAXIMUM_SEARCH_QUERY_LENGTH_QUANTITY,
} from './lib/logic/atomic/schemas/ExecuteFuzzySearch.schema';

export type {
  IExecuteFuzzySearchInput,
  IExecuteFuzzySearchParameters,
} from './lib/logic/atomic/schemas/ExecuteFuzzySearch.schema';

export { GLOBAL_FUSE_CONFIGURATION_OPTIONS } from './lib/constants/SearchEngineConfiguration';

/**
 * @section 2. Contratos Lingüísticos (i18n)
 */
export { SearchEngineI18nSchema } from './lib/i18n/SearchEngineI18n.schema';

export type { ISearchEngineI18n } from './lib/i18n/SearchEngineI18n.schema';

/**
 * @section 3. Orquestador de Búsqueda con Filtrado RBAC
 */
export { ExecuteFuzzySearch } from './lib/logic/ExecuteFuzzySearch';

export type { IExecuteFuzzySearchOptions } from './lib/logic/ExecuteFuzzySearch';
