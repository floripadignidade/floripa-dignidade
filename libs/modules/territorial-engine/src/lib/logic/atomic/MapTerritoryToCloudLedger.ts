/**
 * @file libs/modules/territorial-engine/src/lib/logic/atomic/MapTerritoryToCloudLedger.ts
 * @section Territorial Logic - Database Mapper (Atom)
 * @description Átomo de lógica pura encargado de transformar una entidad territorial
 * validada (`ITerritorialEntity`) en el registro físico exacto de
 * `public.territorial_master_data` en PostgreSQL.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Mantenibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { ITerritorialEntity } from '../../schemas/TerritorialEntity.schema';

/**
 * Representación inmutable de fila en `public.territorial_master_data`.
 */
export interface ITerritorialCloudLedgerRecord {
  readonly ibge_id: string;
  readonly name_literal: string;
  readonly hierarchy_level: string;
  readonly last_sync_at: string;
  readonly metadata_snapshot: Readonly<Record<string, unknown>>;
}

/**
 * Mapea una entidad territorial validada hacia la estructura relacional de PostgREST.
 *
 * @param territorialEntitySnapshot - Entidad territorial certificada e inmutable.
 * @returns {ITerritorialCloudLedgerRecord} Registro congelado alineado con PostgreSQL.
 */
export const MapTerritoryToCloudLedger = (
  territorialEntitySnapshot: ITerritorialEntity,
): ITerritorialCloudLedgerRecord => {
  const metadataSnapshot: Readonly<Record<string, unknown>> = Object.freeze({
    ...(territorialEntitySnapshot.geographicCentroidMetadata !== undefined && {
      geographicCentroidMetadata: territorialEntitySnapshot.geographicCentroidMetadata,
    }),
    ...(territorialEntitySnapshot.contentIntegrityHashFingerprint !== undefined && {
      contentIntegrityHashFingerprint: territorialEntitySnapshot.contentIntegrityHashFingerprint,
    }),
  });

  return Object.freeze({
    ibge_id: territorialEntitySnapshot.territorialTechnicalIdentifier,
    name_literal: territorialEntitySnapshot.officialTerritoryNameLiteral,
    hierarchy_level: territorialEntitySnapshot.administrativeHierarchyLevel,
    last_sync_at: territorialEntitySnapshot.lastSynchronizationTimestampISO,
    metadata_snapshot: metadataSnapshot,
  });
};
