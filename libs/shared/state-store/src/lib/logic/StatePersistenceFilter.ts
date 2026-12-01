/**
 * @file libs/shared/state-store/src/lib/logic/StatePersistenceFilter.ts
 * @section Shared State Store - Selective Persistence Filter
 * @description Átomo de lógica pura que determina el subconjunto autorizado de
 * propiedades persistibles en `localStorage`, excluyendo estado volátil de interfaz
 * y manteniendo paridad exacta con `PersistedStateSnapshotSchema` (ADR 0025).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { IGlobalInfrastructureStore } from '../GlobalInfrastructureStateStore';

/**
 * Filtra el estado global para retornar exclusivamente los campos autorizados
 * para persistencia en el almacenamiento local del ciudadano.
 *
 * @param stateSnapshot - Estado reactivo completo del almacén global.
 * @returns {Partial<IGlobalInfrastructureStore>} Subconjunto serializable e inmutable para persistencia.
 */
export const StatePersistenceFilter = (
  stateSnapshot: IGlobalInfrastructureStore,
): Partial<IGlobalInfrastructureStore> => {
  return {
    actorAuthorityWeightNumeric: stateSnapshot.actorAuthorityWeightNumeric,
    lastViewedIndicatorsMapping: stateSnapshot.lastViewedIndicatorsMapping,

    activeMandataryIdentifier: stateSnapshot.activeMandataryIdentifier,
    favoriteGroupsCollection: stateSnapshot.favoriteGroupsCollection,
    communitySeniorityLevelQuantity: stateSnapshot.communitySeniorityLevelQuantity,

    activePushTokenSecret: stateSnapshot.activePushTokenSecret,
    customStatusMessageLiteral: stateSnapshot.customStatusMessageLiteral,

    pendingActionsQueueQuantity: stateSnapshot.pendingActionsQueueQuantity,
    lastSuccessfulSyncTimestampISO: stateSnapshot.lastSuccessfulSyncTimestampISO,
  };
};
