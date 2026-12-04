/**
 * @file libs/modules/identity/src/index.ts
 * @section User Management & Identity - Package Entry Point (Master Barrel)
 * @description Único punto de exportación autorizado para el módulo de identidad
 * y autoridad institucional. Orquesta el acceso unificado a los motores de control
 * de acceso basado en roles (RBAC), sincronización de confianza bayesiana, privacidad
 * cívica (LGPD), evaluación/hashing PBKDF2 de contraseñas, control de bloqueo temporal,
 * primitivas PKCE OAuth/OIDC y sesiones HttpOnly del portal.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Seguridad y Mantenibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

/**
 * @version 1.3.2
 * Estatus: Incorporación de átomos PKCE, estado OAuth firmado y re-exportación SSOT desde shared-utility.
 */
export const MODULE_IDENTITY_VERSION = '1.3.2';

/**
 * @section 1. Orquestadores de Negocio Multi-tenant
 * Flujos principales de autorización y sincronización con el Ledger Cloud.
 */
export { ValidateAccessIntegrity } from './lib/logic/ValidateAccessIntegrity';
export { SynchronizeIdentityAuthority } from './lib/logic/SynchronizeIdentityAuthority';

/**
 * @section 2. Átomos de Lógica Pura (Identity, Authority, Credentials & OAuth PKCE)
 * Funciones determinísticas y criptográficas para cálculo de confianza, privacidad y acceso.
 */
export { AnonymizeIdentityName } from './lib/logic/atomic/AnonymizeIdentityName';
export { CalculateIdentityAuthority } from './lib/logic/atomic/CalculateIdentityAuthority';
export { CalculateIdentitySeniorityBonus } from './lib/logic/atomic/CalculateIdentitySeniorityBonus';
export {
  CITIZEN_LOGIN_LOCKOUT_SECONDS_QUANTITY,
  ComputeFailedLoginAttemptTransition,
  EvaluateCitizenAccountLockStatus,
  type ICitizenAccountLockStatus,
  type IFailedLoginTransitionResult,
  MAXIMUM_CITIZEN_LOGIN_ATTEMPTS_QUANTITY,
} from './lib/logic/atomic/EvaluateCitizenLoginLock';
export { EvaluateIdentityAuthorityHierarchy } from './lib/logic/atomic/EvaluateIdentityAuthorityHierarchy';
export {
  GenerateOAuthPkceChallenge,
  type IOAuthPkceChallengeSnapshot,
} from './lib/logic/atomic/GenerateOAuthPkceChallenge';
export {
  DerivePbkdf2Sha256BytesAction,
  HashCitizenPassword,
  type IHashedCitizenPasswordResult,
  PASSWORD_HASH_ALGORITHM_LITERAL,
  PBKDF2_ITERATIONS_QUANTITY,
  PBKDF2_SALT_BYTE_LENGTH_QUANTITY,
} from './lib/logic/atomic/HashCitizenPassword';
export {
  type IRecordCitizenLoginAttemptParameters,
  RecordCitizenLoginAttemptOutcome,
} from './lib/logic/atomic/ManageCitizenLoginAttempts';
export {
  type IGovBrTrustMappingResult,
  MapGovBrTrustLevel,
} from './lib/logic/atomic/MapGovBrTrustLevel';
export { MapIdentityAuthorityBonuses } from './lib/logic/atomic/MapIdentityAuthorityBonuses';
export { MapIdentityAuthorityToPhysicalRecord } from './lib/logic/atomic/MapIdentityAuthorityToPhysicalRecord';
export {
  type IOAuthStateClaims,
  type ISignOAuthStateParameters,
  OAUTH_STATE_COOKIE_MAX_AGE_SECONDS_QUANTITY,
  OAUTH_STATE_DEV_COOKIE_NAME_LITERAL,
  OAUTH_STATE_HOST_COOKIE_NAME_LITERAL,
  OAuthStateClaimsSchema,
  ResolveOAuthStateCookieNameLiteral,
  SignOAuthStateToken,
  VerifyOAuthStateToken,
} from './lib/logic/atomic/OAuthStateCookieToken';
export {
  TransmitIdentityAuthorityLedgerPatch,
  TransmitIdentityAuthorityLedgerPatch as TransmitIdentityLedgerPatch,
} from './lib/logic/atomic/TransmitIdentityAuthorityLedgerPatch';
export { ValidateInfrastructureAdministrativeAuthority } from './lib/logic/atomic/ValidateInfrastructureAdministrativeAuthority';
export {
  type IVerifyCitizenPasswordParameters,
  VerifyCitizenPassword,
} from './lib/logic/atomic/VerifyCitizenPassword';

/**
 * @section 3. Infraestructura de Referencia (Ground Truth)
 * Constantes institucionales inmutables para calibración de algoritmos y políticas de acceso.
 */
export { AUTHORITY_WEIGHT_GROUND_TRUTH } from './lib/constants/AuthorityWeightGroundTruth';
export { IDENTITY_SECURITY_STANDARDS } from './lib/constants/IdentitySecurityStandards';

/**
 * @section 4. Contratos de Identidad y Utilidades SSOT Re-exportadas
 * Re-exportación institucional desde `@floripa-dignidade/contracts` y `@floripa-dignidade/shared-utility`.
 */
export {
  IdentityAccessRoleSchema,
  IdentityAccessRoleSchema as UserAccessRoleSchema,
  IdentityProfileSchema,
  IdentityProfileSchema as UserIdentitySchema,
  IdentityTrustLevelEnum,
} from '@floripa-dignidade/contracts';

export type {
  IIdentityProfile,
  IIdentityProfile as IUserIdentity,
  TIdentityAccessRole,
  TIdentityAccessRole as UserAccessRole,
  TIdentityTrustLevel,
} from '@floripa-dignidade/contracts';

export {
  EvaluatePasswordStrength,
  type IPasswordStrengthEvaluationResult,
  type IResolveRoleDashboardRouteParameters,
  ResolveRoleDashboardRoute,
  ROLE_DASHBOARD_SUBPATH_BY_ROLE_MAPPING,
  type TPasswordStrengthTierLiteral,
} from '@floripa-dignidade/shared-utility';

export {
  PORTAL_SESSION_DEV_COOKIE_NAME_LITERAL,
  PORTAL_SESSION_HOST_COOKIE_NAME_LITERAL,
  ResolvePortalCookieNameLiteral,
  ResolveProfileSessionPolicy,
} from './lib/logic/atomic/ResolveProfileSessionPolicy';

export { SignPortalSessionToken } from './lib/logic/atomic/SignPortalSessionToken';
export type {
  ISignedPortalSessionResult,
  ISignPortalSessionTokenParameters,
} from './lib/logic/atomic/SignPortalSessionToken';

export { VerifyPortalSessionToken } from './lib/logic/atomic/VerifyPortalSessionToken';
export type { IVerifyPortalSessionTokenOptions } from './lib/logic/atomic/VerifyPortalSessionToken';
