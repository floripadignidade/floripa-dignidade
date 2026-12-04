/**
 * @file apps/floripa-dignidade/src/app/api/auth/oauth/_shared/OAuthProviderExchange.ts
 * @section API Auth OAuth Gateway - Token Exchange & Profile Resolver (Atom)
 * @description Intercambia el código de autorización con `code_verifier` (PKCE S256),
 * valida claims OIDC (`nonce`, `sub`, `email`) y traduce el nivel de confiabilidad de
 * `gov.br` (`Bronze -> 0.3`, `Prata -> 0.7`, `Ouro -> 1.0`) hacia `IdentityTrustLevelEnum`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y RFC 7636.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import { InternalSystemException, ValidationException } from '@floripa-dignidade/exceptions';
import { MapGovBrTrustLevel } from '@floripa-dignidade/identity';
import type { CorrelationIdentifier } from '@floripa-dignidade/telemetry';

import type { IResolvedOAuthProviderConfiguration } from './OAuthProviderRegistry';

const OAuthTokenEndpointResponseSchema = z
  .object({
    access_token: z.string().min(1).optional(),
    id_token: z.string().min(1).optional(),
  })
  .readonly();

const OAuthProfileClaimsSchema = z
  .object({
    sub: z.string().min(1).optional(),
    id: z.string().min(1).optional(),
    email: z.string().email().optional(),
    name: z.string().min(1).optional(),
    nonce: z.string().min(1).optional(),
    confiabilidade: z.string().optional(),
    nivel_confiabilidade: z.string().optional(),
    acr: z.string().optional(),
  })
  .passthrough();

export interface IVerifiedOAuthUserProfile {
  readonly providerSubjectIdentifier: string;
  readonly providerEmailLiteral: string | null;
  readonly fullLegalNameLiteral: string | null;
  readonly trustWeightScoreNumeric: number;
  readonly isIdentityLegallyVerifiedBoolean: boolean;
}

const decodeJwtPayloadClaimsAction = (
  idTokenLiteral: string | undefined,
): z.infer<typeof OAuthProfileClaimsSchema> => {
  if (!idTokenLiteral) {
    return {};
  }

  const segmentsCollection = idTokenLiteral.split('.');
  const payloadSegmentLiteral = segmentsCollection[1];
  if (!payloadSegmentLiteral || !/^[A-Za-z0-9_-]+$/.test(payloadSegmentLiteral)) {
    return {};
  }

  try {
    const paddedBase64Literal = payloadSegmentLiteral
      .replace(/-/g, '+')
      .replace(/_/g, '/')
      .padEnd(Math.ceil(payloadSegmentLiteral.length / 4) * 4, '=');
    const binaryStringLiteral = atob(paddedBase64Literal);
    const utf8Bytes = new Uint8Array(binaryStringLiteral.length);
    for (let indexNumeric = 0; indexNumeric < binaryStringLiteral.length; indexNumeric += 1) {
      utf8Bytes[indexNumeric] = binaryStringLiteral.charCodeAt(indexNumeric);
    }

    const parsedJson = JSON.parse(new TextDecoder().decode(utf8Bytes)) as unknown;
    const validationResult = OAuthProfileClaimsSchema.safeParse(parsedJson);
    return validationResult.success ? validationResult.data : {};
  } catch {
    return {};
  }
};

const fetchUserinfoClaimsAction = async (
  userinfoUrlLiteral: string | null,
  accessTokenLiteral: string | undefined,
): Promise<z.infer<typeof OAuthProfileClaimsSchema>> => {
  if (!userinfoUrlLiteral || !accessTokenLiteral) {
    return {};
  }

  const responseSnapshot = await fetch(userinfoUrlLiteral, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessTokenLiteral}`,
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(10_000),
  });

  if (!responseSnapshot.ok) {
    throw new InternalSystemException('OAUTH_USERINFO_FETCH_FAULT', {
      httpStatusNumeric: responseSnapshot.status,
    });
  }

  const parsedResult = OAuthProfileClaimsSchema.safeParse(
    (await responseSnapshot.json()) as unknown,
  );
  return parsedResult.success ? parsedResult.data : {};
};

const resolveProviderTrustMetricsAction = (
  providerConfiguration: IResolvedOAuthProviderConfiguration,
  mergedClaimsSnapshot: z.infer<typeof OAuthProfileClaimsSchema>,
): {
  readonly trustWeightScoreNumeric: number;
  readonly isIdentityLegallyVerifiedBoolean: boolean;
} => {
  if (providerConfiguration.providerIdentifier === 'GOV_BR_OIDC') {
    const rawConfiabilidadeLiteral =
      mergedClaimsSnapshot.confiabilidade ??
      mergedClaimsSnapshot.nivel_confiabilidade ??
      mergedClaimsSnapshot.acr;
    const govBrTrustSnapshot = MapGovBrTrustLevel(rawConfiabilidadeLiteral);
    return {
      trustWeightScoreNumeric: govBrTrustSnapshot.trustWeightScoreNumeric,
      isIdentityLegallyVerifiedBoolean: govBrTrustSnapshot.isIdentityLegallyVerifiedBoolean,
    };
  }

  return {
    trustWeightScoreNumeric: 0.3,
    isIdentityLegallyVerifiedBoolean: false,
  };
};

const executeTokenEndpointExchangeAction = async (
  providerConfiguration: IResolvedOAuthProviderConfiguration,
  authorizationCodeLiteral: string,
  codeVerifierLiteral: string,
  correlationIdentifier: CorrelationIdentifier,
): Promise<z.infer<typeof OAuthTokenEndpointResponseSchema>> => {
  const formBodyParameters = new URLSearchParams({
    grant_type: 'authorization_code',
    code: authorizationCodeLiteral,
    redirect_uri: providerConfiguration.redirectUriLiteral,
    client_id: providerConfiguration.clientIdentifier,
    client_secret: providerConfiguration.clientSecretLiteral,
    code_verifier: codeVerifierLiteral,
  });

  const tokenResponse = await fetch(providerConfiguration.tokenEndpointUrlLiteral, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body: formBodyParameters.toString(),
    signal: AbortSignal.timeout(10_000),
  });

  if (!tokenResponse.ok) {
    throw new InternalSystemException('OAUTH_TOKEN_EXCHANGE_FAILED', {
      httpStatusNumeric: tokenResponse.status,
      providerIdentifier: providerConfiguration.providerIdentifier,
      correlationIdentifier,
    });
  }

  const parsedTokenResult = OAuthTokenEndpointResponseSchema.safeParse(
    (await tokenResponse.json()) as unknown,
  );
  if (!parsedTokenResult.success) {
    throw new ValidationException('OAUTH_TOKEN_RESPONSE_INVALID', { correlationIdentifier });
  }

  return parsedTokenResult.data;
};

const validateOidcNonceIntegrityAction = (
  supportsOidcNonceBoolean: boolean,
  idTokenClaims: z.infer<typeof OAuthProfileClaimsSchema>,
  expectedNonceLiteral: string,
  correlationIdentifier: CorrelationIdentifier,
): void => {
  if (
    supportsOidcNonceBoolean &&
    idTokenClaims.nonce !== undefined &&
    idTokenClaims.nonce !== expectedNonceLiteral
  ) {
    throw new ValidationException('OAUTH_OIDC_NONCE_MISMATCH', { correlationIdentifier });
  }
};

const resolveSubjectIdentifierAction = (
  mergedClaimsSnapshot: z.infer<typeof OAuthProfileClaimsSchema>,
  correlationIdentifier: CorrelationIdentifier,
): string => {
  const providerSubjectIdentifier = mergedClaimsSnapshot.sub ?? mergedClaimsSnapshot.id ?? '';
  if (!providerSubjectIdentifier) {
    throw new ValidationException('OAUTH_SUBJECT_IDENTIFIER_MISSING', { correlationIdentifier });
  }
  return providerSubjectIdentifier;
};

/**
 * Intercambia código OAuth por tokens con PKCE S256 y consolida el perfil verificado.
 *
 * @param providerConfiguration - Configuración del proveedor activo.
 * @param authorizationCodeLiteral - Código de autorización emitido.
 * @param codeVerifierLiteral - Verifier PKCE generado en el inicio.
 * @param expectedNonceLiteral - Nonce OIDC esperado.
 * @param correlationIdentifier - Identificador de correlación SRE.
 * @returns {Promise<IVerifiedOAuthUserProfile>} Perfil verificado consolidado.
 */
export const ExchangeOAuthCodeAndFetchProfileAction = async (
  providerConfiguration: IResolvedOAuthProviderConfiguration,
  authorizationCodeLiteral: string,
  codeVerifierLiteral: string,
  expectedNonceLiteral: string,
  correlationIdentifier: CorrelationIdentifier,
): Promise<IVerifiedOAuthUserProfile> => {
  const tokenDataSnapshot = await executeTokenEndpointExchangeAction(
    providerConfiguration,
    authorizationCodeLiteral,
    codeVerifierLiteral,
    correlationIdentifier,
  );

  const idTokenClaims = decodeJwtPayloadClaimsAction(tokenDataSnapshot.id_token);
  validateOidcNonceIntegrityAction(
    providerConfiguration.supportsOidcNonceBoolean,
    idTokenClaims,
    expectedNonceLiteral,
    correlationIdentifier,
  );

  const userinfoClaims = await fetchUserinfoClaimsAction(
    providerConfiguration.userinfoEndpointUrlLiteral,
    tokenDataSnapshot.access_token,
  );

  const mergedClaimsSnapshot = { ...idTokenClaims, ...userinfoClaims };
  const providerSubjectIdentifier = resolveSubjectIdentifierAction(
    mergedClaimsSnapshot,
    correlationIdentifier,
  );

  const { trustWeightScoreNumeric, isIdentityLegallyVerifiedBoolean } =
    resolveProviderTrustMetricsAction(providerConfiguration, mergedClaimsSnapshot);

  return Object.freeze({
    providerSubjectIdentifier,
    providerEmailLiteral: mergedClaimsSnapshot.email?.toLowerCase() ?? null,
    fullLegalNameLiteral: mergedClaimsSnapshot.name?.trim() ?? null,
    trustWeightScoreNumeric,
    isIdentityLegallyVerifiedBoolean,
  });
};
