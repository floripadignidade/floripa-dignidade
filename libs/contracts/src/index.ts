/**
 * @file libs/contracts/src/index.ts
 * @section Enterprise Contracts - Master Domain Barrel (SSOT)
 * @description Punto de entrada único para los contratos estructurales, esquemas Zod,
 * identificadores nominales y tipos canónicos del ecosistema Floripa Dignidade.
 *
 * Se organiza en 3 dominios canónicos:
 * 1. Dominio de Gestión e Identidad Institucional (RBAC, Perfiles, Sesiones y Documentos).
 * 2. Dominio de Datos Financieros y Presupuestarios Municipales.
 * 3. Dominio de Internacionalización BCP 47 (Catálogos y Registro Congelado).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Mantenibilidad y Seguridad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

// ============================================================================
// @domain 1. MANAGEMENT & IDENTITY SSOT
// ============================================================================

export {
  IDENTITY_ACCESS_ROLES_COLLECTION,
  IdentityAccessRoleSchema,
  USER_ACCESS_ROLES_COLLECTION,
  UserAccessRoleSchema,
} from './lib/identity/UserAccessRole.schema';
export type { TIdentityAccessRole, UserAccessRole } from './lib/identity/UserAccessRole.schema';

export {
  DeviceFingerprintIdentifierSchema,
  IdentityIdentifierSchema,
  OrganizationIdentifierSchema,
  TerritorialTechnicalIdentifierSchema,
} from './lib/identity/schemas/IdentityIdentifiers.schema';
export type {
  TDeviceFingerprintIdentifier,
  TIdentityIdentifier,
  TOrganizationIdentifier,
  TTerritorialTechnicalIdentifier,
} from './lib/identity/schemas/IdentityIdentifiers.schema';

export {
  CitizenCpfSchema,
  EnterpriseCnpjSchema,
  validateModulo11CheckDigitAction,
} from './lib/identity/schemas/IdentityDocument.schema';
export type { TCitizenCpf, TEnterpriseCnpj } from './lib/identity/schemas/IdentityDocument.schema';

export {
  ContactPointMetadataSchema,
  IdentityProfileSchema,
  IdentityTrustLevelEnum,
  TerritorialAddressSnapshotSchema,
} from './lib/identity/schemas/IdentityProfile.schema';
export type {
  IContactPointMetadata,
  IIdentityProfile,
  ITerritorialAddressSnapshot,
  TIdentityTrustLevel,
} from './lib/identity/schemas/IdentityProfile.schema';

export { UserIdentitySchema, type IUserIdentity } from './lib/identity/UserIdentity.schema';

export {
  AccessIntegrityRequestSchema,
  type IAccessIntegrityRequest,
} from './lib/identity/schemas/AccessIntegrityRequest.schema';

export {
  AnonymizeIdentityNameSchema,
  type IAnonymizeIdentityNameParameters,
} from './lib/identity/schemas/AnonymizeIdentityName.schema';

export {
  IdentityAuthorityAuditSchema,
  IdentityAuthorityResultSchema,
  SocialIdentityProviderSchema,
  type IIdentityAuthorityAuditParameters,
  type IIdentityAuthorityResult,
  type SocialIdentityProvider,
} from './lib/identity/schemas/IdentityAuthorityAudit.schema';

export {
  EvaluateIdentityAuthoritySchema,
  SynchronizeIdentityAuthoritySchema,
  type IEvaluateIdentityAuthorityParameters,
  type ISynchronizeIdentityAuthorityParameters,
} from './lib/identity/schemas/IdentityOperations.schema';

export {
  IdentityPhysicalRecordSchema,
  type IIdentityPhysicalRecord,
} from './lib/identity/schemas/IdentityPhysicalRecord.schema';

export {
  IdentitySecurityStandardsSchema,
  type IIdentitySecurityStandards,
} from './lib/identity/schemas/IdentitySecurityStandards.schema';

export {
  IdentitySeniorityResultSchema,
  type IIdentitySeniorityResult,
} from './lib/identity/schemas/IdentitySeniority.schema';

export {
  ValidateAdministrativeAuthoritySchema,
  type IValidateAdministrativeAuthorityParameters,
} from './lib/identity/schemas/ValidateAdministrativeAuthority.schema';

export {
  IdentityLinguisticDictionarySchema,
  type IIdentityLinguisticDictionary,
} from './lib/identity/i18n/IdentityLinguistic.schema';

export {
  CITIZEN_SESSION_MAX_AGE_SECONDS_QUANTITY,
  ORGANIZATION_SESSION_MAX_AGE_SECONDS_QUANTITY,
  PRIVILEGED_SESSION_MAX_AGE_SECONDS_QUANTITY,
  PROFILE_SESSION_POLICY_BY_ROLE_MAPPING,
  PortalSessionClaimsSchema,
  PortalSessionSnapshotSchema,
  ProfileSessionPolicyEntrySchema,
  ProfileSessionPolicyRegistrySchema,
  type IPortalSessionClaims,
  type IPortalSessionSnapshot,
  type IProfileSessionPolicyEntry,
} from './lib/identity/schemas/ProfileSessionPolicy.schema';

// ============================================================================
// @domain 2. FINANCIAL & MUNICIPAL DATA SSOT
// ============================================================================

export {
  ExpenditureAuditMetadataSchema,
  FunctionalCategorySchema,
  ProviderMetadataSchema,
  ProviderTaxIdentifierSchema,
  PublicExpenditureIdentifierSchema,
  PublicExpenditureSchema,
} from './lib/financial/PublicExpenditure.schema';
export type {
  IPublicExpenditure,
  TProviderTaxIdentifier,
  TPublicExpenditureIdentifier,
} from './lib/financial/PublicExpenditure.schema';

// ============================================================================
// @domain 3. INTERNATIONALIZATION & LOCALES SSOT
// ============================================================================

export {
  LocaleRegistryEntrySchema,
  LocaleTextDirectionSchema,
  type ILocaleRegistryEntry,
  type TLocaleTextDirection,
} from './lib/internationalization/LocaleRegistryContract.schema';

export { LocalesRegistryCollectionSchema } from './lib/internationalization/LocalesRegistryIntegrity.schema';

export {
  ACTIVE_LOCALES_ENTRIES_COLLECTION,
  CATALOGED_LOCALE_CODES_COLLECTION,
  CatalogedLocaleSchema,
  DEFAULT_LOCALE_IDENTIFIER,
  SUPPORTED_LOCALE_CODES_COLLECTION,
  SUPPORTED_LOCALES_REGISTRY,
  SupportedLocaleSchema,
  type ICatalogedLocale,
  type ISupportedLocale,
  type TCatalogedLocale,
  type TSupportedLocale,
} from './lib/internationalization/SupportedLocales.schema';
