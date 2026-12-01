/**
 * @file libs/modules/messaging-engine/src/lib/logic/mappers/MapPresenceToLedgerSnapshot.ts
 * @section Messaging Logic - Presence Data Mapper (Atom)
 * @description Átomo de lógica pura encargado de transformar `IUserPresence` al esquema
 * físico de columnas de `public.user_presence_ledger` (`database/02_`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Mantenibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { IUserPresence } from '../../schemas/UserPresence.schema';

/**
 * Representación física inmutable en la tabla `public.user_presence_ledger`.
 */
export interface IPresenceLedgerSnapshot {
  readonly citizen_id: string;
  readonly availability_status: string;
  readonly custom_status_text: string | undefined;
  readonly platform_type: string | undefined;
  readonly push_token: string | undefined;
  readonly last_heartbeat_at: string;
  readonly correlation_id: string;
}

/**
 * Transforma los datos de presencia validados en un snapshot listo para upsert PostgREST.
 *
 * @param domainDataSnapshot - Estado ciudadano validado contra `UserPresenceSchema`.
 * @param correlationIdentifier - UUID v4 de trazabilidad distribuida.
 * @returns {IPresenceLedgerSnapshot} Registro congelado listo para persistencia.
 */
export const MapPresenceToLedgerSnapshot = (
  domainDataSnapshot: IUserPresence,
  correlationIdentifier: string,
): IPresenceLedgerSnapshot =>
  Object.freeze({
    citizen_id: domainDataSnapshot.citizenIdentifier,
    availability_status: domainDataSnapshot.currentAvailabilityStatus,
    custom_status_text: domainDataSnapshot.customStatusMessageLiteral,
    platform_type: domainDataSnapshot.lastActivePlatformLiteral,
    push_token: domainDataSnapshot.activePushSubscriptionTokenSecret,
    last_heartbeat_at: domainDataSnapshot.lastHeartbeatTimestampISO,
    correlation_id: correlationIdentifier,
  });
