/**
 * @file libs/modules/identity/src/lib/logic/atomic/ResolveRoleDashboardRoute.ts
 * @section User Management & Identity - Role Dashboard Route Resolver (Atom)
 * @description Resuelve de forma determinista y segura la ruta localizada de destino
 * según el rol institucional asignado al actor (`RouteAuthorityManifesto`), protegiendo
 * las redirecciones post-autenticación contra ataques Open Redirect.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y BCP 47.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  DEFAULT_LOCALE_IDENTIFIER,
  IDENTITY_ACCESS_ROLES_COLLECTION,
  IdentityAccessRoleSchema,
  SupportedLocaleSchema,
  type TIdentityAccessRole,
  type TSupportedLocale,
} from '@floripa-dignidade/contracts';

/**
 * @name ROLE_DASHBOARD_SUBPATH_BY_ROLE_MAPPING
 * @description Mapa inmutable sincronizado 1:1 con `ROUTE_PROTECTION_MANIFESTO` en `routing`.
 */
export const ROLE_DASHBOARD_SUBPATH_BY_ROLE_MAPPING: Readonly<Record<TIdentityAccessRole, string>> =
  Object.freeze({
    [IDENTITY_ACCESS_ROLES_COLLECTION.INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR]: '/auditoria',
    [IDENTITY_ACCESS_ROLES_COLLECTION.PLATFORM_GLOBAL_MANAGER]: '/administracion',
    [IDENTITY_ACCESS_ROLES_COLLECTION.ORGANIZATION_ADMINISTRATOR]: '/gestion',
    [IDENTITY_ACCESS_ROLES_COLLECTION.ORGANIZATION_OPERATOR]: '/gestion',
    [IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_REGISTERED]: '/perfil',
    [IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_ANONYMOUS]: '',
  });

const SAFE_INTERNAL_ROUTE_PATTERN = /^\/(?!\/)[a-zA-Z0-9/_-]{1,160}$/;
const BLOCKED_LOOP_SUFFIXES_COLLECTION: readonly string[] = Object.freeze([
  '/unauthorized',
  '/error',
]);

export interface IResolveRoleDashboardRouteParameters {
  readonly assignedAuthorityRoleLiteral: TIdentityAccessRole;
  readonly localeIdentifier?: string;
  readonly requestedNextPathLiteral?: string | null;
}

const resolveSafeInternalReturnPathAction = (
  requestedNextPathLiteral: string | null | undefined,
  validatedLocaleLiteral: TSupportedLocale,
): string | null => {
  if (!requestedNextPathLiteral) {
    return null;
  }

  const trimmedPathLiteral = requestedNextPathLiteral.trim();
  const isSafeInternalRouteBoolean = SAFE_INTERNAL_ROUTE_PATTERN.test(trimmedPathLiteral);
  if (!isSafeInternalRouteBoolean) {
    return null;
  }

  const hasLoopSuffixBoolean = BLOCKED_LOOP_SUFFIXES_COLLECTION.some((suffixLiteral) =>
    trimmedPathLiteral.endsWith(suffixLiteral),
  );
  if (hasLoopSuffixBoolean) {
    return null;
  }

  const firstSegmentLiteral = trimmedPathLiteral.split('/')[1] ?? '';
  const hasLocalePrefixBoolean = SupportedLocaleSchema.safeParse(firstSegmentLiteral).success;

  return hasLocalePrefixBoolean
    ? trimmedPathLiteral
    : `/${validatedLocaleLiteral}${trimmedPathLiteral}`;
};

/**
 * Calcula la ruta localizada de destino post-autenticación según rol o retorno seguro.
 *
 * @param parametersSnapshot - Rol institucional, locale BCP 47 y ruta de retorno opcional.
 * @returns {string} Ruta interna segura localizada lista para redirección en servidor o cliente.
 */
export const ResolveRoleDashboardRoute = (
  parametersSnapshot: IResolveRoleDashboardRouteParameters,
): string => {
  const localeValidationResult = SupportedLocaleSchema.safeParse(
    parametersSnapshot.localeIdentifier,
  );
  const validatedLocaleLiteral: TSupportedLocale = localeValidationResult.success
    ? localeValidationResult.data
    : DEFAULT_LOCALE_IDENTIFIER;

  const safeRequestedReturnPathLiteral = resolveSafeInternalReturnPathAction(
    parametersSnapshot.requestedNextPathLiteral,
    validatedLocaleLiteral,
  );
  if (safeRequestedReturnPathLiteral !== null) {
    return safeRequestedReturnPathLiteral;
  }

  const roleValidationResult = IdentityAccessRoleSchema.safeParse(
    parametersSnapshot.assignedAuthorityRoleLiteral,
  );
  const resolvedRoleLiteral: TIdentityAccessRole = roleValidationResult.success
    ? roleValidationResult.data
    : IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_ANONYMOUS;

  const dashboardSubpathLiteral = ROLE_DASHBOARD_SUBPATH_BY_ROLE_MAPPING[resolvedRoleLiteral];
  return `/${validatedLocaleLiteral}${dashboardSubpathLiteral}`;
};
