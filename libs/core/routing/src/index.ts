/**
 * @file libs/core/routing/src/index.ts
 * @section Core Routing - Package Entry Point (Barrel)
 * @description Punto único de exportación pública para la interceptación perimetral de red,
 * negociación lingüística BCP 47 y validación de autoridad RBAC en el ecosistema Floripa Dignidade.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 (Confiabilidad) y ADR 0030.
 *
 * @author Dirección de Ingeniería - Floripa Dignidade
 * @license UNLICENSED
 */

/**
 * @version 1.1.2
 * Estatus: Exportaciones nominales explícitas y purga integral de aliases `@deprecated` bajo `OEDP-V18.1`.
 */
export const CORE_ROUTING_VERSION = '1.1.2';

/**
 * @domain 1. STRUCTURAL CONTRACTS (Schemas & Types)
 */
export {
  RoutingConfigurationSchema,
  SupportedLocaleSchema,
} from './lib/schemas/RoutingConfiguration.schema';

export type {
  IRoutingConfiguration,
  ISupportedLocale,
  TSupportedLocale,
} from './lib/schemas/RoutingConfiguration.schema';

export { RoutingContextSchema } from './lib/schemas/RoutingContext.schema';

export type { IRoutingContext } from './lib/schemas/RoutingContext.schema';

/**
 * @domain 2. AUTHORITY & GLOBAL CONSTANTS
 */
export {
  ROUTE_PROTECTION_MANIFESTO,
  RouteProtectionManifestoSchema,
} from './lib/constants/RouteAuthorityManifesto';

export type { TRouteAuthorityRole } from './lib/constants/RouteAuthorityManifesto';

export {
  DEFAULT_SYSTEM_LOCALE_IDENTIFIER,
  PLANNED_LOCALE_CODES_COLLECTION,
  ROUTING_TRACE_TIME_TO_LIVE_IN_MILLISECONDS_QUANTITY,
  SUPPORTED_LOCALE_COLLECTION,
} from './lib/constants/RoutingGlobalConfiguration';

/**
 * @domain 3. PERIMETER ORCHESTRATION & ATOMIC VALIDATORS
 */
export { AnalyzeRequestMetadata } from './lib/logic/atomic/AnalyzeRequestMetadata';
export { DetermineDeviceLocale } from './lib/logic/atomic/DetermineDeviceLocale';
export { ValidateLinguisticContract } from './lib/logic/atomic/ValidateLinguisticContract';
export { ValidateRouteAuthority } from './lib/logic/atomic/ValidateRouteAuthority';
export { GlobalRequestOrchestrator } from './lib/logic/GlobalRequestOrchestrator';
