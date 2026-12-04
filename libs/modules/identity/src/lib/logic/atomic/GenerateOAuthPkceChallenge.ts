/**
 * @file libs/modules/identity/src/lib/logic/atomic/GenerateOAuthPkceChallenge.ts
 * @section User Management & Identity - PKCE S256 Challenge Generator (Atom)
 * @description Genera parámetros PKCE (`code_verifier`, `code_challenge` SHA-256 Base64URL),
 * `state` y `nonce` aleatorios sobre Web Crypto API para flujos OAuth 2.0 / OIDC en
 * Edge Runtime y Node.js sin dependencias nativas.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & RFC 7636).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  CopyBytesToExactArrayBuffer,
  EncodeBytesToBase64UrlLiteral,
} from './PortalSessionCryptoPrimitives';

const PKCE_VERIFIER_BYTE_LENGTH_QUANTITY = 48;
const OAUTH_STATE_RANDOM_BYTE_LENGTH_QUANTITY = 32;
const UTF8_TEXT_ENCODER = new TextEncoder();

/** Conjunto inmutable de parámetros PKCE S256 y protección anti-CSRF/Replay. */
export interface IOAuthPkceChallengeSnapshot {
  readonly codeVerifierLiteral: string;
  readonly codeChallengeLiteral: string;
  readonly codeChallengeMethodLiteral: 'S256';
  readonly stateLiteral: string;
  readonly nonceLiteral: string;
}

/**
 * Genera de forma criptográfica un desafío PKCE (`S256`), `state` y `nonce` para OAuth/OIDC.
 *
 * @returns {Promise<IOAuthPkceChallengeSnapshot>} Parámetros criptográficos congelados.
 */
export const GenerateOAuthPkceChallenge = async (): Promise<IOAuthPkceChallengeSnapshot> => {
  const codeVerifierRandomBytes = globalThis.crypto.getRandomValues(
    new Uint8Array(PKCE_VERIFIER_BYTE_LENGTH_QUANTITY),
  );
  const stateRandomBytes = globalThis.crypto.getRandomValues(
    new Uint8Array(OAUTH_STATE_RANDOM_BYTE_LENGTH_QUANTITY),
  );
  const nonceRandomBytes = globalThis.crypto.getRandomValues(
    new Uint8Array(OAUTH_STATE_RANDOM_BYTE_LENGTH_QUANTITY),
  );

  const codeVerifierLiteral = EncodeBytesToBase64UrlLiteral(codeVerifierRandomBytes);
  const challengeDigestBuffer = await globalThis.crypto.subtle.digest(
    'SHA-256',
    CopyBytesToExactArrayBuffer(UTF8_TEXT_ENCODER.encode(codeVerifierLiteral)),
  );
  const codeChallengeLiteral = EncodeBytesToBase64UrlLiteral(new Uint8Array(challengeDigestBuffer));

  return Object.freeze({
    codeVerifierLiteral,
    codeChallengeLiteral,
    codeChallengeMethodLiteral: 'S256' as const,
    stateLiteral: EncodeBytesToBase64UrlLiteral(stateRandomBytes),
    nonceLiteral: EncodeBytesToBase64UrlLiteral(nonceRandomBytes),
  });
};
