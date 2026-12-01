/**
 * @file apps/content-manager-system/src/collections/governance/organizations/OrganizationsAccessPolicy.ts
 * @section CMS Governance - Organizations Access Policy (Atom)
 * @description Átomo encargado del control de acceso basado en roles (RBAC) para
 * la colección de organizaciones institucionales. Restringe lecturas públicas a entidades
 * en estado `'ACTIVE'` mientras permite gestión administrativa según `@floripa-dignidade/contracts`.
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

const AUTHORIZED_GOVERNANCE_ROLES_COLLECTION: readonly TIdentityAccessRole[] = Object.freeze([
  IDENTITY_ACCESS_ROLES_COLLECTION.INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR,
  IDENTITY_ACCESS_ROLES_COLLECTION.PLATFORM_GLOBAL_MANAGER,
]);

const hasOrganizationManagementAuthorityBoolean = (assignedRoleCandidate: unknown): boolean => {
  const roleValidationResult = IdentityAccessRoleSchema.safeParse(assignedRoleCandidate);
  return (
    roleValidationResult.success &&
    AUTHORIZED_GOVERNANCE_ROLES_COLLECTION.includes(roleValidationResult.data)
  );
};

const isInfrastructureAdministrativeAuditorBoolean = (assignedRoleCandidate: unknown): boolean =>
  assignedRoleCandidate === IDENTITY_ACCESS_ROLES_COLLECTION.INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR;

/**
 * @name ORGANIZATIONS_ACCESS_POLICY
 * @description Matriz inmutable de control de acceso RBAC para organizaciones en el CMS.
 * Visitantes no privilegiados solo consultan organizaciones con estado `'ACTIVE'`.
 */
export const ORGANIZATIONS_ACCESS_POLICY: NonNullable<CollectionConfig['access']> = Object.freeze({
  read: ({ req: { user } }) => {
    if (hasOrganizationManagementAuthorityBoolean(user?.['assignedAuthorityRoleLiteral'])) {
      return true;
    }

    return {
      operationalStatusLiteral: {
        equals: 'ACTIVE',
      },
    };
  },
  create: ({ req: { user } }) =>
    hasOrganizationManagementAuthorityBoolean(user?.['assignedAuthorityRoleLiteral']),
  update: ({ req: { user } }) =>
    hasOrganizationManagementAuthorityBoolean(user?.['assignedAuthorityRoleLiteral']),
  delete: ({ req: { user } }) =>
    isInfrastructureAdministrativeAuditorBoolean(user?.['assignedAuthorityRoleLiteral']),
});
