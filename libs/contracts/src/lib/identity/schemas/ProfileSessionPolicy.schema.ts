/**
 * @file libs/contracts/src/lib/identity/schemas/ProfileSessionPolicy.schema.ts
 * @section User Management & Identity - Profile Session Policy Contracts (SSOT)
 * @description Única Fuente de Verdad (SSOT) para la duración de cookies `HttpOnly`
 * según el perfil institucional (`TIdentityAccessRole`) y los contratos de sesión del
 * portal ciudadano. Garantiza sesiones persistentes de 1 año para perfiles ciudadanos
 * y ventanas acotadas para perfiles administrativos conforme a ISO/IEC 27001 y LGPD.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y RFC 6265bis.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import {
  IDENTITY_ACCESS_ROLES_COLLECTION,
  IdentityAccessRoleSchema,
  type TIdentityAccessRole,
} from '../UserAccessRole.schema';

/** Duración persistente de 1 año (365 días en segundos) para perfiles ciudadanos. */
export const CITIZEN_SESSION_MAX_AGE_SECONDS_QUANTITY = 31_536_000;

/** Duración persistente de 7 días en segundos para operadores y administradores de organización. */
export const ORGANIZATION_SESSION_MAX_AGE_SECONDS_QUANTITY = 604_800;

/** Duración acotada de 2 horas en segundos para roles globales y auditores de infraestructura. */
export const PRIVILEGED_SESSION_MAX_AGE_SECONDS_QUANTITY = 7_200;

/**
 * @name ProfileSessionPolicyEntrySchema
 * @description Contrato inmutable de la política de expiración y persistencia para un rol.
 */
export const ProfileSessionPolicyEntrySchema = z
  .object({
    roleLiteral: IdentityAccessRoleSchema,
    maxAgeInSecondsQuantity: z.number().int().positive(),
    isPersistentCookieBoolean: z.boolean(),
    policyTierLiteral: z.enum([
      'CITIZEN_LONG_TERM_PERSISTENT',
      'ORGANIZATION_BOUNDED_PERSISTENT',
      'PRIVILEGED_SHORT_LIVED',
    ]),
  })
  .readonly();

export type IProfileSessionPolicyEntry = z.infer<typeof ProfileSessionPolicyEntrySchema>;

/**
 * @name ProfileSessionPolicyRegistrySchema
 * @description Valida cobertura completa y estricta de los 6 roles definidos en `IdentityAccessRoleSchema`.
 */
export const ProfileSessionPolicyRegistrySchema = z
  .object({
    [IDENTITY_ACCESS_ROLES_COLLECTION.INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR]:
      ProfileSessionPolicyEntrySchema,
    [IDENTITY_ACCESS_ROLES_COLLECTION.PLATFORM_GLOBAL_MANAGER]: ProfileSessionPolicyEntrySchema,
    [IDENTITY_ACCESS_ROLES_COLLECTION.ORGANIZATION_ADMINISTRATOR]: ProfileSessionPolicyEntrySchema,
    [IDENTITY_ACCESS_ROLES_COLLECTION.ORGANIZATION_OPERATOR]: ProfileSessionPolicyEntrySchema,
    [IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_REGISTERED]: ProfileSessionPolicyEntrySchema,
    [IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_ANONYMOUS]: ProfileSessionPolicyEntrySchema,
  })
  .strict()
  .readonly();

const rawProfileSessionPolicyMapping: Record<TIdentityAccessRole, IProfileSessionPolicyEntry> = {
  [IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_REGISTERED]: Object.freeze({
    roleLiteral: IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_REGISTERED,
    maxAgeInSecondsQuantity: CITIZEN_SESSION_MAX_AGE_SECONDS_QUANTITY,
    isPersistentCookieBoolean: true,
    policyTierLiteral: 'CITIZEN_LONG_TERM_PERSISTENT',
  }),
  [IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_ANONYMOUS]: Object.freeze({
    roleLiteral: IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_ANONYMOUS,
    maxAgeInSecondsQuantity: CITIZEN_SESSION_MAX_AGE_SECONDS_QUANTITY,
    isPersistentCookieBoolean: true,
    policyTierLiteral: 'CITIZEN_LONG_TERM_PERSISTENT',
  }),
  [IDENTITY_ACCESS_ROLES_COLLECTION.ORGANIZATION_OPERATOR]: Object.freeze({
    roleLiteral: IDENTITY_ACCESS_ROLES_COLLECTION.ORGANIZATION_OPERATOR,
    maxAgeInSecondsQuantity: ORGANIZATION_SESSION_MAX_AGE_SECONDS_QUANTITY,
    isPersistentCookieBoolean: true,
    policyTierLiteral: 'ORGANIZATION_BOUNDED_PERSISTENT',
  }),
  [IDENTITY_ACCESS_ROLES_COLLECTION.ORGANIZATION_ADMINISTRATOR]: Object.freeze({
    roleLiteral: IDENTITY_ACCESS_ROLES_COLLECTION.ORGANIZATION_ADMINISTRATOR,
    maxAgeInSecondsQuantity: ORGANIZATION_SESSION_MAX_AGE_SECONDS_QUANTITY,
    isPersistentCookieBoolean: true,
    policyTierLiteral: 'ORGANIZATION_BOUNDED_PERSISTENT',
  }),
  [IDENTITY_ACCESS_ROLES_COLLECTION.PLATFORM_GLOBAL_MANAGER]: Object.freeze({
    roleLiteral: IDENTITY_ACCESS_ROLES_COLLECTION.PLATFORM_GLOBAL_MANAGER,
    maxAgeInSecondsQuantity: PRIVILEGED_SESSION_MAX_AGE_SECONDS_QUANTITY,
    isPersistentCookieBoolean: false,
    policyTierLiteral: 'PRIVILEGED_SHORT_LIVED',
  }),
  [IDENTITY_ACCESS_ROLES_COLLECTION.INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR]: Object.freeze({
    roleLiteral: IDENTITY_ACCESS_ROLES_COLLECTION.INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR,
    maxAgeInSecondsQuantity: PRIVILEGED_SESSION_MAX_AGE_SECONDS_QUANTITY,
    isPersistentCookieBoolean: false,
    policyTierLiteral: 'PRIVILEGED_SHORT_LIVED',
  }),
};

/**
 * @name PROFILE_SESSION_POLICY_BY_ROLE_MAPPING
 * @description Mapa inmutable y certificado por Zod con el TTL exacto por perfil institucional.
 */
export const PROFILE_SESSION_POLICY_BY_ROLE_MAPPING: Readonly<
  Record<TIdentityAccessRole, IProfileSessionPolicyEntry>
> = Object.freeze(ProfileSessionPolicyRegistrySchema.parse(rawProfileSessionPolicyMapping));

/**
 * @name PortalSessionClaimsSchema
 * @description Claims firmados criptográficamente en la cookie `HttpOnly` del portal (sin PII).
 */
export const PortalSessionClaimsSchema = z
  .object({
    sessionIdentifier: z.string().trim().uuid(),
    identityIdentifier: z.string().trim().min(1).max(128),
    assignedAuthorityRoleLiteral: IdentityAccessRoleSchema,
    anonymizedPublicNameLiteral: z.string().trim().min(1).max(120),
    trustWeightScoreNumeric: z.number().min(0.1).max(1.0),
    issuedAtEpochSecondsNumeric: z.number().int().positive(),
    expiresAtEpochSecondsNumeric: z.number().int().positive(),
  })
  .readonly();

export type IPortalSessionClaims = z.infer<typeof PortalSessionClaimsSchema>;

/**
 * @name PortalSessionSnapshotSchema
 * @description Snapshot seguro e inmutable expuesto a páginas RSC, Route Handlers y `proxy.ts`.
 */
export const PortalSessionSnapshotSchema = z
  .object({
    isAuthenticatedBoolean: z.boolean(),
    sessionIdentifier: z.string().trim().uuid().nullable(),
    identityIdentifier: z.string().trim().min(1).max(128).nullable(),
    assignedAuthorityRoleLiteral: IdentityAccessRoleSchema,
    anonymizedPublicNameLiteral: z.string().trim().min(1).max(120).nullable(),
    trustWeightScoreNumeric: z.number().min(0.1).max(1.0),
    sessionMaxAgeInSecondsQuantity: z.number().int().nonnegative(),
    expiresAtTimestampISO: z.string().datetime().nullable(),
    correlationIdentifier: z.string().uuid(),
  })
  .readonly();

export type IPortalSessionSnapshot = z.infer<typeof PortalSessionSnapshotSchema>;
