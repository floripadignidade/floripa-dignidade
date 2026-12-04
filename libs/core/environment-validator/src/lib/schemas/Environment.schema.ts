/**
 * @file libs/core/environment-validator/src/lib/schemas/Environment.schema.ts
 * @section Environment Configuration - Infrastructure Contract Schema (Master Orchestrator)
 * @description Única Fuente de Verdad (SSOT) para la auditoría y validación estricta de variables
 * de entorno del ecosistema. Implementa aislamiento conforme a la doctrina Cloud-Primary
 * (ADR 0015), canal DDL dedicado para PostgreSQL, transición dual segura hacia
 * `EMERGENCY_SECURITY_TOKEN`, soporte elástico para inferencia cognitiva multi-proveedor
 * (Groq, OpenRouter, Google Gemini y Hugging Face Router) y credenciales opcionales OAuth/OIDC.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 (Confiabilidad) e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import {
  CognitiveModelIdentifierSchema,
  EmergencySecurityTokenSchema,
  GoogleGeminiApiKeySecretSchema,
  GroqApiKeySecretSchema,
  HuggingFaceApiTokenSecretSchema,
  HuggingFaceModelUrlSchema,
  NxCloudAccessSecurityTokenSchema,
  OAuthClientIdentifierSchema,
  OAuthClientSecretSchema,
  OAuthRedirectUniformResourceLocatorSchema,
  OidcIssuerUniformResourceLocatorSchema,
  OpenRouterApiKeySecretSchema,
  PayloadSecretSchema,
  PostgresUniformResourceLocatorSchema,
  ResendApiKeySecretSchema,
  S3AccessKeyIdentifierSchema,
  S3EndpointUniformResourceLocatorSchema,
  S3SecretAccessKeySchema,
  SiteUniformResourceLocatorSchema,
  SovereignEmergencyTokenSchema,
  SupabaseServiceKeySecretSchema,
  SupabaseUniformResourceLocatorSchema,
  type TCognitiveModelIdentifier,
  type TEmergencySecurityToken,
  type TGoogleGeminiApiKeySecret,
  type TGroqApiKeySecret,
  type THuggingFaceApiTokenSecret,
  type THuggingFaceModelUrl,
  type TNxCloudAccessSecurityToken,
  type TOAuthClientIdentifier,
  type TOAuthClientSecret,
  type TOAuthRedirectUniformResourceLocator,
  type TOidcIssuerUniformResourceLocator,
  type TOpenRouterApiKeySecret,
  type TPayloadSecret,
  type TPostgresUniformResourceLocator,
  type TResendApiKeySecret,
  type TS3AccessKeyIdentifier,
  type TS3EndpointUniformResourceLocator,
  type TS3SecretAccessKey,
  type TSiteUniformResourceLocator,
  type TSupabaseServiceKeySecret,
  type TSupabaseUniformResourceLocator,
  type TWhatsAppSecret,
  type TWhatsAppVerifyTokenSecret,
  WhatsAppSecretSchema,
  WhatsAppVerifyTokenSecretSchema,
} from './EnvironmentTokens.schema';

export {
  CognitiveModelIdentifierSchema,
  EmergencySecurityTokenSchema,
  GoogleGeminiApiKeySecretSchema,
  GroqApiKeySecretSchema,
  HuggingFaceApiTokenSecretSchema,
  HuggingFaceModelUrlSchema,
  NxCloudAccessSecurityTokenSchema,
  OAuthClientIdentifierSchema,
  OAuthClientSecretSchema,
  OAuthRedirectUniformResourceLocatorSchema,
  OidcIssuerUniformResourceLocatorSchema,
  OpenRouterApiKeySecretSchema,
  PayloadSecretSchema,
  PostgresUniformResourceLocatorSchema,
  ResendApiKeySecretSchema,
  S3AccessKeyIdentifierSchema,
  S3EndpointUniformResourceLocatorSchema,
  S3SecretAccessKeySchema,
  SiteUniformResourceLocatorSchema,
  SovereignEmergencyTokenSchema,
  SupabaseServiceKeySecretSchema,
  SupabaseUniformResourceLocatorSchema,
  WhatsAppSecretSchema,
  WhatsAppVerifyTokenSecretSchema,
};

export type {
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
};

const BaseEnvironmentSchema = z.object({
  RESEND_API_KEY: ResendApiKeySecretSchema.describe(
    'Clave de API oficial para correos transaccionales.',
  ),
  RESEND_FROM_EMAIL: z
    .string()
    .email({ message: 'RESEND_FROM_EMAIL_DEBE_SER_UN_CORREO_VALIDO' })
    .describe('Dirección de correo remitente verificada en el DNS.'),
  SUPABASE_URL: SupabaseUniformResourceLocatorSchema.describe('Punto de enlace REST de Supabase.'),
  SUPABASE_SERVICE_ROLE_KEY: SupabaseServiceKeySecretSchema.describe(
    'Token institucional Service Role.',
  ),
  DATABASE_URL: PostgresUniformResourceLocatorSchema.describe(
    'Cadena de conexión agrupada (Transaction Pooler) para runtime serverless.',
  ),
  DIRECT_DATABASE_URL: PostgresUniformResourceLocatorSchema.optional().describe(
    'Cadena opcional de conexión directa o Session Pooler (puerto 5432) para migraciones DDL.',
  ),
  SUPABASE_DB_ROOT_CERT_PEM: z
    .string()
    .trim()
    .optional()
    .describe(
      'Certificado raíz PEM opcional de Supabase para verificación TLS estricta en PostgreSQL.',
    ),
  S3_ENDPOINT: S3EndpointUniformResourceLocatorSchema.describe('Endpoint S3 de Supabase Storage.'),
  S3_ACCESS_KEY_ID: S3AccessKeyIdentifierSchema.describe('ID de acceso S3.'),
  S3_SECRET_ACCESS_KEY: S3SecretAccessKeySchema.describe('Clave secreta para firma AWS SigV4.'),
  S3_REGION: z.string().default('sa-east-1').describe('Región geográfica oficial (São Paulo).'),
  S3_BUCKET: z
    .string()
    .min(3, { message: 'EL_NOMBRE_DEL_BUCKET_DEBE_CONTENER_AL_MENOS_3_CARACTERES' })
    .default('media-vault')
    .describe('Contenedor de evidencias y multimedia.'),
  PAYLOAD_SECRET: PayloadSecretSchema.describe(
    'Secreto criptográfico para sesiones en Payload CMS.',
  ),
  EMERGENCY_SECURITY_TOKEN: EmergencySecurityTokenSchema.optional().describe(
    'Token criptográfico canónico para verificación administrativa de contingencias.',
  ),
  /**
   * @deprecated Utilizar `EMERGENCY_SECURITY_TOKEN`. Soportado temporalmente para transición sin regresiones.
   */
  SOVEREIGN_EMERGENCY_TOKEN: EmergencySecurityTokenSchema.optional().describe(
    'Alias legado transicional de EMERGENCY_SECURITY_TOKEN.',
  ),
  GROQ_API_KEY: GroqApiKeySecretSchema.optional().describe(
    'Clave opcional de Groq Cloud para inferencia cognitiva gratuita (gsk_*).',
  ),
  GROQ_MODEL_ID: CognitiveModelIdentifierSchema.optional().describe(
    'Identificador de modelo opcional para Groq Cloud (ejemplo: openai/gpt-oss-120b).',
  ),
  OPENROUTER_API_KEY: OpenRouterApiKeySecretSchema.optional().describe(
    'Clave opcional de OpenRouter para enrutamiento gratuito (sk-or-*).',
  ),
  OPENROUTER_MODEL_ID: CognitiveModelIdentifierSchema.optional().describe(
    'Identificador de modelo opcional para OpenRouter (ejemplo: openrouter/free).',
  ),
  GOOGLE_GEMINI_API_KEY: GoogleGeminiApiKeySecretSchema.optional().describe(
    'Clave opcional de Google AI Studio.',
  ),
  GOOGLE_GEMINI_MODEL_ID: CognitiveModelIdentifierSchema.optional().describe(
    'Identificador de modelo opcional para Google Gemini (ejemplo: gemini-3.8-flash).',
  ),
  HUGGING_FACE_API_TOKEN: HuggingFaceApiTokenSecretSchema.optional().describe(
    'Token opcional de Hugging Face Router.',
  ),
  HUGGING_FACE_MODEL_URL: HuggingFaceModelUrlSchema.optional().describe(
    'URL opcional del modelo en Hugging Face Router.',
  ),
  HUGGING_FACE_MODEL_ID: CognitiveModelIdentifierSchema.optional().describe(
    'Identificador de modelo opcional para Hugging Face Router.',
  ),
  WHATSAPP_VERIFY_TOKEN: WhatsAppVerifyTokenSecretSchema.describe(
    'Token para handshake del webhook.',
  ),
  WHATSAPP_APP_SECRET: WhatsAppSecretSchema.describe('Secreto para verificación de firmas HMAC.'),
  NEXT_PUBLIC_SITE_URL: SiteUniformResourceLocatorSchema.describe(
    'URL canónica del portal para SEO.',
  ),
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development')
    .describe('Modo de ejecución del runtime.'),
  NX_CLOUD_ACCESS_TOKEN: NxCloudAccessSecurityTokenSchema.optional().describe(
    'Token de aceleración Nx Cloud.',
  ),
  GOOGLE_OAUTH_CLIENT_ID: OAuthClientIdentifierSchema.optional().describe(
    'Identificador OAuth opcional para autenticación ciudadana con Google.',
  ),
  GOOGLE_OAUTH_CLIENT_SECRET: OAuthClientSecretSchema.optional().describe(
    'Secreto OAuth opcional para autenticación ciudadana con Google.',
  ),
  APPLE_OAUTH_CLIENT_ID: OAuthClientIdentifierSchema.optional().describe(
    'Identificador Service ID opcional para Sign in with Apple.',
  ),
  APPLE_OAUTH_CLIENT_SECRET: OAuthClientSecretSchema.optional().describe(
    'Secreto OAuth JWT opcional para Sign in with Apple.',
  ),
  FACEBOOK_OAUTH_APP_ID: OAuthClientIdentifierSchema.optional().describe(
    'Identificador de aplicación Meta opcional para Facebook Login.',
  ),
  FACEBOOK_OAUTH_APP_SECRET: OAuthClientSecretSchema.optional().describe(
    'Secreto de aplicación Meta opcional para Facebook Login.',
  ),
  GOV_BR_CLIENT_ID: OAuthClientIdentifierSchema.optional().describe(
    'Identificador de cliente opcional asignado por Login Único gov.br.',
  ),
  GOV_BR_CLIENT_SECRET: OAuthClientSecretSchema.optional().describe(
    'Secreto de cliente opcional asignado por Login Único gov.br.',
  ),
  GOV_BR_OIDC_ISSUER_URL: OidcIssuerUniformResourceLocatorSchema.optional().describe(
    'URL base HTTPS del emisor OIDC de gov.br (homologación o producción).',
  ),
  GOV_BR_REDIRECT_URI: OAuthRedirectUniformResourceLocatorSchema.optional().describe(
    'URL explícita de callback registrada ante Login Único gov.br.',
  ),
});

type TBaseEnvironmentOutput = z.output<typeof BaseEnvironmentSchema>;

const isNonEmptyConfiguredStringBoolean = (candidateValue: string | undefined): boolean =>
  typeof candidateValue === 'string' && candidateValue.trim() !== '';

const validateEmergencyTokenPresenceAction = (
  environmentDataSnapshot: TBaseEnvironmentOutput,
  refinementContext: z.RefinementCtx,
): void => {
  const isEmergencyTokenConfiguredBoolean = isNonEmptyConfiguredStringBoolean(
    environmentDataSnapshot.EMERGENCY_SECURITY_TOKEN,
  );
  const isLegacyEmergencyTokenConfiguredBoolean = isNonEmptyConfiguredStringBoolean(
    environmentDataSnapshot.SOVEREIGN_EMERGENCY_TOKEN,
  );

  if (!isEmergencyTokenConfiguredBoolean && !isLegacyEmergencyTokenConfiguredBoolean) {
    refinementContext.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'DEBE_CONFIGURAR_EMERGENCY_SECURITY_TOKEN_O_SOVEREIGN_EMERGENCY_TOKEN',
      path: ['EMERGENCY_SECURITY_TOKEN'],
    });
  }
};

const validateCognitiveProvidersPresenceAction = (
  environmentDataSnapshot: TBaseEnvironmentOutput,
  refinementContext: z.RefinementCtx,
): void => {
  const isHuggingFaceConfiguredBoolean =
    isNonEmptyConfiguredStringBoolean(environmentDataSnapshot.HUGGING_FACE_API_TOKEN) &&
    isNonEmptyConfiguredStringBoolean(environmentDataSnapshot.HUGGING_FACE_MODEL_URL);

  const hasDirectCognitiveKeyConfiguredBoolean = [
    environmentDataSnapshot.GROQ_API_KEY,
    environmentDataSnapshot.OPENROUTER_API_KEY,
    environmentDataSnapshot.GOOGLE_GEMINI_API_KEY,
  ].some(isNonEmptyConfiguredStringBoolean);

  if (!hasDirectCognitiveKeyConfiguredBoolean && !isHuggingFaceConfiguredBoolean) {
    refinementContext.addIssue({
      code: z.ZodIssueCode.custom,
      message:
        'DEBE_CONFIGURAR_AL_MENOS_UN_PROVEEDOR_COGNITIVO_VALIDO_GROQ_OPENROUTER_GEMINI_O_HUGGING_FACE',
      path: ['GROQ_API_KEY'],
    });
  }
};

const validateEnvironmentCrossConstraintsAction = (
  environmentDataSnapshot: TBaseEnvironmentOutput,
  refinementContext: z.RefinementCtx,
): void => {
  validateEmergencyTokenPresenceAction(environmentDataSnapshot, refinementContext);
  validateCognitiveProvidersPresenceAction(environmentDataSnapshot, refinementContext);
};

export type IEnvironmentVariables = Readonly<
  Omit<TBaseEnvironmentOutput, 'EMERGENCY_SECURITY_TOKEN' | 'SOVEREIGN_EMERGENCY_TOKEN'> & {
    readonly EMERGENCY_SECURITY_TOKEN: TEmergencySecurityToken;
    readonly SOVEREIGN_EMERGENCY_TOKEN: TEmergencySecurityToken;
  }
>;

const resolveEmergencySecurityTokenTransitionAction = (
  environmentDataSnapshot: TBaseEnvironmentOutput,
): IEnvironmentVariables => {
  const resolvedEmergencySecurityToken = (environmentDataSnapshot.EMERGENCY_SECURITY_TOKEN ??
    environmentDataSnapshot.SOVEREIGN_EMERGENCY_TOKEN) as TEmergencySecurityToken;

  if (!resolvedEmergencySecurityToken) {
    throw new Error('EMERGENCY_SECURITY_TOKEN_MISSING_AFTER_VALIDATION');
  }

  return Object.freeze({
    ...environmentDataSnapshot,
    EMERGENCY_SECURITY_TOKEN: resolvedEmergencySecurityToken,
    SOVEREIGN_EMERGENCY_TOKEN: resolvedEmergencySecurityToken,
  });
};

/**
 * @name EnvironmentSchema
 * @description Esquema inmutable de validación perimetral para el entorno de ejecución.
 */
export const EnvironmentSchema: z.ZodType<
  IEnvironmentVariables,
  z.ZodTypeDef,
  z.input<typeof BaseEnvironmentSchema>
> = BaseEnvironmentSchema.superRefine(validateEnvironmentCrossConstraintsAction).transform(
  resolveEmergencySecurityTokenTransitionAction,
);
