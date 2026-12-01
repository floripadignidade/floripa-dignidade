/**
 * @file libs/modules/identity/src/lib/logic/atomic/PortalSessionTokenVerificationHelpers.ts
 * @section User Management & Identity - Portal Session Token Verification Helpers (Atom)
 * @description Sub-átomos puros de segmentación, verificación HMAC-SHA256 en tiempo
 * constante, decodificación UTF-8/JSON y construcción del snapshot de sesión verificado.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  type IPortalSessionClaims,
  type IPortalSessionSnapshot,
  PortalSessionClaimsSchema,
  PortalSessionSnapshotSchema,
} from '@floripa-dignidade/contracts';
import type { CorrelationIdentifier } from '@floripa-dignidade/telemetry';

import {
  CopyBytesToExactArrayBuffer,
  DecodeBase64UrlToBytes,
  DecodeBase64UrlToUtf8Literal,
  ImportPortalSessionHmacKey,
} from './PortalSessionCryptoPrimitives';

const TOKEN_VERSION_PREFIX_LITERAL = 'fd1';
const HMAC_SHA256_BYTE_LENGTH_QUANTITY = 32;
const UTF8_TEXT_ENCODER = new TextEncoder();

export type TClaimsVerificationResult =
  | { readonly isValidBoolean: true; readonly claimsSnapshot: IPortalSessionClaims }
  | { readonly isValidBoolean: false; readonly reasonLiteral: string };

const extractTokenSegmentsAction = (
  rawTokenLiteral: string,
):
  | {
      readonly isValidBoolean: true;
      readonly encodedPayloadLiteral: string;
      readonly encodedSignatureLiteral: string;
    }
  | { readonly isValidBoolean: false; readonly reasonLiteral: string } => {
  const tokenPartsCollection = rawTokenLiteral.trim().split('.');
  const [prefixLiteral, encodedPayloadLiteral, encodedSignatureLiteral] = tokenPartsCollection;

  if (
    tokenPartsCollection.length !== 3 ||
    prefixLiteral !== TOKEN_VERSION_PREFIX_LITERAL ||
    !encodedPayloadLiteral ||
    !encodedSignatureLiteral
  ) {
    return { isValidBoolean: false, reasonLiteral: 'MALFORMED_TOKEN_SEGMENTS' };
  }

  return { isValidBoolean: true, encodedPayloadLiteral, encodedSignatureLiteral };
};

const verifyHmacSignatureAction = async (
  encodedPayloadLiteral: string,
  encodedSignatureLiteral: string,
  signingSecretLiteral: string,
): Promise<
  | { readonly isValidBoolean: true }
  | { readonly isValidBoolean: false; readonly reasonLiteral: string }
> => {
  const signatureBytes = DecodeBase64UrlToBytes(encodedSignatureLiteral);
  if (signatureBytes === null || signatureBytes.byteLength !== HMAC_SHA256_BYTE_LENGTH_QUANTITY) {
    return { isValidBoolean: false, reasonLiteral: 'MALFORMED_HMAC_SIGNATURE' };
  }

  const hmacKey = await ImportPortalSessionHmacKey(signingSecretLiteral, ['verify']);
  const signingInputBytes = UTF8_TEXT_ENCODER.encode(
    `${TOKEN_VERSION_PREFIX_LITERAL}.${encodedPayloadLiteral}`,
  );

  const isSignatureAuthenticBoolean = await globalThis.crypto.subtle.verify(
    'HMAC',
    hmacKey,
    CopyBytesToExactArrayBuffer(signatureBytes),
    CopyBytesToExactArrayBuffer(signingInputBytes),
  );

  return isSignatureAuthenticBoolean
    ? { isValidBoolean: true }
    : { isValidBoolean: false, reasonLiteral: 'HMAC_SIGNATURE_MISMATCH' };
};

const parseJsonSafelyAction = (
  decodedJsonLiteral: string,
):
  | { readonly isParsedBoolean: true; readonly payload: unknown }
  | { readonly isParsedBoolean: false } => {
  try {
    return { isParsedBoolean: true, payload: JSON.parse(decodedJsonLiteral) as unknown };
  } catch {
    return { isParsedBoolean: false };
  }
};

const decodeAndValidateClaimsAction = (
  encodedPayloadLiteral: string,
  currentEpochSecondsNumeric: number,
): TClaimsVerificationResult => {
  const decodedJsonLiteral = DecodeBase64UrlToUtf8Literal(encodedPayloadLiteral);
  if (decodedJsonLiteral === null) {
    return { isValidBoolean: false, reasonLiteral: 'UNDECODABLE_PAYLOAD_UTF8' };
  }

  const jsonParseOutcome = parseJsonSafelyAction(decodedJsonLiteral);
  if (!jsonParseOutcome.isParsedBoolean) {
    return { isValidBoolean: false, reasonLiteral: 'CORRUPTED_CLAIMS_JSON' };
  }

  const claimsValidationResult = PortalSessionClaimsSchema.safeParse(jsonParseOutcome.payload);
  if (!claimsValidationResult.success) {
    return { isValidBoolean: false, reasonLiteral: 'CLAIMS_CONTRACT_VIOLATION' };
  }

  const claimsSnapshot = claimsValidationResult.data;
  if (claimsSnapshot.expiresAtEpochSecondsNumeric <= currentEpochSecondsNumeric) {
    return { isValidBoolean: false, reasonLiteral: 'SESSION_TOKEN_EXPIRED' };
  }

  return { isValidBoolean: true, claimsSnapshot };
};

/**
 * Ejecuta validación segmentada de formato, firma HMAC-SHA256, claims Zod y vigencia temporal.
 */
export const ParseAndVerifyPortalClaimsAction = async (
  rawTokenLiteral: string,
  signingSecretLiteral: string,
  currentEpochSecondsNumeric: number,
): Promise<TClaimsVerificationResult> => {
  const segmentsOutcome = extractTokenSegmentsAction(rawTokenLiteral);
  if (!segmentsOutcome.isValidBoolean) {
    return segmentsOutcome;
  }

  const signatureOutcome = await verifyHmacSignatureAction(
    segmentsOutcome.encodedPayloadLiteral,
    segmentsOutcome.encodedSignatureLiteral,
    signingSecretLiteral,
  );
  if (!signatureOutcome.isValidBoolean) {
    return signatureOutcome;
  }

  return decodeAndValidateClaimsAction(
    segmentsOutcome.encodedPayloadLiteral,
    currentEpochSecondsNumeric,
  );
};

/**
 * Ensambla el snapshot inmutable de sesión calculando el tiempo restante real hasta expiración.
 */
export const BuildVerifiedPortalSessionSnapshotAction = (
  claimsSnapshot: IPortalSessionClaims,
  currentEpochSecondsNumeric: number,
  correlationIdentifier: CorrelationIdentifier,
): IPortalSessionSnapshot => {
  const remainingSecondsQuantity = Math.max(
    0,
    claimsSnapshot.expiresAtEpochSecondsNumeric - currentEpochSecondsNumeric,
  );

  return Object.freeze(
    PortalSessionSnapshotSchema.parse({
      isAuthenticatedBoolean: true,
      sessionIdentifier: claimsSnapshot.sessionIdentifier,
      identityIdentifier: claimsSnapshot.identityIdentifier,
      assignedAuthorityRoleLiteral: claimsSnapshot.assignedAuthorityRoleLiteral,
      anonymizedPublicNameLiteral: claimsSnapshot.anonymizedPublicNameLiteral,
      trustWeightScoreNumeric: claimsSnapshot.trustWeightScoreNumeric,
      sessionMaxAgeInSecondsQuantity: remainingSecondsQuantity,
      expiresAtTimestampISO: new Date(
        claimsSnapshot.expiresAtEpochSecondsNumeric * 1000,
      ).toISOString(),
      correlationIdentifier,
    }),
  );
};
