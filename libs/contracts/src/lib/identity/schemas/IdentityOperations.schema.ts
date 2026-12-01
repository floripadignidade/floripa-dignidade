/**
 * @file libs/contracts/src/lib/identity/schemas/IdentityOperations.schema.ts
 * @section User Management & Identity - Identity Operations Contracts (SSOT)
 * @description Define los esquemas Zod inmutables para la evaluación jerárquica de roles
 * y la sincronización de autoridad institucional hacia el ledger de identidades.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Confiabilidad y Seguridad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import { IdentityAccessRoleSchema } from '../UserAccessRole.schema';
import {
  IdentityAuthorityResultSchema,
  type SocialIdentityProvider,
  SocialIdentityProviderSchema,
} from './IdentityAuthorityAudit.schema';
import {
  IdentityIdentifierSchema,
  OrganizationIdentifierSchema,
} from './IdentityIdentifiers.schema';

export { SocialIdentityProviderSchema };
export type { SocialIdentityProvider };

/**
 * @name EvaluateIdentityAuthoritySchema
 * @description Esquema de validación para la comparación jerárquica entre el rol activo y el requerido.
 */
export const EvaluateIdentityAuthoritySchema = z
  .object({
    activeRoleLiteral: IdentityAccessRoleSchema.describe(
      'Rol de autoridad institucional actualmente asignado a la identidad solicitante.',
    ),
    requiredRoleLiteral: IdentityAccessRoleSchema.describe(
      'Nivel de autoridad mínimo exigido por la operación o recurso.',
    ),
  })
  .readonly()
  .describe('Contrato de entrada para la evaluación jerárquica de autoridad institucional.');

export type IEvaluateIdentityAuthorityParameters = z.infer<typeof EvaluateIdentityAuthoritySchema>;

/**
 * @name SynchronizeIdentityAuthoritySchema
 * @description Esquema de validación para sincronizar el resultado de autoridad hacia la persistencia.
 */
export const SynchronizeIdentityAuthoritySchema = z
  .object({
    identityIdentifier: IdentityIdentifierSchema.describe(
      'Identificador único nominal de la identidad ciudadana.',
    ),
    organizationIdentifier: OrganizationIdentifierSchema.describe(
      'Identificador nominal de la organización o jurisdicción multi-tenant.',
    ),
    authorityResultSnapshot: IdentityAuthorityResultSchema.describe(
      'Resultado consolidado del cálculo de autoridad.',
    ),
    correlationIdentifier: z
      .string()
      .uuid()
      .describe('Identificador UUID v4 de correlación distribuida de la transacción.'),
  })
  .readonly()
  .describe('Contrato de sincronización de autoridad hacia el ledger de identidades.');

export type ISynchronizeIdentityAuthorityParameters = z.infer<
  typeof SynchronizeIdentityAuthoritySchema
>;
