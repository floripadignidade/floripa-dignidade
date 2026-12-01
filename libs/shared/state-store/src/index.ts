/**
 * @file libs/shared/state-store/src/index.ts
 * @section Shared State Store - Package Entry Point (Master Barrel)
 * @description Única Fuente de Verdad (SSOT) para el almacén reactivo global en
 * cliente, contratos Zod de estado persistible y sensores de conectividad/presencia.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Verbatim Module Syntax).
 * Normas: ISO/IEC 11179, ISO/IEC 25010, ADR 0025 y ADR 0030.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

/**
 * @version 1.1.0
 * Estatus: Nivelación OEDP-V18.1 completada con validación de mutaciones en slices,
 * paridad 1:1 de persistencia, exportaciones nominales y resolución Source-First.
 */
export const SHARED_STATE_STORE_VERSION = '1.1.0';

/**
 * @domain 1. CONTRATOS ESTRUCTURALES DE ESTADO (Schemas & Types)
 */
export {
  AvailabilityStatusEnum,
  CredibilityIdentityStateSchema,
  DemocraticGovernanceStateSchema,
  GlobalStateSchema,
  ImpactCacheStateSchema,
  SessionRecoveryStateSchema,
  StateCitizenIdentifierSchema,
  StateGroupIdentifierSchema,
  SyncSentryStateSchema,
  UiNavigationStateSchema,
  UserPreferenceStateSchema,
  UserPresenceStateSchema,
} from './lib/schemas/GlobalState.schema';

export type {
  IGlobalStateADN,
  TAvailabilityStatus,
  TStateCitizenIdentifier,
  TStateGroupIdentifier,
} from './lib/schemas/GlobalState.schema';

/**
 * @domain 2. CONTRATOS DE SLICES Y ACCIONES
 */
export type { IUiActions, TUiSlice } from './lib/slices/createUiSlice';
export type { IReputationActions, TReputationSlice } from './lib/slices/createReputationSlice';
export type { ISyncSentryActions, TSyncSentrySlice } from './lib/slices/createSyncSentrySlice';
export type { IPresenceActions, TPresenceSlice } from './lib/slices/createPresenceSlice';
export type { IGovernanceActions, TGovernanceSlice } from './lib/slices/createGovernanceSlice';

/**
 * @domain 3. ORQUESTADOR DE ESTADO Y SENSORES REACT
 */
export { useGlobalStateStore } from './lib/GlobalInfrastructureStateStore';
export { PersistenceGuardian } from './lib/components/PersistenceGuardian';
export { usePresenceSentry } from './lib/hooks/usePresenceSentry';

export type { IGlobalInfrastructureStore } from './lib/GlobalInfrastructureStateStore';

/**
 * @deprecated Utilizar `IGlobalInfrastructureStore`. Alias transicional pendiente de retiro
 * tras migrar los consumidores externos en `libs/modules/`.
 */
export type { IGlobalSovereignStore } from './lib/GlobalInfrastructureStateStore';
