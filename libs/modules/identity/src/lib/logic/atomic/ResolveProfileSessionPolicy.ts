/**
 * @file libs/modules/identity/src/lib/logic/atomic/ResolveProfileSessionPolicy.ts
 * @section User Management & Identity - Profile Session Policy Resolver (Atom)
 * @description Resuelve de forma determinista la política de expiración de cookie (`1 año`
 * para ciudadanos, `7 días` organizacional y `2 horas` para perfiles administrativos) y el
 * nombre seguro de cookie RFC 6265bis (`__Host-` en HTTPS).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  IdentityAccessRoleSchema,
  type IProfileSessionPolicyEntry,
  PROFILE_SESSION_POLICY_BY_ROLE_MAPPING,
  type TIdentityAccessRole,
} from '@floripa-dignidade/contracts';
import { ValidationException } from '@floripa-dignidade/exceptions';

/** Nombre canónico de cookie en producción HTTPS con blindaje `__Host-` (RFC 6265bis). */
export const PORTAL_SESSION_HOST_COOKIE_NAME_LITERAL = '__Host-fd_portal_session';

/** Nombre de cookie para desarrollo local sobre HTTP sin TLS. */
export const PORTAL_SESSION_DEV_COOKIE_NAME_LITERAL = 'fd_portal_session';

/**
 * Resuelve el nombre oficial de cookie de sesión del portal según el protocolo activo.
 *
 * @param isSecureHttpsProtocolBoolean - Verdadero cuando el origen utiliza TLS HTTPS.
 * @returns {string} Nombre de cookie conforme a RFC 6265bis.
 */
export const ResolvePortalCookieNameLiteral = (isSecureHttpsProtocolBoolean: boolean): string =>
  isSecureHttpsProtocolBoolean
    ? PORTAL_SESSION_HOST_COOKIE_NAME_LITERAL
    : PORTAL_SESSION_DEV_COOKIE_NAME_LITERAL;

/**
 * Resuelve la política inmutable de expiración y persistencia de sesión para un perfil.
 *
 * @param assignedAuthorityRoleCandidate - Rol institucional asignado al actor.
 * @returns {IProfileSessionPolicyEntry} Política certificada con `maxAgeInSecondsQuantity`.
 * @throws {ValidationException} Si el rol proporcionado no pertenece al catálogo SSOT.
 */
export const ResolveProfileSessionPolicy = (
  assignedAuthorityRoleCandidate: TIdentityAccessRole,
): IProfileSessionPolicyEntry => {
  const roleValidationResult = IdentityAccessRoleSchema.safeParse(assignedAuthorityRoleCandidate);

  if (!roleValidationResult.success) {
    throw new ValidationException('INVALID_ROLE_FOR_SESSION_POLICY', {
      attemptedRoleLiteral: String(assignedAuthorityRoleCandidate),
      validationIssuesCollection: roleValidationResult.error.flatten(),
    });
  }

  return PROFILE_SESSION_POLICY_BY_ROLE_MAPPING[roleValidationResult.data];
};
