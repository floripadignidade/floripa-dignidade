/**
 * @file libs/modules/messaging-engine/src/lib/logic/atomic/ValidateCommunicationGroupAdn.ts
 * @section Messaging Logic - Communication Group Validator (Atom)
 * @description Átomo encargado de validar la integridad estructural de un círculo de
 * comunicación contra `CommunicationGroupSchema` mediante `safeParse`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { ValidationException } from '@floripa-dignidade/exceptions';

import {
  CommunicationGroupSchema,
  type ICommunicationGroup,
} from '../../schemas/CommunicationGroup.schema';

/**
 * Valida la carga útil de un círculo de comunicación contra `CommunicationGroupSchema`.
 *
 * @param unvalidatedPayload - Datos crudos de entrada a validar.
 * @returns {ICommunicationGroup} Objeto validado e inmutable.
 * @throws {ValidationException} Si la carga útil incumple el contrato Zod.
 */
export const ValidateCommunicationGroupAdn = (unvalidatedPayload: unknown): ICommunicationGroup => {
  const validationResult = CommunicationGroupSchema.safeParse(unvalidatedPayload);

  if (!validationResult.success) {
    throw new ValidationException('COMMUNICATION_GROUP_CONTRACT_VIOLATION', {
      intentLiteral: 'VALIDATE_GROUP_INTEGRITY',
      validationIssuesCollection: validationResult.error.flatten(),
    });
  }

  return validationResult.data;
};
