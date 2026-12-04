/**
 * @file libs/shared/utility/src/index.ts
 * @section Shared Utility - Isomorphic Package Entry Point (Master Barrel)
 * @description Punto de entrada isomórfico para utilidades transversales de
 * privacidad LGPD, cabeceras HTTP, fusión de estilos Tailwind, sensores puros
 * de presencia, evaluación de fortaleza de contraseñas, enrutamiento seguro por rol
 * y contratos/sanitizadores puros de almacenamiento.
 *
 * Las operaciones servidor de carga hacia Supabase Storage (`PersistMultimediaEvidence`
 * y `ExecuteCloudStorageUpload`) residen en `@floripa-dignidade/shared-utility/server`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Verbatim Module Syntax).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

/** Versión de paquete sincronizada tras el aislamiento servidor `./server` y nivelación OEDP-V18.1. */
export const SHARED_UTILITY_VERSION = '1.3.0';

/**
 * @domain 1. PRIVACIDAD CIUDADANA (LGPD)
 */
export {
  MaskCitizenIdentity,
  MaskedIdentityLiteralSchema,
  MaskSovereignIdentity,
} from './logic/MaskSovereignIdentity';

export type { TMaskedIdentityLiteral } from './logic/MaskSovereignIdentity';

export {
  IdentityMaskingStrategySchema,
  MaskIdentityParametersSchema,
} from './logic/schemas/MaskSovereignIdentity.schema';

export type {
  IMaskIdentityParameters,
  TIdentityMaskingStrategy,
} from './logic/schemas/MaskSovereignIdentity.schema';

/**
 * @domain 2. ESTILOS Y CABECERAS HTTP DE SEGURIDAD
 */
export { GlobalStyleClassMerger } from './styles/GlobalStyleClassMerger';
export { GLOBAL_SECURITY_HEADERS_COLLECTION } from './headers/GlobalSecurityHeaders';
export type { ISecurityHeader } from './headers/GlobalSecurityHeaders';

/**
 * @domain 3. PRESENCIA EN CLIENTE
 */
export { DetermineTargetPresenceStatus } from './logic/DetermineTargetPresenceStatus';
export type { TPresenceStatusLiteral } from './logic/DetermineTargetPresenceStatus';

/**
 * @domain 4. CONTRATOS Y UTILIDADES PURAS DE ALMACENAMIENTO
 */
export {
  EvidenceCategorySchema,
  EvidenceIdentifierSchema,
  MAXIMUM_MULTIMEDIA_FILE_SIZE_BYTES_QUANTITY,
  MultimediaEvidencePayloadSchema,
} from './storage/schemas/MultimediaEvidence.schema';

export type {
  IMultimediaEvidencePayload,
  TEvidenceCategory,
  TEvidenceIdentifier,
} from './storage/schemas/MultimediaEvidence.schema';

export {
  EnterpriseStoragePathLiteralSchema,
  GenerateEnterpriseStoragePathParametersSchema,
  InstitutionalContextMetadataContractSchema,
} from './storage/schemas/EnterpriseStoragePath.schema';

export type {
  IGenerateEnterpriseStoragePathParameters,
  TEnterpriseStoragePathLiteral,
} from './storage/schemas/EnterpriseStoragePath.schema';

export { MultimediaVaultResultSchema } from './storage/schemas/MultimediaVaultResult.schema';
export type { IMultimediaVaultResult } from './storage/schemas/MultimediaVaultResult.schema';

export {
  CloudStorageUploadParametersSchema,
  DEFAULT_STORAGE_CACHE_CONTROL_SECONDS_LITERAL,
  DEFAULT_STORAGE_UPLOAD_TIMEOUT_IN_MILLISECONDS_QUANTITY,
  MAXIMUM_STORAGE_UPLOAD_BYTES_QUANTITY,
} from './storage/schemas/CloudStorageUpload.schema';

export type {
  ICloudStorageUploadParameters,
  IValidatedCloudStorageUploadParameters,
} from './storage/schemas/CloudStorageUpload.schema';

export {
  type THeterogeneousBinarySourceData,
  TransformToSovereignBinary,
  TransformToStandardBinaryBuffer,
} from './storage/logic/TransformToSovereignBinary';

export {
  GenerateEnterpriseStoragePath,
  GenerateSovereignStoragePath,
} from './storage/logic/GenerateSovereignStoragePath';

export { SanitizeOrganizationPathSegment } from './storage/logic/SanitizeOrganizationPathSegment';
export { SanitizeStorageFileName } from './storage/logic/SanitizeStorageFileName';
export {
  BuildStorageAccessUrl,
  type TStorageAccessScopeLiteral,
} from './storage/logic/BuildStorageAccessUrl';
export { BuildStorageUploadEndpointUrl } from './storage/logic/BuildStorageUploadEndpointUrl';
export {
  BuildCloudStorageUploadHeaders,
  type ICloudStorageUploadHeadersInput,
} from './storage/logic/BuildCloudStorageUploadHeaders';
export { ConvertUint8ArrayToExactArrayBuffer } from './storage/logic/ConvertUint8ArrayToExactArrayBuffer';
export { NormalizeCloudStorageUploadError } from './storage/logic/NormalizeCloudStorageUploadError';

/**
 * @domain 5. UTILIDADES PURAS DE SEGURIDAD Y ENRUTAMIENTO POR ROL
 */
export {
  EvaluatePasswordStrength,
  type IPasswordStrengthEvaluationResult,
  type TPasswordStrengthTierLiteral,
} from './logic/EvaluatePasswordStrength';

export {
  type IResolveRoleDashboardRouteParameters,
  ROLE_DASHBOARD_SUBPATH_BY_ROLE_MAPPING,
  ResolveRoleDashboardRoute,
} from './logic/ResolveRoleDashboardRoute';
