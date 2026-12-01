/**
 * @file apps/content-manager-system/src/infrastructure/auth/CmsSessionEvaluationHelpers.ts
 * @section CMS Authentication - Session Snapshot Evaluation Helpers (Atom)
 * @description Funciones puras y consultas auxiliares para evaluar identidad autenticada,
 * estado de bootstrap inicial (`totalDocs === 0`) y respaldo Fail-Closed en el CMS.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0031).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { Payload } from 'payload';

import { IdentityAccessRoleSchema, type TIdentityAccessRole } from '@floripa-dignidade/contracts';
import type { CorrelationIdentifier } from '@floripa-dignidade/telemetry';

import {
  CMS_AUTHORIZED_OPERATOR_ROLES_COLLECTION,
  CmsSessionSnapshotSchema,
  type ICmsSessionSnapshot,
} from './schemas/CmsSessionSnapshot.schema';

const isPlainObjectRecord = (candidateValue: unknown): candidateValue is Record<string, unknown> =>
  typeof candidateValue === 'object' && candidateValue !== null && !Array.isArray(candidateValue);

const extractSafeStringProperty = (
  rawRecord: Record<string, unknown>,
  keyLiteral: string,
): string | null => {
  const candidateValue = rawRecord[keyLiteral];
  return typeof candidateValue === 'string' && candidateValue.trim().length > 0
    ? candidateValue.trim()
    : null;
};

/**
 * Evalúa un usuario autenticado por Payload y construye su snapshot RBAC inmutable sin PII.
 *
 * @param rawAuthenticatedUser - Objeto usuario retornado por `payload.auth`.
 * @param correlationIdentifier - Identificador único de correlación de la petición.
 * @param verifiedAtTimestampISO - Marca temporal ISO 8601 de verificación.
 * @returns {ICmsSessionSnapshot} Snapshot validado de sesión autenticada.
 */
export const evaluateAuthenticatedUserSession = (
  rawAuthenticatedUser: unknown,
  correlationIdentifier: CorrelationIdentifier,
  verifiedAtTimestampISO: string,
): ICmsSessionSnapshot => {
  const authenticatedUserRecord = isPlainObjectRecord(rawAuthenticatedUser)
    ? rawAuthenticatedUser
    : {};

  const rawRoleCandidate = authenticatedUserRecord['assignedAuthorityRoleLiteral'];
  const roleValidationResult = IdentityAccessRoleSchema.safeParse(rawRoleCandidate);
  const assignedAuthorityRoleLiteral: TIdentityAccessRole | null = roleValidationResult.success
    ? roleValidationResult.data
    : null;

  const isAuthorizedForAdminBoolean =
    assignedAuthorityRoleLiteral !== null &&
    CMS_AUTHORIZED_OPERATOR_ROLES_COLLECTION.includes(assignedAuthorityRoleLiteral);

  const rawIdentifierCandidate = authenticatedUserRecord['id'];
  const userIdentifierLiteral =
    rawIdentifierCandidate !== undefined && rawIdentifierCandidate !== null
      ? String(rawIdentifierCandidate)
      : 'UNKNOWN_USER';

  return CmsSessionSnapshotSchema.parse({
    sessionStatusLiteral: isAuthorizedForAdminBoolean
      ? 'AUTHENTICATED_OPERATOR'
      : 'INSUFFICIENT_AUTHORITY',
    isAuthenticatedBoolean: true,
    isAuthorizedForAdminBoolean,
    userIdentifierLiteral,
    assignedAuthorityRoleLiteral,
    operatorDisplayNameLiteral: extractSafeStringProperty(
      authenticatedUserRecord,
      'fullLegalNameLiteral',
    ),
    correlationIdentifier,
    verifiedAtTimestampISO,
  });
};

/**
 * Determina si un visitante sin sesión requiere bootstrap inicial (`totalDocs === 0`).
 *
 * @param payloadInstance - Instancia activa de Payload CMS.
 * @param correlationIdentifier - Identificador único de correlación.
 * @param verifiedAtTimestampISO - Marca temporal ISO 8601 de verificación.
 * @returns {Promise<ICmsSessionSnapshot>} Snapshot `BOOTSTRAP_REQUIRED` o `UNAUTHENTICATED_VISITOR`.
 */
export const evaluateUnauthenticatedVisitorState = async (
  payloadInstance: Payload,
  correlationIdentifier: CorrelationIdentifier,
  verifiedAtTimestampISO: string,
): Promise<ICmsSessionSnapshot> => {
  const { totalDocs } = await payloadInstance.count({
    collection: 'citizen-users',
    overrideAccess: true,
  });

  const isBootstrapRequiredBoolean = totalDocs === 0;

  return CmsSessionSnapshotSchema.parse({
    sessionStatusLiteral: isBootstrapRequiredBoolean
      ? 'BOOTSTRAP_REQUIRED'
      : 'UNAUTHENTICATED_VISITOR',
    isAuthenticatedBoolean: false,
    isAuthorizedForAdminBoolean: false,
    userIdentifierLiteral: null,
    assignedAuthorityRoleLiteral: null,
    operatorDisplayNameLiteral: null,
    correlationIdentifier,
    verifiedAtTimestampISO,
  });
};

/**
 * Construye un snapshot Fail-Closed seguro cuando ocurre un fallo de verificación.
 *
 * @param correlationIdentifier - Identificador único de correlación.
 * @returns {ICmsSessionSnapshot} Snapshot denegado sin privilegios.
 */
export const buildFailClosedSessionSnapshot = (
  correlationIdentifier: CorrelationIdentifier,
): ICmsSessionSnapshot =>
  CmsSessionSnapshotSchema.parse({
    sessionStatusLiteral: 'UNAUTHENTICATED_VISITOR',
    isAuthenticatedBoolean: false,
    isAuthorizedForAdminBoolean: false,
    userIdentifierLiteral: null,
    assignedAuthorityRoleLiteral: null,
    operatorDisplayNameLiteral: null,
    correlationIdentifier,
    verifiedAtTimestampISO: new Date().toISOString(),
  });
