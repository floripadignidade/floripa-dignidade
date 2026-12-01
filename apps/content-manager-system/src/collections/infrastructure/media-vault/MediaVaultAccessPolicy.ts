/**
 * @file apps/content-manager-system/src/collections/infrastructure/media-vault/MediaVaultAccessPolicy.ts
 * @section CMS Infrastructure - Media Vault Access Policy (Atom)
 * @description Átomo encargado del control de acceso basado en roles (RBAC) para el
 * acervo multimedia institucional. Aplica política Fail-Closed restringiendo consultas de
 * metadatos en REST/GraphQL a sesiones autenticadas con rol autorizado (`@floripa-dignidade/contracts`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0031).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { CollectionConfig } from 'payload';

import {
  IDENTITY_ACCESS_ROLES_COLLECTION,
  IdentityAccessRoleSchema,
  type TIdentityAccessRole,
} from '@floripa-dignidade/contracts';

const AUTHORIZED_READ_AND_UPLOAD_ROLES_COLLECTION: readonly TIdentityAccessRole[] = Object.freeze([
  IDENTITY_ACCESS_ROLES_COLLECTION.INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR,
  IDENTITY_ACCESS_ROLES_COLLECTION.PLATFORM_GLOBAL_MANAGER,
  IDENTITY_ACCESS_ROLES_COLLECTION.ORGANIZATION_ADMINISTRATOR,
  IDENTITY_ACCESS_ROLES_COLLECTION.ORGANIZATION_OPERATOR,
  IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_REGISTERED,
]);

const AUTHORIZED_UPDATE_ROLES_COLLECTION: readonly TIdentityAccessRole[] = Object.freeze([
  IDENTITY_ACCESS_ROLES_COLLECTION.INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR,
  IDENTITY_ACCESS_ROLES_COLLECTION.PLATFORM_GLOBAL_MANAGER,
  IDENTITY_ACCESS_ROLES_COLLECTION.ORGANIZATION_ADMINISTRATOR,
]);

const AUTHORIZED_DELETION_ROLES_COLLECTION: readonly TIdentityAccessRole[] = Object.freeze([
  IDENTITY_ACCESS_ROLES_COLLECTION.INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR,
  IDENTITY_ACCESS_ROLES_COLLECTION.PLATFORM_GLOBAL_MANAGER,
]);

const hasMatchingAuthorityRoleBoolean = (
  assignedRoleCandidate: unknown,
  allowedRolesCollection: readonly TIdentityAccessRole[],
): boolean => {
  const roleValidationResult = IdentityAccessRoleSchema.safeParse(assignedRoleCandidate);
  return roleValidationResult.success && allowedRolesCollection.includes(roleValidationResult.data);
};

/**
 * @name MEDIA_VAULT_ACCESS_POLICY
 * @description Matriz inmutable de control de acceso RBAC para la colección `media-vault`.
 * Lectura, carga, edición y borrado requieren sesión autenticada según nivel jerárquico.
 */
export const MEDIA_VAULT_ACCESS_POLICY: NonNullable<CollectionConfig['access']> = Object.freeze({
  read: ({ req: { user } }) =>
    hasMatchingAuthorityRoleBoolean(
      user?.['assignedAuthorityRoleLiteral'],
      AUTHORIZED_READ_AND_UPLOAD_ROLES_COLLECTION,
    ),
  create: ({ req: { user } }) =>
    hasMatchingAuthorityRoleBoolean(
      user?.['assignedAuthorityRoleLiteral'],
      AUTHORIZED_READ_AND_UPLOAD_ROLES_COLLECTION,
    ),
  update: ({ req: { user } }) =>
    hasMatchingAuthorityRoleBoolean(
      user?.['assignedAuthorityRoleLiteral'],
      AUTHORIZED_UPDATE_ROLES_COLLECTION,
    ),
  delete: ({ req: { user } }) =>
    hasMatchingAuthorityRoleBoolean(
      user?.['assignedAuthorityRoleLiteral'],
      AUTHORIZED_DELETION_ROLES_COLLECTION,
    ),
});
