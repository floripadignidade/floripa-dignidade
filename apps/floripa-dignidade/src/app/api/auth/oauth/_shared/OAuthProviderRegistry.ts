/**
 * @file apps/floripa-dignidade/src/app/api/auth/oauth/_shared/OAuthProviderRegistry.ts
 * @section API Auth OAuth Gateway - Provider Configuration Registry (Atom)
 * @description Resuelve de forma determinista la configuración OAuth 2.0 / OIDC para
 * `GOOGLE_IDENTITY`, `APPLE_ID`, `FACEBOOK_IDENTITY` y `GOV_BR_OIDC` leyendo
 * únicamente credenciales opcionales validadas vía `ValidateEnvironmentContract()`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { SocialIdentityProvider } from '@floripa-dignidade/contracts';
import type { IEnvironmentVariables } from '@floripa-dignidade/environment-validator';

export type TOAuthFederatedProviderIdentifier =
  | 'GOOGLE_IDENTITY'
  | 'APPLE_ID'
  | 'FACEBOOK_IDENTITY'
  | 'GOV_BR_OIDC';

export interface IResolvedOAuthProviderConfiguration {
  readonly isConfiguredBoolean: boolean;
  readonly providerIdentifier: TOAuthFederatedProviderIdentifier;
  readonly canonicalSlugLiteral: string;
  readonly clientIdentifier: string;
  readonly clientSecretLiteral: string;
  readonly authorizationEndpointUrlLiteral: string;
  readonly tokenEndpointUrlLiteral: string;
  readonly userinfoEndpointUrlLiteral: string | null;
  readonly redirectUriLiteral: string;
  readonly scopeLiteral: string;
  readonly supportsOidcNonceBoolean: boolean;
  readonly responseModeLiteral: 'query' | 'form_post';
}

const PROVIDER_SLUG_MAPPING: Readonly<Record<string, TOAuthFederatedProviderIdentifier>> =
  Object.freeze({
    google: 'GOOGLE_IDENTITY',
    google_identity: 'GOOGLE_IDENTITY',
    apple: 'APPLE_ID',
    apple_id: 'APPLE_ID',
    facebook: 'FACEBOOK_IDENTITY',
    facebook_identity: 'FACEBOOK_IDENTITY',
    gov_br: 'GOV_BR_OIDC',
    'gov-br': 'GOV_BR_OIDC',
    govbr: 'GOV_BR_OIDC',
    gov_br_oidc: 'GOV_BR_OIDC',
  });

/** Normaliza el segmento dinámico `[provider]` hacia un identificador federado permitido. */
export const ResolveOAuthProviderIdentifier = (
  rawProviderSlugLiteral: string | null | undefined,
): TOAuthFederatedProviderIdentifier | null => {
  if (!rawProviderSlugLiteral) {
    return null;
  }

  const normalizedSlugLiteral = rawProviderSlugLiteral.trim().toLowerCase();
  return PROVIDER_SLUG_MAPPING[normalizedSlugLiteral] ?? null;
};

/** Verifica que un proveedor de estado corresponda a un flujo OAuth federado válido. */
export const IsFederatedOAuthProviderBoolean = (
  candidateProvider: SocialIdentityProvider,
): candidateProvider is TOAuthFederatedProviderIdentifier =>
  candidateProvider === 'GOOGLE_IDENTITY' ||
  candidateProvider === 'APPLE_ID' ||
  candidateProvider === 'FACEBOOK_IDENTITY' ||
  candidateProvider === 'GOV_BR_OIDC';

const buildGoogleProviderConfigAction = (
  environmentVariables: IEnvironmentVariables,
  requestOriginLiteral: string,
): IResolvedOAuthProviderConfiguration =>
  Object.freeze({
    isConfiguredBoolean: Boolean(
      environmentVariables.GOOGLE_OAUTH_CLIENT_ID &&
        environmentVariables.GOOGLE_OAUTH_CLIENT_SECRET,
    ),
    providerIdentifier: 'GOOGLE_IDENTITY',
    canonicalSlugLiteral: 'google',
    clientIdentifier: environmentVariables.GOOGLE_OAUTH_CLIENT_ID ?? '',
    clientSecretLiteral: environmentVariables.GOOGLE_OAUTH_CLIENT_SECRET ?? '',
    authorizationEndpointUrlLiteral: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenEndpointUrlLiteral: 'https://oauth2.googleapis.com/token',
    userinfoEndpointUrlLiteral: 'https://openidconnect.googleapis.com/v1/userinfo',
    redirectUriLiteral: `${requestOriginLiteral}/api/auth/oauth/google/callback`,
    scopeLiteral: 'openid email profile',
    supportsOidcNonceBoolean: true,
    responseModeLiteral: 'query',
  });

const buildAppleProviderConfigAction = (
  environmentVariables: IEnvironmentVariables,
  requestOriginLiteral: string,
): IResolvedOAuthProviderConfiguration =>
  Object.freeze({
    isConfiguredBoolean: Boolean(
      environmentVariables.APPLE_OAUTH_CLIENT_ID && environmentVariables.APPLE_OAUTH_CLIENT_SECRET,
    ),
    providerIdentifier: 'APPLE_ID',
    canonicalSlugLiteral: 'apple',
    clientIdentifier: environmentVariables.APPLE_OAUTH_CLIENT_ID ?? '',
    clientSecretLiteral: environmentVariables.APPLE_OAUTH_CLIENT_SECRET ?? '',
    authorizationEndpointUrlLiteral: 'https://appleid.apple.com/auth/authorize',
    tokenEndpointUrlLiteral: 'https://appleid.apple.com/auth/token',
    userinfoEndpointUrlLiteral: null,
    redirectUriLiteral: `${requestOriginLiteral}/api/auth/oauth/apple/callback`,
    scopeLiteral: 'name email',
    supportsOidcNonceBoolean: true,
    responseModeLiteral: 'form_post',
  });

const buildFacebookProviderConfigAction = (
  environmentVariables: IEnvironmentVariables,
  requestOriginLiteral: string,
): IResolvedOAuthProviderConfiguration =>
  Object.freeze({
    isConfiguredBoolean: Boolean(
      environmentVariables.FACEBOOK_OAUTH_APP_ID && environmentVariables.FACEBOOK_OAUTH_APP_SECRET,
    ),
    providerIdentifier: 'FACEBOOK_IDENTITY',
    canonicalSlugLiteral: 'facebook',
    clientIdentifier: environmentVariables.FACEBOOK_OAUTH_APP_ID ?? '',
    clientSecretLiteral: environmentVariables.FACEBOOK_OAUTH_APP_SECRET ?? '',
    authorizationEndpointUrlLiteral: 'https://www.facebook.com/v20.0/dialog/oauth',
    tokenEndpointUrlLiteral: 'https://graph.facebook.com/v20.0/oauth/access_token',
    userinfoEndpointUrlLiteral: 'https://graph.facebook.com/v20.0/me?fields=id,name,email',
    redirectUriLiteral: `${requestOriginLiteral}/api/auth/oauth/facebook/callback`,
    scopeLiteral: 'email public_profile',
    supportsOidcNonceBoolean: false,
    responseModeLiteral: 'query',
  });

const buildGovBrProviderConfigAction = (
  environmentVariables: IEnvironmentVariables,
  requestOriginLiteral: string,
): IResolvedOAuthProviderConfiguration => {
  const govBrIssuerBaseUrlLiteral = (
    environmentVariables.GOV_BR_OIDC_ISSUER_URL ?? 'https://sso.acesso.gov.br'
  ).replace(/\/+$/, '');

  return Object.freeze({
    isConfiguredBoolean: Boolean(
      environmentVariables.GOV_BR_CLIENT_ID && environmentVariables.GOV_BR_CLIENT_SECRET,
    ),
    providerIdentifier: 'GOV_BR_OIDC',
    canonicalSlugLiteral: 'gov_br',
    clientIdentifier: environmentVariables.GOV_BR_CLIENT_ID ?? '',
    clientSecretLiteral: environmentVariables.GOV_BR_CLIENT_SECRET ?? '',
    authorizationEndpointUrlLiteral: `${govBrIssuerBaseUrlLiteral}/authorize`,
    tokenEndpointUrlLiteral: `${govBrIssuerBaseUrlLiteral}/token`,
    userinfoEndpointUrlLiteral: `${govBrIssuerBaseUrlLiteral}/userinfo`,
    redirectUriLiteral:
      environmentVariables.GOV_BR_REDIRECT_URI ??
      `${requestOriginLiteral}/api/auth/oauth/gov_br/callback`,
    scopeLiteral: 'openid email profile govbr_confiabilidades',
    supportsOidcNonceBoolean: true,
    responseModeLiteral: 'query',
  });
};

/**
 * Resuelve la configuración OAuth/OIDC completa del proveedor para el origen HTTP activo.
 *
 * @param providerIdentifier - Identificador del proveedor federado.
 * @param environmentVariables - Contrato de entorno resuelto.
 * @param requestOriginLiteral - Origen HTTP de la solicitud entrante.
 * @returns {IResolvedOAuthProviderConfiguration} Configuración inmutable del proveedor.
 */
export const ResolveOAuthProviderConfiguration = (
  providerIdentifier: TOAuthFederatedProviderIdentifier,
  environmentVariables: IEnvironmentVariables,
  requestOriginLiteral: string,
): IResolvedOAuthProviderConfiguration => {
  switch (providerIdentifier) {
    case 'GOOGLE_IDENTITY':
      return buildGoogleProviderConfigAction(environmentVariables, requestOriginLiteral);
    case 'APPLE_ID':
      return buildAppleProviderConfigAction(environmentVariables, requestOriginLiteral);
    case 'FACEBOOK_IDENTITY':
      return buildFacebookProviderConfigAction(environmentVariables, requestOriginLiteral);
    case 'GOV_BR_OIDC':
    default:
      return buildGovBrProviderConfigAction(environmentVariables, requestOriginLiteral);
  }
};
