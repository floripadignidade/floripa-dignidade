/**
 * @file libs/contracts/src/lib/identity/IdentityAccessRole.schema.ts
 * @section User Management & Identity - Authority Role Canonical Bridge
 * @description Puente nominal de re-exportación hacia `UserAccessRole.schema.ts` (SSOT),
 * eliminando la duplicación de catálogo y esquema Zod entre contratos de identidad
 * y preservando compatibilidad con `IdentityProfile.schema.ts`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Mantenibilidad y Seguridad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  IDENTITY_ACCESS_ROLES_COLLECTION,
  IdentityAccessRoleSchema,
  type TIdentityAccessRole,
} from './UserAccessRole.schema';

export { IDENTITY_ACCESS_ROLES_COLLECTION, IdentityAccessRoleSchema };
export type { TIdentityAccessRole };
