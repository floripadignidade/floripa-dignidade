/**
 * @file libs/core/routing/src/lib/logic/atomic/ValidateRouteAuthority.ts
 * @section Routing Logic - Route Authority Validator (Atom)
 * @description Validador perimetral de control de acceso basado en roles (RBAC).
 * Evalúa mediante jerarquía ordinal si el rol institucional posee autoridad suficiente
 * para transitar por la ruta solicitada con límite estricto de segmento `(?:\/|$)`,
 * soportando prefijos BCP 47 (ADR 0030) y trazabilidad conforme a `TelemetrySignalSchema`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 (Seguridad) y ADR 0030.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  IDENTITY_ACCESS_ROLES_COLLECTION,
  IdentityAccessRoleSchema,
  type TIdentityAccessRole,
} from '@floripa-dignidade/contracts';
import { ValidationException } from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

import { ROUTE_PROTECTION_MANIFESTO } from '../../constants/RouteAuthorityManifesto';

const ROUTE_AUTHORITY_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'ROUTE_AUTHORITY_VALIDATOR',
);

const UNAUTHORIZED_ACCESS_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'UNAUTHORIZED_ACCESS_ATTEMPT_DETECTED',
);

const ROUTE_ACCESS_AUTHORIZED_OPERATION_CODE: OperationCode =
  OperationCodeSchema.parse('ROUTE_ACCESS_AUTHORIZED');

const BCP47_LOCALE_PREFIX_REGEX = /^\/[a-z]{2,3}(?:-[A-Za-z0-9]+)?(?=\/|$)/i;

const ROUTING_AUTHORITY_WEIGHTS_MAPPING: Readonly<Record<TIdentityAccessRole, number>> =
  Object.freeze({
    INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR: 100,
    PLATFORM_GLOBAL_MANAGER: 90,
    ORGANIZATION_ADMINISTRATOR: 80,
    ORGANIZATION_OPERATOR: 70,
    IDENTITY_REGISTERED: 20,
    IDENTITY_ANONYMOUS: 0,
  });

interface IRoutePrefixMatcher {
  readonly pathPrefixLiteral: string;
  readonly requiredRoleLiteral: TIdentityAccessRole;
  readonly segmentMatcherPattern: RegExp;
}

const escapeRegularExpressionAction = (rawSegmentLiteral: string): string =>
  rawSegmentLiteral.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const ROUTE_PREFIX_MATCHERS_COLLECTION: readonly IRoutePrefixMatcher[] = Object.freeze(
  Object.entries(ROUTE_PROTECTION_MANIFESTO).map(([pathPrefixLiteral, requiredRoleLiteral]) =>
    Object.freeze({
      pathPrefixLiteral,
      requiredRoleLiteral,
      segmentMatcherPattern: new RegExp(
        `^${escapeRegularExpressionAction(pathPrefixLiteral)}(?:/|$)`,
      ),
    }),
  ),
);

const stripLocalePrefixAction = (rawPathnameLiteral: string): string => {
  const leadingSlashPathnameLiteral = rawPathnameLiteral.startsWith('/')
    ? rawPathnameLiteral
    : `/${rawPathnameLiteral}`;
  const strippedPathnameLiteral = leadingSlashPathnameLiteral.replace(
    BCP47_LOCALE_PREFIX_REGEX,
    '',
  );

  if (strippedPathnameLiteral.length === 0) {
    return '/';
  }

  return strippedPathnameLiteral.startsWith('/')
    ? strippedPathnameLiteral
    : `/${strippedPathnameLiteral}`;
};

const findMatchingProtectedRouteAction = (
  normalizedRawPathnameLiteral: string,
  strippedPathnameLiteral: string,
): IRoutePrefixMatcher | undefined =>
  ROUTE_PREFIX_MATCHERS_COLLECTION.find(
    (matcherSnapshot) =>
      matcherSnapshot.segmentMatcherPattern.test(strippedPathnameLiteral) ||
      matcherSnapshot.segmentMatcherPattern.test(normalizedRawPathnameLiteral),
  );

const evaluateOrdinalRoleAuthorityAction = (
  activeCitizenAuthorityRoleLiteral: string,
  requiredAuthorityRoleLiteral: TIdentityAccessRole,
): boolean => {
  const parsedActiveRoleResult = IdentityAccessRoleSchema.safeParse(
    activeCitizenAuthorityRoleLiteral,
  );
  if (!parsedActiveRoleResult.success) {
    return false;
  }

  const activeAuthorityWeightNumeric =
    ROUTING_AUTHORITY_WEIGHTS_MAPPING[parsedActiveRoleResult.data];
  const requiredAuthorityWeightNumeric =
    ROUTING_AUTHORITY_WEIGHTS_MAPPING[requiredAuthorityRoleLiteral];

  return activeAuthorityWeightNumeric >= requiredAuthorityWeightNumeric;
};

/**
 * Evalúa si el rol del usuario posee autoridad jerárquica suficiente para acceder a la ruta solicitada.
 *
 * @param requestedPathnameLiteral - Ruta destino solicitada en la petición HTTP.
 * @param activeCitizenAuthorityRoleLiteral - Rol institucional asignado a la identidad (por defecto anónimo).
 * @param correlationIdentifierFallback - Identificador de correlación opcional para trazabilidad distribuida.
 * @returns {boolean} Verdadero si la ruta es pública o el rol satisface la política ordinal de acceso.
 * @throws {ValidationException} Si el rol institucional no cumple el requisito mínimo de la ruta.
 */
export const ValidateRouteAuthority = (
  requestedPathnameLiteral: string,
  activeCitizenAuthorityRoleLiteral: string = IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_ANONYMOUS,
  correlationIdentifierFallback?: string,
): boolean => {
  const correlationIdentifier: CorrelationIdentifier = ResolveCorrelationIdentifier(
    correlationIdentifierFallback,
  );
  const normalizedRawPathnameLiteral = requestedPathnameLiteral.startsWith('/')
    ? requestedPathnameLiteral
    : `/${requestedPathnameLiteral}`;
  const strippedPathnameLiteral = stripLocalePrefixAction(normalizedRawPathnameLiteral);
  const matchedProtectedRoute = findMatchingProtectedRouteAction(
    normalizedRawPathnameLiteral,
    strippedPathnameLiteral,
  );

  if (!matchedProtectedRoute) {
    return true;
  }

  const minimumRequiredAuthorityRoleLiteral = matchedProtectedRoute.requiredRoleLiteral;
  const isAuthoritySufficientBoolean = evaluateOrdinalRoleAuthorityAction(
    activeCitizenAuthorityRoleLiteral,
    minimumRequiredAuthorityRoleLiteral,
  );

  if (!isAuthoritySufficientBoolean) {
    void EmitTelemetrySignal({
      occurrenceTimestampISO: new Date().toISOString(),
      severityLevelLiteral: 'WARNING',
      moduleIdentifierLiteral: ROUTE_AUTHORITY_MODULE_IDENTIFIER,
      operationCodeLiteral: UNAUTHORIZED_ACCESS_OPERATION_CODE,
      correlationIdentifier,
      messageContentLiteral: `Bloqueo de seguridad perimetral: La identidad [${activeCitizenAuthorityRoleLiteral}] intentó acceder a [${requestedPathnameLiteral}].`,
      semanticIntentTag: 'SECURITY_ROUTE_AUTHORITY_VIOLATION',
      contextMetadataSnapshot: Object.freeze({
        requestedPathLiteral: requestedPathnameLiteral,
        normalizedPathnameLiteral: strippedPathnameLiteral,
        matchedRoutePrefixLiteral: matchedProtectedRoute.pathPrefixLiteral,
        requiredAuthorityRoleLiteral: minimumRequiredAuthorityRoleLiteral,
        activeAuthorityRoleLiteral: activeCitizenAuthorityRoleLiteral,
      }),
    });

    throw new ValidationException('AUTORIDAD_INSUFICIENTE_PARA_RUTA', {
      requiredAuthorityRoleLiteral: minimumRequiredAuthorityRoleLiteral,
      activeCitizenAuthorityRoleLiteral,
      correlationIdentifier,
    });
  }

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'INFO',
    moduleIdentifierLiteral: ROUTE_AUTHORITY_MODULE_IDENTIFIER,
    operationCodeLiteral: ROUTE_ACCESS_AUTHORIZED_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral: `Acceso autorizado para ruta protegida: [${requestedPathnameLiteral}].`,
    semanticIntentTag: 'SECURITY_ROUTE_AUTHORITY_CONFIRMED',
    contextMetadataSnapshot: Object.freeze({
      requestedPathLiteral: requestedPathnameLiteral,
      matchedRoutePrefixLiteral: matchedProtectedRoute.pathPrefixLiteral,
      activeAuthorityRoleLiteral: activeCitizenAuthorityRoleLiteral,
    }),
  });

  return true;
};
