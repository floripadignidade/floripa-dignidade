/**
 * @file libs/modules/identity/src/lib/logic/atomic/SignPortalSessionToken.ts
 * @section User Management & Identity - Portal Session Token Signer (Atom)
 * @description Firma tokens de sesión del portal ciudadano mediante HMAC-SHA256 (Web Crypto)
 * aplicando la duración persistente definida por el perfil (`31536000` segundos / 1 año
 * para perfiles ciudadanos, acotada para roles organizacionales y administrativos).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  type IPortalSessionClaims,
  type IPortalSessionSnapshot,
  PortalSessionClaimsSchema,
  PortalSessionSnapshotSchema,
  type TIdentityAccessRole,
} from '@floripa-dignidade/contracts';
import { ValidateEnvironmentContract } from '@floripa-dignidade/environment-validator';
import {
  GlobalBaseException,
  InternalSystemException,
  ValidationException,
} from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ReportForensicException,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import {
  CopyBytesToExactArrayBuffer,
  EncodeBytesToBase64UrlLiteral,
  EncodeUtf8ToBase64UrlLiteral,
  ImportPortalSessionHmacKey,
} from './PortalSessionCryptoPrimitives';
import {
  ResolvePortalCookieNameLiteral,
  ResolveProfileSessionPolicy,
} from './ResolveProfileSessionPolicy';

const TOKEN_VERSION_PREFIX_LITERAL = 'fd1';
const SIGNER_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('PORTAL_SESSION_TOKEN_SIGNER');
const SIGN_TRACE_OPERATION_CODE = OperationCodeSchema.parse('SIGN_PORTAL_SESSION_TOKEN');
const TOKEN_ISSUED_OPERATION_CODE = OperationCodeSchema.parse('PORTAL_SESSION_TOKEN_ISSUED');
const UTF8_TEXT_ENCODER = new TextEncoder();

export interface ISignPortalSessionTokenParameters {
  readonly identityIdentifier: string;
  readonly assignedAuthorityRoleLiteral: TIdentityAccessRole;
  readonly anonymizedPublicNameLiteral: string;
  readonly trustWeightScoreNumeric?: number;
  readonly isSecureHttpsProtocolBoolean: boolean;
  readonly signingSecretOverride?: string;
  readonly correlationIdentifier?: string;
}

export interface ISignedPortalSessionResult {
  readonly signedTokenLiteral: string;
  readonly cookieNameLiteral: string;
  readonly cookieMaxAgeInSecondsQuantity: number;
  readonly isHttpOnlyBoolean: true;
  readonly isSecureBoolean: boolean;
  readonly sameSiteLiteral: 'lax';
  readonly cookiePathLiteral: '/';
  readonly sessionSnapshot: IPortalSessionSnapshot;
}

const buildValidatedClaimsAction = (
  parametersSnapshot: ISignPortalSessionTokenParameters,
  maxAgeInSecondsQuantity: number,
  resolvedRoleLiteral: TIdentityAccessRole,
  correlationIdentifier: CorrelationIdentifier,
): IPortalSessionClaims => {
  const issuedAtEpochSecondsNumeric = Math.floor(Date.now() / 1000);
  const validationResult = PortalSessionClaimsSchema.safeParse({
    sessionIdentifier: globalThis.crypto.randomUUID(),
    identityIdentifier: parametersSnapshot.identityIdentifier,
    assignedAuthorityRoleLiteral: resolvedRoleLiteral,
    anonymizedPublicNameLiteral: parametersSnapshot.anonymizedPublicNameLiteral,
    trustWeightScoreNumeric: parametersSnapshot.trustWeightScoreNumeric ?? 0.1,
    issuedAtEpochSecondsNumeric,
    expiresAtEpochSecondsNumeric: issuedAtEpochSecondsNumeric + maxAgeInSecondsQuantity,
  });

  if (!validationResult.success) {
    const validationException = new ValidationException('INVALID_PORTAL_SESSION_CLAIMS', {
      validationIssuesCollection: validationResult.error.flatten(),
      correlationIdentifier,
    });
    ReportForensicException(validationException, correlationIdentifier);
    throw validationException;
  }

  return validationResult.data;
};

const executeSigningAction = async (
  parametersSnapshot: ISignPortalSessionTokenParameters,
  correlationIdentifier: CorrelationIdentifier,
): Promise<ISignedPortalSessionResult> => {
  const sessionPolicy = ResolveProfileSessionPolicy(
    parametersSnapshot.assignedAuthorityRoleLiteral,
  );
  const validatedClaims = buildValidatedClaimsAction(
    parametersSnapshot,
    sessionPolicy.maxAgeInSecondsQuantity,
    sessionPolicy.roleLiteral,
    correlationIdentifier,
  );

  const signingSecretLiteral =
    parametersSnapshot.signingSecretOverride ??
    (await ValidateEnvironmentContract()).PAYLOAD_SECRET;

  const signingInputLiteral = `${TOKEN_VERSION_PREFIX_LITERAL}.${EncodeUtf8ToBase64UrlLiteral(JSON.stringify(validatedClaims))}`;
  const hmacKey = await ImportPortalSessionHmacKey(signingSecretLiteral, ['sign']);
  const signatureArrayBuffer = await globalThis.crypto.subtle.sign(
    'HMAC',
    hmacKey,
    CopyBytesToExactArrayBuffer(UTF8_TEXT_ENCODER.encode(signingInputLiteral)),
  );

  const signedTokenLiteral = `${signingInputLiteral}.${EncodeBytesToBase64UrlLiteral(new Uint8Array(signatureArrayBuffer))}`;
  const sessionSnapshot = PortalSessionSnapshotSchema.parse({
    isAuthenticatedBoolean: true,
    sessionIdentifier: validatedClaims.sessionIdentifier,
    identityIdentifier: validatedClaims.identityIdentifier,
    assignedAuthorityRoleLiteral: validatedClaims.assignedAuthorityRoleLiteral,
    anonymizedPublicNameLiteral: validatedClaims.anonymizedPublicNameLiteral,
    trustWeightScoreNumeric: validatedClaims.trustWeightScoreNumeric,
    sessionMaxAgeInSecondsQuantity: sessionPolicy.maxAgeInSecondsQuantity,
    expiresAtTimestampISO: new Date(
      validatedClaims.expiresAtEpochSecondsNumeric * 1000,
    ).toISOString(),
    correlationIdentifier,
  });

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'INFO',
    moduleIdentifierLiteral: SIGNER_MODULE_IDENTIFIER,
    operationCodeLiteral: TOKEN_ISSUED_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral: `Token de sesión emitido para perfil [${sessionPolicy.roleLiteral}] con TTL=${sessionPolicy.maxAgeInSecondsQuantity}s.`,
    semanticIntentTag: 'PORTAL_SESSION_COOKIE_ISSUED',
    contextMetadataSnapshot: Object.freeze({
      assignedAuthorityRoleLiteral: sessionPolicy.roleLiteral,
      policyTierLiteral: sessionPolicy.policyTierLiteral,
      cookieMaxAgeInSecondsQuantity: sessionPolicy.maxAgeInSecondsQuantity,
      isPersistentCookieBoolean: sessionPolicy.isPersistentCookieBoolean,
    }),
  });

  return Object.freeze({
    signedTokenLiteral,
    cookieNameLiteral: ResolvePortalCookieNameLiteral(
      parametersSnapshot.isSecureHttpsProtocolBoolean,
    ),
    cookieMaxAgeInSecondsQuantity: sessionPolicy.maxAgeInSecondsQuantity,
    isHttpOnlyBoolean: true as const,
    isSecureBoolean: parametersSnapshot.isSecureHttpsProtocolBoolean,
    sameSiteLiteral: 'lax' as const,
    cookiePathLiteral: '/' as const,
    sessionSnapshot: Object.freeze(sessionSnapshot),
  });
};

/**
 * Emite un token firmado de sesión con duración persistente gobernada por el perfil del actor.
 *
 * @param parametersSnapshot - Identidad opaca, rol asignado, nombre anonimizado y flags HTTPS.
 * @returns {Promise<ISignedPortalSessionResult>} Token firmado, configuración de cookie y snapshot.
 * @throws {ValidationException} Si los datos de identidad o rol incumplen el contrato Zod.
 * @throws {InternalSystemException} Si falla la obtención del secreto o la firma criptográfica.
 */
export const SignPortalSessionToken = async (
  parametersSnapshot: ISignPortalSessionTokenParameters,
): Promise<ISignedPortalSessionResult> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(
    parametersSnapshot?.correlationIdentifier,
  );

  return await TraceExecutionTime(
    SIGNER_MODULE_IDENTIFIER,
    SIGN_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<ISignedPortalSessionResult> => {
      try {
        return await executeSigningAction(parametersSnapshot, correlationIdentifier);
      } catch (caughtExecutionError: unknown) {
        if (caughtExecutionError instanceof GlobalBaseException) {
          throw caughtExecutionError;
        }

        const normalizedException = new InternalSystemException('PORTAL_SESSION_SIGNING_FAILED', {
          originalErrorLiteral:
            caughtExecutionError instanceof Error
              ? caughtExecutionError.message
              : String(caughtExecutionError),
          correlationIdentifier,
        });
        ReportForensicException(normalizedException, correlationIdentifier);
        throw normalizedException;
      }
    },
  );
};
