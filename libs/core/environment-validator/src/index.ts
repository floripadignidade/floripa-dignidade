/**
 * @file libs/core/environment-validator/src/index.ts
 * @section Core Infrastructure - Environment Validator Master Barrel (Entry Point)
 * @description Único punto de exportación autorizado para el módulo de auditoría de infraestructura
 * y validación estricta de variables de entorno. Centraliza contratos criptográficos con tipado
 * nominal (Branded Types), sensores de entorno, diccionarios lingüísticos y orquestadores de prevuelo.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Mantenibilidad y Seguridad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

/**
 * @version 1.3.1
 * Estatus: Nivelación Source-First completada y contratos opcionales OAuth / OIDC.
 */
export const CORE_ENVIRONMENT_VALIDATOR_VERSION = '1.3.1';

/**
 * @section 1. Contratos Estructurales y Tipado Nominal (Schemas & Branded Types)
 * Exportación formal de validadores Zod y tipos nominales sellados para la infraestructura cloud.
 */
export {
  // Esquema Maestro Unificado
  EnvironmentSchema,

  // Comunicación y Correo Transaccional (Resend)
  ResendApiKeySecretSchema,

  // Persistencia Relacional y Data Lake (Supabase / Postgres)
  SupabaseUniformResourceLocatorSchema,
  SupabaseServiceKeySecretSchema,
  PostgresUniformResourceLocatorSchema,

  // Mensajería Ciudadana (Meta / WhatsApp)
  WhatsAppSecretSchema,
  WhatsAppVerifyTokenSecretSchema,

  // Gestión de Contenidos y Seguridad de Sesión (Payload CMS)
  PayloadSecretSchema,
  EmergencySecurityTokenSchema,
  /** @deprecated Utilizar canónicamente `EmergencySecurityTokenSchema`. */
  SovereignEmergencyTokenSchema,

  // Almacenamiento Multimedia (Pasarela S3 Compatible)
  S3EndpointUniformResourceLocatorSchema,
  S3AccessKeyIdentifierSchema,
  S3SecretAccessKeySchema,

  // Inferencia Cognitiva Multi-Proveedor (AI Engine)
  CognitiveModelIdentifierSchema,
  GoogleGeminiApiKeySecretSchema,
  GroqApiKeySecretSchema,
  HuggingFaceApiTokenSecretSchema,
  HuggingFaceModelUrlSchema,
  OpenRouterApiKeySecretSchema,

  // Topología y Red
  SiteUniformResourceLocatorSchema,
  NxCloudAccessSecurityTokenSchema,

  // Federación OAuth 2.0 / OIDC
  OAuthClientIdentifierSchema,
  OAuthClientSecretSchema,
  OAuthRedirectUniformResourceLocatorSchema,
  OidcIssuerUniformResourceLocatorSchema,
} from './lib/schemas/Environment.schema';

export type {
  IEnvironmentVariables,
  TCognitiveModelIdentifier,
  TEmergencySecurityToken,
  TGoogleGeminiApiKeySecret,
  TGroqApiKeySecret,
  THuggingFaceApiTokenSecret,
  THuggingFaceModelUrl,
  TNxCloudAccessSecurityToken,
  TOAuthClientIdentifier,
  TOAuthClientSecret,
  TOAuthRedirectUniformResourceLocator,
  TOidcIssuerUniformResourceLocator,
  TOpenRouterApiKeySecret,
  TPayloadSecret,
  TPostgresUniformResourceLocator,
  TResendApiKeySecret,
  TS3AccessKeyIdentifier,
  TS3EndpointUniformResourceLocator,
  TS3SecretAccessKey,
  TSiteUniformResourceLocator,
  TSupabaseServiceKeySecret,
  TSupabaseUniformResourceLocator,
  TWhatsAppSecret,
  TWhatsAppVerifyTokenSecret,
} from './lib/schemas/Environment.schema';

/**
 * @section 2. Contratos Lingüísticos (Internationalization)
 * Definiciones formales para la validación de diccionarios de auditoría de infraestructura.
 */
export { EnvironmentLinguisticDictionarySchema } from './lib/i18n/EnvironmentLinguisticDictionary.schema';

export type { IEnvironmentLinguisticDictionary } from './lib/i18n/EnvironmentLinguisticDictionary.schema';

/**
 * @section 3. Lógica Atómica y Orquestadores de Prevuelo
 * Unidades funcionales para la extracción pasiva de metadatos y validación perimetral.
 */

// Orquestador Principal de Inicialización (Fail-Fast Gatekeeper)
export { ValidateEnvironmentContract } from './lib/logic/ValidateEnvironmentContract';

/**
 * @deprecated Utilizar canónicamente `ValidateEnvironmentContract` bajo norma ISO/IEC 11179.
 */
export { ValidateEnvironmentAduana } from './lib/logic/ValidateEnvironmentAduana';

// Sensor de Entorno para Extracción Isomórfica de Metadatos
export { GatherEnvironmentMetadata } from './lib/logic/GatherEnvironmentMetadata';

// Átomo de Triaje y Bloqueo Forense ante Corrupción de Entorno
export { ReportEnvironmentIntegrityViolation } from './lib/logic/atomic/ReportEnvironmentIntegrityViolation';

// Tipos de Rastro Técnico
export type { IEnvironmentMetadataSnapshot } from './lib/logic/GatherEnvironmentMetadata';
