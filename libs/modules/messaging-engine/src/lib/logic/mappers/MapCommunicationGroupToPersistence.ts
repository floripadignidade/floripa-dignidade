/**
 * @file libs/modules/messaging-engine/src/lib/logic/mappers/MapCommunicationGroupToPersistence.ts
 * @section Messaging Logic - Communication Group Data Mapper (Atom)
 * @description Átomo puro encargado de mapear el contrato `ICommunicationGroup` hacia las
 * columnas físicas de `public.communication_groups_ledger` (`database/02_`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Mantenibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { ICommunicationGroup } from '../../schemas/CommunicationGroup.schema';

/**
 * Representación física inmutable para la tabla `public.communication_groups_ledger`.
 */
export interface ICommunicationGroupPersistence {
  readonly group_id: string;
  readonly display_name: string;
  readonly slug_identifier: string;
  readonly description_text: string;
  readonly owner_org_id: string;
  readonly territory_id: string | undefined;
  readonly governance_model: string;
  readonly visibility_mode: string;
  readonly operational_status: string;
  readonly participation_stats_json: unknown;
  readonly creator_id: string;
  readonly created_at: string;
  readonly correlation_id: string;
}

/**
 * Transforma un círculo de comunicación validado al registro físico PostgREST.
 *
 * @param dataSnapshot - Contrato validado del círculo de comunicación.
 * @param creatorIdentifier - UUID del operador creador.
 * @param correlationIdentifier - UUID de trazabilidad distribuida.
 * @returns {ICommunicationGroupPersistence} Registro congelado listo para inserción SQL.
 */
export const MapCommunicationGroupToPersistence = (
  dataSnapshot: ICommunicationGroup,
  creatorIdentifier: string,
  correlationIdentifier: string,
): ICommunicationGroupPersistence =>
  Object.freeze({
    group_id: dataSnapshot.groupIdentifier,
    display_name: dataSnapshot.officialDisplayNameLiteral,
    slug_identifier: dataSnapshot.technicalSlugLiteral,
    description_text: dataSnapshot.groupDescriptionLiteral,
    owner_org_id: dataSnapshot.organizationalOwnerIdentifier,
    territory_id: dataSnapshot.territorialFocusIdentifier,
    governance_model: dataSnapshot.governanceModelLiteral,
    visibility_mode: dataSnapshot.visibilityModeLiteral,
    operational_status: dataSnapshot.operationalStatusLiteral,
    participation_stats_json: dataSnapshot.participationMetadata,
    creator_id: creatorIdentifier,
    created_at: dataSnapshot.occurrenceTimestampISO,
    correlation_id: correlationIdentifier,
  });
