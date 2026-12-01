/**
 * @file libs/shared/utility/src/server.ts
 * @section Shared Utility - Server Storage Entry Point
 * @description Punto de entrada exclusivo para entornos servidor/Edge que encapsula la
 * persistencia binaria hacia Supabase Storage (`PersistMultimediaEvidence`,
 * `ExecuteCloudStorageUpload`) y evita arrastrar `ValidateEnvironmentContract`
 * (`SUPABASE_SERVICE_ROLE_KEY`) al bundle cliente.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

export { PersistMultimediaEvidence } from './storage/PersistMultimediaEvidence';
export { ExecuteCloudStorageUpload } from './storage/logic/ExecuteCloudStorageUpload';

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

export { MultimediaVaultResultSchema } from './storage/schemas/MultimediaVaultResult.schema';
export type { IMultimediaVaultResult } from './storage/schemas/MultimediaVaultResult.schema';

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
export { GenerateEnterpriseStoragePath } from './storage/logic/GenerateSovereignStoragePath';
export { SanitizeOrganizationPathSegment } from './storage/logic/SanitizeOrganizationPathSegment';
export { SanitizeStorageFileName } from './storage/logic/SanitizeStorageFileName';
export {
  type THeterogeneousBinarySourceData,
  TransformToStandardBinaryBuffer,
} from './storage/logic/TransformToSovereignBinary';
