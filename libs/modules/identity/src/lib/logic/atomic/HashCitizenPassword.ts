/**
 * @file libs/modules/identity/src/lib/logic/atomic/HashCitizenPassword.ts
 * @section User Management & Identity - Citizen Password Hasher (Atom)
 * @description Genera derivaciones criptográficas PBKDF2-HMAC-SHA256 sobre Web Crypto API
 * con sal criptográfica aleatoria de 16 bytes y 310,000 iteraciones, manteniendo
 * isomorfismo estricto entre Vercel Edge Runtime y Node.js sin módulos nativos `node:*`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Security by Design).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y OWASP ASVS.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import { ValidationException } from '@floripa-dignidade/exceptions';
import {
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ReportForensicException,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

import {
  CopyBytesToExactArrayBuffer,
  EncodeBytesToBase64UrlLiteral,
} from './PortalSessionCryptoPrimitives';

/** Algoritmo canónico de derivación de contraseña registrado en `citizen_auth_credentials`. */
export const PASSWORD_HASH_ALGORITHM_LITERAL = 'PBKDF2_SHA256' as const;

/** Cantidad estándar OWASP de iteraciones PBKDF2-HMAC-SHA256. */
export const PBKDF2_ITERATIONS_QUANTITY = 310_000;

/** Longitud en bytes de la sal criptográfica aleatoria por credencial. */
export const PBKDF2_SALT_BYTE_LENGTH_QUANTITY = 16;

const PBKDF2_DERIVED_KEY_BIT_LENGTH_QUANTITY = 256;
const PASSWORD_HASH_FORMAT_VERSION_LITERAL = 'v1';
const MAXIMUM_PASSWORD_INPUT_LENGTH_QUANTITY = 256;
const UTF8_TEXT_ENCODER = new TextEncoder();

const HASH_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('CITIZEN_PASSWORD_HASHER');
const HASH_OPERATION_CODE = OperationCodeSchema.parse('HASH_CITIZEN_PASSWORD');

const PlainPasswordInputSchema = z
  .string()
  .min(1, { message: 'EMPTY_PASSWORD_NOT_ALLOWED' })
  .max(MAXIMUM_PASSWORD_INPUT_LENGTH_QUANTITY, { message: 'PASSWORD_EXCEEDS_MAXIMUM_LENGTH' });

/** Resultado inmutable de derivación criptográfica listo para persistir en PostgreSQL. */
export interface IHashedCitizenPasswordResult {
  readonly passwordHashLiteral: string;
  readonly passwordSaltLiteral: string;
  readonly hashAlgorithmLiteral: typeof PASSWORD_HASH_ALGORITHM_LITERAL;
  readonly iterationsQuantity: number;
}

/**
 * Deriva un resumen binario PBKDF2-HMAC-SHA256 de 256 bits a partir de texto plano y sal.
 *
 * @param plainPasswordLiteral - Contraseña en texto plano validada.
 * @param saltBytes - Sal binaria de al menos 16 bytes.
 * @param iterationsQuantity - Número de rondas de derivación.
 * @returns {Promise<Uint8Array>} Clave derivada de 32 bytes.
 */
export const DerivePbkdf2Sha256BytesAction = async (
  plainPasswordLiteral: string,
  saltBytes: Uint8Array,
  iterationsQuantity: number,
): Promise<Uint8Array> => {
  const passwordKeyBytes = UTF8_TEXT_ENCODER.encode(plainPasswordLiteral);
  const importedBaseKey = await globalThis.crypto.subtle.importKey(
    'raw',
    CopyBytesToExactArrayBuffer(passwordKeyBytes),
    'PBKDF2',
    false,
    ['deriveBits'],
  );

  const derivedBitsBuffer = await globalThis.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: CopyBytesToExactArrayBuffer(saltBytes),
      iterations: iterationsQuantity,
    },
    importedBaseKey,
    PBKDF2_DERIVED_KEY_BIT_LENGTH_QUANTITY,
  );

  return new Uint8Array(derivedBitsBuffer);
};

/**
 * Genera sal aleatoria de 16 bytes y deriva el hash PBKDF2-SHA256 de 310,000 iteraciones.
 *
 * @param plainPasswordLiteral - Contraseña candidata a proteger (1..256 caracteres).
 * @param correlationIdentifierFallback - UUID opcional de correlación SRE.
 * @returns {Promise<IHashedCitizenPasswordResult>} Hash versionado, sal Base64URL y algoritmo.
 * @throws {ValidationException} Si la contraseña está vacía o excede el límite anti-DoS.
 */
export const HashCitizenPassword = async (
  plainPasswordLiteral: string,
  correlationIdentifierFallback?: string,
): Promise<IHashedCitizenPasswordResult> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);
  const validationResult = PlainPasswordInputSchema.safeParse(plainPasswordLiteral);

  if (!validationResult.success) {
    const validationException = new ValidationException('INVALID_PASSWORD_FOR_HASHING', {
      moduleIdentifierLiteral: HASH_MODULE_IDENTIFIER,
      operationCodeLiteral: HASH_OPERATION_CODE,
      validationIssuesCollection: validationResult.error.flatten(),
      correlationIdentifier,
    });
    ReportForensicException(validationException, correlationIdentifier);
    throw validationException;
  }

  const saltBytes = globalThis.crypto.getRandomValues(
    new Uint8Array(PBKDF2_SALT_BYTE_LENGTH_QUANTITY),
  );
  const derivedHashBytes = await DerivePbkdf2Sha256BytesAction(
    validationResult.data,
    saltBytes,
    PBKDF2_ITERATIONS_QUANTITY,
  );

  const passwordSaltLiteral = EncodeBytesToBase64UrlLiteral(saltBytes);
  const encodedDigestLiteral = EncodeBytesToBase64UrlLiteral(derivedHashBytes);

  return Object.freeze({
    passwordHashLiteral: `${PASSWORD_HASH_FORMAT_VERSION_LITERAL}$${PBKDF2_ITERATIONS_QUANTITY}$${encodedDigestLiteral}`,
    passwordSaltLiteral,
    hashAlgorithmLiteral: PASSWORD_HASH_ALGORITHM_LITERAL,
    iterationsQuantity: PBKDF2_ITERATIONS_QUANTITY,
  });
};
