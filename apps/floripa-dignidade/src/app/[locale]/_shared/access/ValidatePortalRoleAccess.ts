/**
 * @file apps/floripa-dignidade/src/app/[locale]/_shared/access/ValidatePortalRoleAccess.ts
 * @section Portal Security - Role-Based Page Access Guard (Atom)
 * @description Verifica en servidor la cookie `__Host-fd_portal_session` (`fd_portal_session`
 * en desarrollo local) mediante `VerifyPortalSessionToken`, evalúa la jerarquía ordinal
 * RBAC en `EvaluateIdentityAuthorityHierarchy` y aplica redirección Fail-Closed hacia
 * `/[locale]/unauthorized` fuera de `try/catch` para preservar `NEXT_REDIRECT`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Security Hardening).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y RFC 6265bis.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

import {
  IDENTITY_ACCESS_ROLES_COLLECTION,
  type TIdentityAccessRole,
  type TSupportedLocale,
} from '@floripa-dignidade/contracts';
import {
  EvaluateIdentityAuthorityHierarchy,
  PORTAL_SESSION_DEV_COOKIE_NAME_LITERAL,
  PORTAL_SESSION_HOST_COOKIE_NAME_LITERAL,
  VerifyPortalSessionToken,
} from '@floripa-dignidade/identity';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

export interface IValidatePortalRoleAccessParameters {
  readonly targetLocaleIdentifier: TSupportedLocale;
  readonly protectedRouteLiteral: string;
  readonly requiredMinimumRoleLiteral: TIdentityAccessRole;
  readonly correlationIdentifier?: string;
}

export interface IPortalRoleAccessContext {
  readonly isAuthenticatedSessionBoolean: boolean;
  readonly sessionIdentifier: string | null;
  readonly identityIdentifier: string | null;
  readonly activeAuthorityRoleLiteral: TIdentityAccessRole;
  readonly anonymizedPublicNameLiteral: string | null;
  readonly trustWeightScoreNumeric: number;
  readonly sessionMaxAgeInSecondsQuantity: number;
  readonly expiresAtTimestampISO: string | null;
  readonly correlationIdentifier: CorrelationIdentifier;
}

const GUARD_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('PORTAL_ROLE_ACCESS_GUARD');
const ACCESS_DENIED_OPERATION_CODE = OperationCodeSchema.parse('PORTAL_ROLE_ACCESS_DENIED');
const ACCESS_GRANTED_OPERATION_CODE = OperationCodeSchema.parse('PORTAL_ROLE_ACCESS_GRANTED');

const readAndVerifySessionCookieAction = async (correlationIdentifier: CorrelationIdentifier) => {
  const cookieStore = await cookies();
  const rawTokenLiteral =
    cookieStore.get(PORTAL_SESSION_HOST_COOKIE_NAME_LITERAL)?.value ??
    cookieStore.get(PORTAL_SESSION_DEV_COOKIE_NAME_LITERAL)?.value;

  if (!rawTokenLiteral) {
    return null;
  }

  return await VerifyPortalSessionToken(rawTokenLiteral, { correlationIdentifier });
};

/**
 * Exige sesión autenticada válida y rango RBAC mínimo para vistas especializadas por rol.
 *
 * @param parametersSnapshot - Locale, ruta protegida, rol mínimo y correlación SRE.
 * @returns {Promise<IPortalRoleAccessContext>} Contexto inmutable del actor verificado.
 */
export const ValidatePortalRoleAccess = async (
  parametersSnapshot: IValidatePortalRoleAccessParameters,
): Promise<IPortalRoleAccessContext> => {
  const { targetLocaleIdentifier, protectedRouteLiteral, requiredMinimumRoleLiteral } =
    parametersSnapshot;
  const correlationIdentifier = ResolveCorrelationIdentifier(
    parametersSnapshot.correlationIdentifier,
  );

  const verifiedSnapshot = await readAndVerifySessionCookieAction(correlationIdentifier);
  const activeRoleLiteral: TIdentityAccessRole =
    verifiedSnapshot?.assignedAuthorityRoleLiteral ??
    IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_ANONYMOUS;

  const isAuthorizedByHierarchyBoolean =
    verifiedSnapshot !== null &&
    verifiedSnapshot.isAuthenticatedBoolean &&
    (await EvaluateIdentityAuthorityHierarchy(
      {
        activeRoleLiteral,
        requiredRoleLiteral: requiredMinimumRoleLiteral,
      },
      correlationIdentifier,
    ));

  if (!isAuthorizedByHierarchyBoolean || verifiedSnapshot === null) {
    void EmitTelemetrySignal({
      occurrenceTimestampISO: new Date().toISOString(),
      severityLevelLiteral: 'WARNING',
      moduleIdentifierLiteral: GUARD_MODULE_IDENTIFIER,
      operationCodeLiteral: ACCESS_DENIED_OPERATION_CODE,
      correlationIdentifier,
      messageContentLiteral: `Acceso denegado a ruta protegida [${protectedRouteLiteral}].`,
      semanticIntentTag: 'RBAC_DASHBOARD_BOUNDARY_REJECTION',
      contextMetadataSnapshot: Object.freeze({
        attemptedRoleLiteral: activeRoleLiteral,
        requiredMinimumRoleLiteral,
        hasSessionSnapshotBoolean: verifiedSnapshot !== null,
        protectedRouteLiteral,
      }),
    });

    redirect(
      `/${targetLocaleIdentifier}/unauthorized?from=${encodeURIComponent(protectedRouteLiteral)}&trace=${encodeURIComponent(correlationIdentifier)}`,
    );
  }

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'INFO',
    moduleIdentifierLiteral: GUARD_MODULE_IDENTIFIER,
    operationCodeLiteral: ACCESS_GRANTED_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral: `Acceso concedido al panel especializado [${protectedRouteLiteral}].`,
    semanticIntentTag: 'RBAC_DASHBOARD_BOUNDARY_GRANTED',
    contextMetadataSnapshot: Object.freeze({
      activeAuthorityRoleLiteral: verifiedSnapshot.assignedAuthorityRoleLiteral,
      protectedRouteLiteral,
    }),
  });

  return Object.freeze({
    isAuthenticatedSessionBoolean: verifiedSnapshot.isAuthenticatedBoolean,
    sessionIdentifier: verifiedSnapshot.sessionIdentifier,
    identityIdentifier: verifiedSnapshot.identityIdentifier,
    activeAuthorityRoleLiteral: verifiedSnapshot.assignedAuthorityRoleLiteral,
    anonymizedPublicNameLiteral: verifiedSnapshot.anonymizedPublicNameLiteral,
    trustWeightScoreNumeric: verifiedSnapshot.trustWeightScoreNumeric,
    sessionMaxAgeInSecondsQuantity: verifiedSnapshot.sessionMaxAgeInSecondsQuantity,
    expiresAtTimestampISO: verifiedSnapshot.expiresAtTimestampISO,
    correlationIdentifier,
  });
};
