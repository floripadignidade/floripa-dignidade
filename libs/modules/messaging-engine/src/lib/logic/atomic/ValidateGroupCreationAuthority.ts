/**
 * @file libs/modules/messaging-engine/src/lib/logic/atomic/ValidateGroupCreationAuthority.ts
 * @section Messaging Logic - Group Creation Authority Validator (Atom)
 * @description Valida la jerarquía RBAC contra el catálogo oficial SSOT
 * (`IDENTITY_ACCESS_ROLES_COLLECTION`) delegando la evaluación ordinal en
 * `EvaluateIdentityAuthorityHierarchy` (`@floripa-dignidade/identity`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  IDENTITY_ACCESS_ROLES_COLLECTION,
  IdentityAccessRoleSchema,
} from '@floripa-dignidade/contracts';
import { ValidationException } from '@floripa-dignidade/exceptions';
import { EvaluateIdentityAuthorityHierarchy } from '@floripa-dignidade/identity';
import { ResolveCorrelationIdentifier } from '@floripa-dignidade/telemetry';

/**
 * Verifica que el rol asignado cumpla o supere el rango de `ORGANIZATION_OPERATOR`.
 *
 * @param assignedRoleLiteral - Rol institucional del actor solicitante.
 * @param correlationIdentifierFallback - UUID v4 opcional de trazabilidad distribuida.
 * @throws {ValidationException} Si el rol es inválido o carece de autoridad suficiente.
 */
export const ValidateGroupCreationAuthority = async (
  assignedRoleLiteral: string,
  correlationIdentifierFallback?: string,
): Promise<void> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);
  const roleValidationResult = IdentityAccessRoleSchema.safeParse(assignedRoleLiteral);

  if (!roleValidationResult.success) {
    throw new ValidationException('INSUFFICIENT_CREATION_AUTHORITY', {
      intentLiteral: 'CREATE_COMMUNICATION_GROUP',
      providedRoleLiteral: assignedRoleLiteral,
      correlationIdentifier,
    });
  }

  const isAuthorizedBoolean = await EvaluateIdentityAuthorityHierarchy(
    {
      activeRoleLiteral: roleValidationResult.data,
      requiredRoleLiteral: IDENTITY_ACCESS_ROLES_COLLECTION.ORGANIZATION_OPERATOR,
    },
    correlationIdentifier,
  );

  if (!isAuthorizedBoolean) {
    throw new ValidationException('INSUFFICIENT_CREATION_AUTHORITY', {
      intentLiteral: 'CREATE_COMMUNICATION_GROUP',
      providedRoleLiteral: roleValidationResult.data,
      requiredMinimumRoleLiteral: IDENTITY_ACCESS_ROLES_COLLECTION.ORGANIZATION_OPERATOR,
      correlationIdentifier,
    });
  }
};
