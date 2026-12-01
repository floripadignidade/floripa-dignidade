/**
 * @file libs/shared/state-store/src/lib/logic/hydration/schemas/PersistedStateSnapshot.schema.ts
 * @section Shared State Store - Persisted Snapshot Validation Schema
 * @description Deriva mediante `.unwrap().pick()` el contrato Zod exacto de las `9`
 * propiedades autorizadas para persistencia en `localStorage` (paridad 1:1 con
 * `StatePersistenceFilter`), validando integridad durante la rehidratación (ADR 0025).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Confiabilidad y Seguridad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import {
  CredibilityIdentityStateSchema,
  DemocraticGovernanceStateSchema,
  ImpactCacheStateSchema,
  SyncSentryStateSchema,
  UserPresenceStateSchema,
} from '../../../schemas/GlobalState.schema';

/**
 * @name PersistedStateSnapshotSchema
 * @description Contrato de validación para los datos rehidratados desde almacenamiento local.
 * Excluye `isNetworkOnlineBoolean` por ser señal efímera de conectividad del navegador.
 */
export const PersistedStateSnapshotSchema = z
  .object({
    ...CredibilityIdentityStateSchema.unwrap().pick({
      actorAuthorityWeightNumeric: true,
    }).shape,
    ...ImpactCacheStateSchema.unwrap().pick({
      lastViewedIndicatorsMapping: true,
    }).shape,
    ...DemocraticGovernanceStateSchema.unwrap().pick({
      activeMandataryIdentifier: true,
      favoriteGroupsCollection: true,
      communitySeniorityLevelQuantity: true,
    }).shape,
    ...UserPresenceStateSchema.unwrap().pick({
      activePushTokenSecret: true,
      customStatusMessageLiteral: true,
    }).shape,
    ...SyncSentryStateSchema.unwrap().pick({
      pendingActionsQueueQuantity: true,
      lastSuccessfulSyncTimestampISO: true,
    }).shape,
  })
  .readonly()
  .describe('Subconjunto persistible del estado global validado durante la rehidratación.');

/**
 * @name TPersistedStateSnapshot
 * @description Representación tipada inmutable del subconjunto de estado persistido en cliente.
 */
export type TPersistedStateSnapshot = z.infer<typeof PersistedStateSnapshotSchema>;
