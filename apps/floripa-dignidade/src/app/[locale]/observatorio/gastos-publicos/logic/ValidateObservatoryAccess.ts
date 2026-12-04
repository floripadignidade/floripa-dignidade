/**
 * @file apps/floripa-dignidade/src/app/[locale]/observatorio/gastos-publicos/logic/ValidateObservatoryAccess.ts
 * @section Observatory Logic - Security & Session Access Guard (Atom)
 * @description Verifica la cookie de sesión `__Host-fd_portal_session` (`fd_portal_session`
 * en desarrollo local) mediante `VerifyPortalSessionToken`, evalúa la matriz de acceso
 * diferenciada por rol (`IDENTITY_ANONYMOUS` resúmenes públicos; `IDENTITY_REGISTERED`+
 * exportación CSV/JSON y desglose detallado) y retorna un contexto inmutable. Preserva
 * `redirect()` fuera de `try/catch` para proteger la señal `NEXT_REDIRECT`.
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

export interface IValidateObservatoryAccessOptions {
  readonly requirePrivilegedRoleBoolean?: boolean;
  readonly correlationIdentifier?: string;
}

export interface IObservatoryAccessContext {
  readonly activeAuthorityRoleLiteral: TIdentityAccessRole;
  readonly isAuthenticatedSessionBoolean: boolean;
  readonly canExportForensicDataBoolean: boolean;
  readonly canViewDetailedBreakdownBoolean: boolean;
  readonly anonymizedPublicNameLiteral: string | null;
  readonly correlationIdentifier: CorrelationIdentifier;
}

interface ISessionAuthorityContext {
  readonly activeAuthorityRoleLiteral: TIdentityAccessRole;
  readonly isSessionTokenInvalidBoolean: boolean;
  readonly isAuthenticatedSessionBoolean: boolean;
  readonly anonymizedPublicNameLiteral: string | null;
}

const GUARD_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('OBSERVATORY_ACCESS_GUARD');
const ACCESS_DENIED_OPERATION_CODE = OperationCodeSchema.parse('OBSERVATORY_ACCESS_DENIED');
const ACCESS_GRANTED_OPERATION_CODE = OperationCodeSchema.parse('OBSERVATORY_ACCESS_GRANTED');
const OBSERVATORY_ROUTE_LITERAL = '/observatorio/gastos-publicos';

const resolveSessionAuthorityContextAction = async (
  correlationIdentifier: CorrelationIdentifier,
): Promise<ISessionAuthorityContext> => {
  const cookieStore = await cookies();
  const rawSessionTokenLiteral =
    cookieStore.get(PORTAL_SESSION_HOST_COOKIE_NAME_LITERAL)?.value ??
    cookieStore.get(PORTAL_SESSION_DEV_COOKIE_NAME_LITERAL)?.value;

  if (!rawSessionTokenLiteral) {
    return {
      activeAuthorityRoleLiteral: IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_ANONYMOUS,
      isSessionTokenInvalidBoolean: false,
      isAuthenticatedSessionBoolean: false,
      anonymizedPublicNameLiteral: null,
    };
  }

  const verifiedSessionSnapshot = await VerifyPortalSessionToken(rawSessionTokenLiteral, {
    correlationIdentifier,
  });

  if (verifiedSessionSnapshot === null) {
    return {
      activeAuthorityRoleLiteral: IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_ANONYMOUS,
      isSessionTokenInvalidBoolean: true,
      isAuthenticatedSessionBoolean: false,
      anonymizedPublicNameLiteral: null,
    };
  }

  return {
    activeAuthorityRoleLiteral: verifiedSessionSnapshot.assignedAuthorityRoleLiteral,
    isSessionTokenInvalidBoolean: false,
    isAuthenticatedSessionBoolean: verifiedSessionSnapshot.isAuthenticatedBoolean,
    anonymizedPublicNameLiteral: verifiedSessionSnapshot.anonymizedPublicNameLiteral,
  };
};

/**
 * Valida la sesión del portal y retorna las capacidades permitidas en el Observatorio.
 *
 * @param targetLocaleIdentifier - Código BCP 47 validado de la ruta actual.
 * @param optionsSnapshot - Política opcional de restricción administrativa y correlación.
 * @returns {Promise<IObservatoryAccessContext>} Contexto inmutable de autorización y capacidades.
 */
export const ValidateObservatoryAccess = async (
  targetLocaleIdentifier: TSupportedLocale,
  optionsSnapshot: IValidateObservatoryAccessOptions = {},
): Promise<IObservatoryAccessContext> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(optionsSnapshot.correlationIdentifier);
  const shouldRequirePrivilegedRoleBoolean = optionsSnapshot.requirePrivilegedRoleBoolean ?? false;
  const requiredMinimumRoleLiteral = shouldRequirePrivilegedRoleBoolean
    ? IDENTITY_ACCESS_ROLES_COLLECTION.ORGANIZATION_OPERATOR
    : IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_ANONYMOUS;

  const sessionAuthorityContext = await resolveSessionAuthorityContextAction(correlationIdentifier);

  const isAuthorizedByRoleBoolean =
    !sessionAuthorityContext.isSessionTokenInvalidBoolean &&
    (await EvaluateIdentityAuthorityHierarchy(
      {
        activeRoleLiteral: sessionAuthorityContext.activeAuthorityRoleLiteral,
        requiredRoleLiteral: requiredMinimumRoleLiteral,
      },
      correlationIdentifier,
    ));

  if (!isAuthorizedByRoleBoolean) {
    void EmitTelemetrySignal({
      occurrenceTimestampISO: new Date().toISOString(),
      severityLevelLiteral: 'WARNING',
      moduleIdentifierLiteral: GUARD_MODULE_IDENTIFIER,
      operationCodeLiteral: ACCESS_DENIED_OPERATION_CODE,
      correlationIdentifier,
      messageContentLiteral: 'Acceso rechazado al Observatorio de Gastos Públicos.',
      semanticIntentTag: 'RBAC_BOUNDARY_REJECTION',
      contextMetadataSnapshot: Object.freeze({
        attemptedRoleLiteral: sessionAuthorityContext.activeAuthorityRoleLiteral,
        requiredMinimumRoleLiteral,
        isSessionTokenInvalidBoolean: sessionAuthorityContext.isSessionTokenInvalidBoolean,
        targetRouteLiteral: OBSERVATORY_ROUTE_LITERAL,
      }),
    });

    redirect(
      `/${targetLocaleIdentifier}/unauthorized?from=${encodeURIComponent(OBSERVATORY_ROUTE_LITERAL)}&trace=${encodeURIComponent(correlationIdentifier)}`,
    );
  }

  const isRegisteredOrHigherBoolean =
    sessionAuthorityContext.isAuthenticatedSessionBoolean &&
    (await EvaluateIdentityAuthorityHierarchy(
      {
        activeRoleLiteral: sessionAuthorityContext.activeAuthorityRoleLiteral,
        requiredRoleLiteral: IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_REGISTERED,
      },
      correlationIdentifier,
    ));

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'INFO',
    moduleIdentifierLiteral: GUARD_MODULE_IDENTIFIER,
    operationCodeLiteral: ACCESS_GRANTED_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral: 'Acceso concedido al Observatorio de Gastos Públicos.',
    semanticIntentTag: 'RBAC_BOUNDARY_GRANTED',
    contextMetadataSnapshot: Object.freeze({
      activeAuthorityRoleLiteral: sessionAuthorityContext.activeAuthorityRoleLiteral,
      isAuthenticatedSessionBoolean: sessionAuthorityContext.isAuthenticatedSessionBoolean,
      canExportForensicDataBoolean: isRegisteredOrHigherBoolean,
      canViewDetailedBreakdownBoolean: isRegisteredOrHigherBoolean,
      targetRouteLiteral: OBSERVATORY_ROUTE_LITERAL,
    }),
  });

  return Object.freeze({
    activeAuthorityRoleLiteral: sessionAuthorityContext.activeAuthorityRoleLiteral,
    isAuthenticatedSessionBoolean: sessionAuthorityContext.isAuthenticatedSessionBoolean,
    canExportForensicDataBoolean: isRegisteredOrHigherBoolean,
    canViewDetailedBreakdownBoolean: isRegisteredOrHigherBoolean,
    anonymizedPublicNameLiteral: sessionAuthorityContext.anonymizedPublicNameLiteral,
    correlationIdentifier,
  });
};
