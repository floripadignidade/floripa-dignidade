/**
 * @file libs/modules/identity/src/lib/logic/atomic/VerifyCitizenPassword.ts
 * @section User Management & Identity - Citizen Password Verifier (Atom)
 * @description Verifica contraseñas ciudadanas contra hashes PBKDF2-HMAC-SHA256 almacenados
 * usando Web Crypto API y comparación criptográfica en tiempo constante
 * (`crypto.subtle.verify` sobre HMAC-SHA256), aplicando política Fail-Closed.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Security by Design).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y OWASP ASVS.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

import {
  DerivePbkdf2Sha256BytesAction,
  PBKDF2_ITERATIONS_QUANTITY,
  PBKDF2_SALT_BYTE_LENGTH_QUANTITY,
} from './HashCitizenPassword';
import {
  CopyBytesToExactArrayBuffer,
  DecodeBase64UrlToBytes,
} from './PortalSessionCryptoPrimitives';

const MINIMUM_ALLOWED_ITERATIONS_QUANTITY = 100_000;
const MAXIMUM_ALLOWED_ITERATIONS_QUANTITY = 2_000_000;
const EXPECTED_DERIVED_HASH_BYTE_LENGTH_QUANTITY = 32;
const MAXIMUM_PASSWORD_INPUT_LENGTH_QUANTITY = 256;

const VERIFIER_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('CITIZEN_PASSWORD_VERIFIER');
const VERIFICATION_FAULT_OPERATION_CODE = OperationCodeSchema.parse(
  'CITIZEN_PASSWORD_VERIFICATION_FAULT',
);

/** Parámetros de entrada para verificación de credencial PBKDF2-SHA256. */
export interface IVerifyCitizenPasswordParameters {
  readonly candidatePasswordLiteral: string;
  readonly storedPasswordHashLiteral: string;
  readonly storedPasswordSaltLiteral: string;
  readonly correlationIdentifier?: string;
}

interface IParsedStoredPasswordHash {
  readonly iterationsQuantity: number;
  readonly expectedHashBytes: Uint8Array;
}

interface IVersionedHashSegments {
  readonly iterationsQuantity: number;
  readonly encodedDigestLiteral: string;
}

interface IValidatedCredentialsInput {
  readonly candidatePasswordLiteral: string;
  readonly saltBytes: Uint8Array;
  readonly parsedStoredHash: IParsedStoredPasswordHash;
}

const isIterationsQuantityInAllowedRangeBoolean = (iterationsNumeric: number): boolean =>
  Number.isInteger(iterationsNumeric) &&
  iterationsNumeric >= MINIMUM_ALLOWED_ITERATIONS_QUANTITY &&
  iterationsNumeric <= MAXIMUM_ALLOWED_ITERATIONS_QUANTITY;

const parseVersionedHashSegmentsAction = (
  trimmedHashLiteral: string,
): IVersionedHashSegments | null => {
  const segmentsCollection = trimmedHashLiteral.split('$');
  if (segmentsCollection.length !== 3 || segmentsCollection[0] !== 'v1') {
    return {
      iterationsQuantity: PBKDF2_ITERATIONS_QUANTITY,
      encodedDigestLiteral: trimmedHashLiteral,
    };
  }

  const parsedIterationsNumeric = Number.parseInt(segmentsCollection[1] ?? '', 10);
  if (!isIterationsQuantityInAllowedRangeBoolean(parsedIterationsNumeric)) {
    return null;
  }

  return {
    iterationsQuantity: parsedIterationsNumeric,
    encodedDigestLiteral: segmentsCollection[2] ?? '',
  };
};

const parseStoredPasswordHashAction = (
  storedPasswordHashLiteral: string,
): IParsedStoredPasswordHash | null => {
  const trimmedHashLiteral = storedPasswordHashLiteral.trim();
  if (trimmedHashLiteral.length === 0) {
    return null;
  }

  const parsedSegments = parseVersionedHashSegmentsAction(trimmedHashLiteral);
  if (parsedSegments === null) {
    return null;
  }

  const expectedHashBytes = DecodeBase64UrlToBytes(parsedSegments.encodedDigestLiteral);
  if (
    expectedHashBytes === null ||
    expectedHashBytes.byteLength !== EXPECTED_DERIVED_HASH_BYTE_LENGTH_QUANTITY
  ) {
    return null;
  }

  return Object.freeze({
    iterationsQuantity: parsedSegments.iterationsQuantity,
    expectedHashBytes,
  });
};

const validateInputCredentialsAction = (
  candidatePasswordLiteral: string,
  storedPasswordSaltLiteral: string,
  storedPasswordHashLiteral: string,
): IValidatedCredentialsInput | null => {
  if (
    !candidatePasswordLiteral ||
    candidatePasswordLiteral.length > MAXIMUM_PASSWORD_INPUT_LENGTH_QUANTITY
  ) {
    return null;
  }

  const saltBytes = DecodeBase64UrlToBytes(storedPasswordSaltLiteral.trim());
  if (saltBytes === null || saltBytes.byteLength < PBKDF2_SALT_BYTE_LENGTH_QUANTITY) {
    return null;
  }

  const parsedStoredHash = parseStoredPasswordHashAction(storedPasswordHashLiteral);
  if (parsedStoredHash === null) {
    return null;
  }

  return Object.freeze({
    candidatePasswordLiteral,
    saltBytes,
    parsedStoredHash,
  });
};

const verifyDigestsConstantTimeAction = async (
  expectedHashBytes: Uint8Array,
  candidateHashBytes: Uint8Array,
): Promise<boolean> => {
  if (expectedHashBytes.byteLength !== candidateHashBytes.byteLength) {
    return false;
  }

  const ephemeralHmacKey = await globalThis.crypto.subtle.generateKey(
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );

  const referenceMacBuffer = await globalThis.crypto.subtle.sign(
    'HMAC',
    ephemeralHmacKey,
    CopyBytesToExactArrayBuffer(expectedHashBytes),
  );

  return await globalThis.crypto.subtle.verify(
    'HMAC',
    ephemeralHmacKey,
    referenceMacBuffer,
    CopyBytesToExactArrayBuffer(candidateHashBytes),
  );
};

/**
 * Verifica una contraseña candidata contra su hash y sal almacenados en tiempo constante.
 * Retorna `false` ante cualquier entrada inválida o falla de derivación (Fail-Closed).
 *
 * @param parametersSnapshot - Contraseña candidata, hash guardado y sal Base64URL.
 * @returns {Promise<boolean>} Verdadero únicamente cuando la credencial coincide exactamente.
 */
export const VerifyCitizenPassword = async (
  parametersSnapshot: IVerifyCitizenPasswordParameters,
): Promise<boolean> => {
  const validatedInput = validateInputCredentialsAction(
    parametersSnapshot.candidatePasswordLiteral,
    parametersSnapshot.storedPasswordSaltLiteral,
    parametersSnapshot.storedPasswordHashLiteral,
  );
  if (validatedInput === null) {
    return false;
  }

  const correlationIdentifier = ResolveCorrelationIdentifier(
    parametersSnapshot.correlationIdentifier,
  );

  try {
    const candidateHashBytes = await DerivePbkdf2Sha256BytesAction(
      validatedInput.candidatePasswordLiteral,
      validatedInput.saltBytes,
      validatedInput.parsedStoredHash.iterationsQuantity,
    );
    return await verifyDigestsConstantTimeAction(
      validatedInput.parsedStoredHash.expectedHashBytes,
      candidateHashBytes,
    );
  } catch {
    void EmitTelemetrySignal({
      occurrenceTimestampISO: new Date().toISOString(),
      severityLevelLiteral: 'WARNING',
      moduleIdentifierLiteral: VERIFIER_MODULE_IDENTIFIER,
      operationCodeLiteral: VERIFICATION_FAULT_OPERATION_CODE,
      correlationIdentifier,
      messageContentLiteral: 'Fallo durante la verificación PBKDF2 de credencial ciudadana.',
      semanticIntentTag: 'CITIZEN_PASSWORD_VERIFICATION_FAILED',
      contextMetadataSnapshot: Object.freeze({ hasValidFormatBoolean: true }),
    });
    return false;
  }
};
