/**
 * @file libs/modules/identity/src/lib/logic/atomic/MapIdentityAuthorityToPhysicalRecord.ts
 * @section User Management & Identity - Physical Ledger Mapper (Atom)
 * @description Átomo de lógica pura encargado de transformar el resultado del cálculo
 * de autoridad en un registro inmutable compatible con `public.citizen_identities_ledger`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Mantenibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type {
  IIdentityAuthorityResult,
  IIdentityPhysicalRecord,
} from '@floripa-dignidade/contracts';

/**
 * Mapea el resultado de autoridad de dominio al formato físico inmutable de persistencia SQL.
 *
 * @param authorityResultSnapshot - Resultado validado del motor de cálculo de autoridad.
 * @param correlationIdentifier - Identificador UUID v4 para trazabilidad de la mutación.
 * @returns {IIdentityPhysicalRecord} Registro congelado listo para despacho PostgREST.
 */
export const MapIdentityAuthorityToPhysicalRecord = (
  authorityResultSnapshot: IIdentityAuthorityResult,
  correlationIdentifier: string,
): IIdentityPhysicalRecord =>
  Object.freeze({
    trust_weight_score: authorityResultSnapshot.authorityCoefficientNumeric,
    is_verified_human: authorityResultSnapshot.isVerifiedHumanBoolean,
    last_authority_sync_at: new Date().toISOString(),
    sync_correlation_id: correlationIdentifier,
  });
