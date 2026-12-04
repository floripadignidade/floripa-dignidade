/**
 * @file libs/modules/identity/src/lib/logic/atomic/OAuthStateCookieToken.ts
 * @section User Management & Identity - OAuth PKCE State Cookie Signer & Verifier (Atom)
 * @description Firma y verifica en tiempo constante (HMAC-SHA256 Web Crypto) el token
 * temporal `HttpOnly` (`__Host-fd_oauth_state` / `fd_oauth_state`, TTL `600 s`) que
 * custodia `state`, `nonce`, `code_verifier`, proveedor, locale y retorno seguro PKCE.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & RFC 6265bis).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import {
  SocialIdentityProviderSchema,
  SupportedLocaleSchema,
  type TSupportedLocale,
} from '@floripa-dignidade/contracts';
import { ValidateEnvironmentContract } from '@floripa-dignidade/environment-validator';

import {
  CopyBytesToExactArrayBuffer,
  DecodeBase64UrlToBytes,
  DecodeBase64UrlToUtf8Literal,
  EncodeBytesToBase64UrlLiteral,
  EncodeUtf8ToBase64UrlLiteral,
  ImportPortalSessionHmacKey,
} from './PortalSessionCryptoPrimitives';

/** Cookie temporal `__Host-` en HTTPS para desafío PKCE OAuth/OIDC. */
export const OAUTH_STATE_HOST_COOKIE_NAME_LITERAL = '__Host-fd_oauth_state';

/** Cookie temporal local HTTP para desafío PKCE OAuth/OIDC. */
export const OAUTH_STATE_DEV_COOKIE_NAME_LITERAL = 'fd_oauth_state';

/** Ventana de validez de la cookie temporal PKCE (10 minutos = 600 segundos). */
export const OAUTH_STATE_COOKIE_MAX_AGE_SECONDS_QUANTITY = 600;

const OAUTH_TOKEN_VERSION_PREFIX_LITERAL = 'fdo1';
const UTF8_TEXT_ENCODER = new TextEncoder();

/** Contrato inmutable de claims temporales firmados en la cookie de estado OAuth. */
export const OAuthStateClaimsSchema = z
  .object({
    stateLiteral: z.string().trim().min(16).max(256),
    nonceLiteral: z.string().trim().min(16).max(256),
    codeVerifierLiteral: z.string().trim().min(43).max(128),
    providerIdentifier: SocialIdentityProviderSchema,
    localeIdentifier: SupportedLocaleSchema,
    requestedNextPathLiteral: z.string().nullable(),
    issuedAtEpochSecondsNumeric: z.number().int().positive(),
    expiresAtEpochSecondsNumeric: z.number().int().positive(),
  })
  .readonly();

export type IOAuthStateClaims = z.infer<typeof OAuthStateClaimsSchema>;

export interface ISignOAuthStateParameters {
  readonly stateLiteral: string;
  readonly nonceLiteral: string;
  readonly codeVerifierLiteral: string;
  readonly providerIdentifier: z.infer<typeof SocialIdentityProviderSchema>;
  readonly localeIdentifier: TSupportedLocale;
  readonly requestedNextPathLiteral: string | null;
  readonly signingSecretOverride?: string;
}

interface IExtractedOAuthTokenSegments {
  readonly payloadSegmentLiteral: string;
  readonly signatureBytes: Uint8Array;
}

const extractOAuthTokenSegmentsAction = (
  rawTokenLiteral: string | null | undefined,
): IExtractedOAuthTokenSegments | null => {
  const trimmedTokenLiteral = rawTokenLiteral?.trim() ?? '';
  if (trimmedTokenLiteral.length === 0) {
    return null;
  }

  const segmentsCollection = trimmedTokenLiteral.split('.');
  if (
    segmentsCollection.length !== 3 ||
    segmentsCollection[0] !== OAUTH_TOKEN_VERSION_PREFIX_LITERAL
  ) {
    return null;
  }

  const payloadSegmentLiteral = segmentsCollection[1];
  const signatureSegmentLiteral = segmentsCollection[2];
  if (!payloadSegmentLiteral || !signatureSegmentLiteral) {
    return null;
  }

  const signatureBytes = DecodeBase64UrlToBytes(signatureSegmentLiteral);
  if (signatureBytes === null) {
    return null;
  }

  return Object.freeze({ payloadSegmentLiteral, signatureBytes });
};

const parseAndValidateOAuthClaimsPayloadAction = (
  payloadSegmentLiteral: string,
): IOAuthStateClaims | null => {
  const decodedJsonLiteral = DecodeBase64UrlToUtf8Literal(payloadSegmentLiteral);
  if (decodedJsonLiteral === null) {
    return null;
  }

  const parsedClaimsResult = OAuthStateClaimsSchema.safeParse(
    JSON.parse(decodedJsonLiteral) as unknown,
  );
  if (!parsedClaimsResult.success) {
    return null;
  }

  const currentEpochSecondsNumeric = Math.floor(Date.now() / 1000);
  if (parsedClaimsResult.data.expiresAtEpochSecondsNumeric <= currentEpochSecondsNumeric) {
    return null;
  }

  return Object.freeze(parsedClaimsResult.data);
};

/**
 * Resuelve el nombre oficial de cookie temporal OAuth según protocolo HTTPS/HTTP.
 *
 * @param isSecureHttpsProtocolBoolean - Indica si el entorno opera bajo HTTPS.
 * @returns {string} Nombre oficial de la cookie conforme a RFC 6265bis.
 */
export const ResolveOAuthStateCookieNameLiteral = (
  isSecureHttpsProtocolBoolean: boolean,
): string =>
  isSecureHttpsProtocolBoolean
    ? OAUTH_STATE_HOST_COOKIE_NAME_LITERAL
    : OAUTH_STATE_DEV_COOKIE_NAME_LITERAL;

/**
 * Firma un token compacto `fdo1.<payload>.<hmac>` para custodiar estado PKCE en cookie `HttpOnly`.
 *
 * @param parametersSnapshot - Claims PKCE, proveedor, locale y secreto opcional de firma.
 * @returns {Promise<string>} Token compacto firmado en HMAC-SHA256.
 */
export const SignOAuthStateToken = async (
  parametersSnapshot: ISignOAuthStateParameters,
): Promise<string> => {
  const issuedAtEpochSecondsNumeric = Math.floor(Date.now() / 1000);
  const validatedClaims = OAuthStateClaimsSchema.parse({
    stateLiteral: parametersSnapshot.stateLiteral,
    nonceLiteral: parametersSnapshot.nonceLiteral,
    codeVerifierLiteral: parametersSnapshot.codeVerifierLiteral,
    providerIdentifier: parametersSnapshot.providerIdentifier,
    localeIdentifier: parametersSnapshot.localeIdentifier,
    requestedNextPathLiteral: parametersSnapshot.requestedNextPathLiteral,
    issuedAtEpochSecondsNumeric,
    expiresAtEpochSecondsNumeric:
      issuedAtEpochSecondsNumeric + OAUTH_STATE_COOKIE_MAX_AGE_SECONDS_QUANTITY,
  });

  const signingSecretLiteral =
    parametersSnapshot.signingSecretOverride ??
    (await ValidateEnvironmentContract()).PAYLOAD_SECRET;

  const signingInputLiteral = `${OAUTH_TOKEN_VERSION_PREFIX_LITERAL}.${EncodeUtf8ToBase64UrlLiteral(JSON.stringify(validatedClaims))}`;
  const hmacKey = await ImportPortalSessionHmacKey(signingSecretLiteral, ['sign']);
  const signatureBuffer = await globalThis.crypto.subtle.sign(
    'HMAC',
    hmacKey,
    CopyBytesToExactArrayBuffer(UTF8_TEXT_ENCODER.encode(signingInputLiteral)),
  );

  return `${signingInputLiteral}.${EncodeBytesToBase64UrlLiteral(new Uint8Array(signatureBuffer))}`;
};

/**
 * Verifica en tiempo constante la cookie `fdo1.*` y su vigencia temporal (Fail-Closed).
 *
 * @param rawTokenLiteral - Valor crudo leído desde la cookie de estado OAuth.
 * @param signingSecretOverride - Secreto opcional inyectado para pruebas deterministas.
 * @returns {Promise<IOAuthStateClaims | null>} Claims validados congelados o `null` si falla.
 */
export const VerifyOAuthStateToken = async (
  rawTokenLiteral: string | null | undefined,
  signingSecretOverride?: string,
): Promise<IOAuthStateClaims | null> => {
  const extractedSegments = extractOAuthTokenSegmentsAction(rawTokenLiteral);
  if (extractedSegments === null) {
    return null;
  }

  try {
    const signingSecretLiteral =
      signingSecretOverride ?? (await ValidateEnvironmentContract()).PAYLOAD_SECRET;
    const hmacKey = await ImportPortalSessionHmacKey(signingSecretLiteral, ['verify']);
    const signingInputLiteral = `${OAUTH_TOKEN_VERSION_PREFIX_LITERAL}.${extractedSegments.payloadSegmentLiteral}`;
    const isSignatureValidBoolean = await globalThis.crypto.subtle.verify(
      'HMAC',
      hmacKey,
      CopyBytesToExactArrayBuffer(extractedSegments.signatureBytes),
      CopyBytesToExactArrayBuffer(UTF8_TEXT_ENCODER.encode(signingInputLiteral)),
    );

    if (!isSignatureValidBoolean) {
      return null;
    }

    return parseAndValidateOAuthClaimsPayloadAction(extractedSegments.payloadSegmentLiteral);
  } catch {
    return null;
  }
};
