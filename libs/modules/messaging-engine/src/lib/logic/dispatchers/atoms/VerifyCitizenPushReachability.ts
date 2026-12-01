/**
 * @file libs/modules/messaging-engine/src/lib/logic/dispatchers/atoms/VerifyCitizenPushReachability.ts
 * @section Messaging Logic - Push Reachability Sensor (Atom)
 * @description Átomo encargado de verificar la disponibilidad de suscripción Web Push
 * activa para una identidad ciudadana en `user_presence_ledger`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { GetCitizenPushToken } from '../../queries/GetCitizenPushToken';

/**
 * Contrato inmutable sobre disponibilidad de envío Web Push hacia un ciudadano.
 */
export interface IReachabilityResult {
  readonly isReachableBoolean: boolean;
  readonly pushTokenSecret: string | undefined;
}

/**
 * Consulta `user_presence_ledger` para determinar si el ciudadano posee token Push activo.
 */
export const VerifyCitizenPushReachability = async (
  citizenIdentifierLiteral: string,
  cloudProviderUrlLiteral: string,
  cloudSecurityKeySecret: string,
): Promise<IReachabilityResult> => {
  const pushTokenSnapshot = await GetCitizenPushToken(
    citizenIdentifierLiteral,
    cloudProviderUrlLiteral,
    cloudSecurityKeySecret,
  );

  return Object.freeze({
    isReachableBoolean: Boolean(pushTokenSnapshot),
    pushTokenSecret: pushTokenSnapshot ?? undefined,
  });
};
