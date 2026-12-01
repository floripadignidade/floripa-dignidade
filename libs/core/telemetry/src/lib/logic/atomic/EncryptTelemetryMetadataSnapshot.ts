/**
 * @file libs/core/telemetry/src/lib/logic/atomic/EncryptTelemetryMetadataSnapshot.ts
 * @section Telemetry Logic - Server-Side Metadata Encryption Atom
 * @description Átomo encargado del cifrado simétrico AES-256-GCM de snapshots de
 * metadatos en entorno servidor. Deriva la clave criptográfica mediante HKDF-SHA256
 * sobre el secreto de infraestructura y bloquea la ejecución accidental en navegador.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { InternalSystemException } from '@floripa-dignidade/exceptions';

import { ExtractTelemetryInfrastructureConfiguration } from '../drivers/ExtractTelemetryInfrastructureConfiguration';
import { DetermineServerRuntime } from './DetermineServerRuntime';

const TELEMETRY_HKDF_SALT_LITERAL = 'FLORIPA_DIGNIDADE_TELEMETRY_HKDF_SALT_V1';
const TELEMETRY_HKDF_INFO_LITERAL = 'TELEMETRY_METADATA_AES_256_GCM_V1';
const AES_GCM_IV_BYTES_QUANTITY = 12;
const BASE64_CHUNK_SIZE_QUANTITY = 8192;

export interface IEncryptedMetadataResult {
  readonly encryptedDataPayloadLiteral: string;
  readonly initializationVectorLiteral: string;
}

const encodeBytesToBase64Action = (bytesCollection: Uint8Array): string => {
  const binaryChunksCollection: string[] = [];

  for (
    let offsetNumeric = 0;
    offsetNumeric < bytesCollection.length;
    offsetNumeric += BASE64_CHUNK_SIZE_QUANTITY
  ) {
    const chunkSlice = bytesCollection.subarray(
      offsetNumeric,
      offsetNumeric + BASE64_CHUNK_SIZE_QUANTITY,
    );
    binaryChunksCollection.push(String.fromCharCode(...chunkSlice));
  }

  return btoa(binaryChunksCollection.join(''));
};

const deriveAesGcmKeyAction = async (
  subtleCryptoReference: SubtleCrypto,
  rawSecretLiteral: string,
): Promise<CryptoKey> => {
  const textEncoderInstance = new TextEncoder();
  const baseKeyMaterial = await subtleCryptoReference.importKey(
    'raw',
    textEncoderInstance.encode(rawSecretLiteral),
    'HKDF',
    false,
    ['deriveKey'],
  );

  return subtleCryptoReference.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: textEncoderInstance.encode(TELEMETRY_HKDF_SALT_LITERAL),
      info: textEncoderInstance.encode(TELEMETRY_HKDF_INFO_LITERAL),
    },
    baseKeyMaterial,
    {
      name: 'AES-GCM',
      length: 256,
    },
    false,
    ['encrypt'],
  );
};

const resolveServerCryptoPrerequisitesAction = (): {
  readonly encryptionSecretLiteral: string;
  readonly webCryptoReference: Crypto;
} => {
  if (!DetermineServerRuntime()) {
    throw new InternalSystemException('SERVER_ONLY_METADATA_ENCRYPTION_REQUIRED', {
      reasonLiteral: 'CLIENT_RUNTIME_CANNOT_ACCESS_SERVER_ENCRYPTION_KEY',
    });
  }

  const { cloudStorageAccessSecurityKeySecret } = ExtractTelemetryInfrastructureConfiguration();

  if (!cloudStorageAccessSecurityKeySecret) {
    throw new InternalSystemException('FALLO_LLAVE_CRIPTOGRAFICA_AUSENTE');
  }

  const webCryptoReference = globalThis.crypto;

  if (!webCryptoReference?.subtle || typeof webCryptoReference.getRandomValues !== 'function') {
    throw new InternalSystemException('WEB_CRYPTO_API_UNAVAILABLE');
  }

  return {
    encryptionSecretLiteral: cloudStorageAccessSecurityKeySecret,
    webCryptoReference,
  };
};

/**
 * Cifra un snapshot de metadatos en entorno servidor utilizando AES-256-GCM y derivación HKDF-SHA256.
 *
 * @param metadataSnapshot - Diccionario de metadatos a proteger.
 * @returns {Promise<IEncryptedMetadataResult>} Carga cifrada e IV codificados en Base64.
 * @throws {InternalSystemException} Si se invoca desde navegador, falta secreto o falla Web Crypto.
 */
export const EncryptTelemetryMetadataSnapshot = async (
  metadataSnapshot: Record<string, unknown>,
): Promise<IEncryptedMetadataResult> => {
  const { encryptionSecretLiteral, webCryptoReference } = resolveServerCryptoPrerequisitesAction();

  try {
    const textEncoderInstance = new TextEncoder();
    const serializedDataBuffer = textEncoderInstance.encode(JSON.stringify(metadataSnapshot));
    const cryptoKeyInstance = await deriveAesGcmKeyAction(
      webCryptoReference.subtle,
      encryptionSecretLiteral,
    );

    const initializationVectorBuffer = webCryptoReference.getRandomValues(
      new Uint8Array(AES_GCM_IV_BYTES_QUANTITY),
    );

    const encryptedDataBuffer = await webCryptoReference.subtle.encrypt(
      {
        name: 'AES-GCM',
        iv: initializationVectorBuffer,
      },
      cryptoKeyInstance,
      serializedDataBuffer,
    );

    return Object.freeze({
      encryptedDataPayloadLiteral: encodeBytesToBase64Action(new Uint8Array(encryptedDataBuffer)),
      initializationVectorLiteral: encodeBytesToBase64Action(initializationVectorBuffer),
    });
  } catch (caughtError: unknown) {
    const errorDescriptionLiteral =
      caughtError instanceof Error ? caughtError.message : String(caughtError);

    throw new InternalSystemException('COLAPSO_EN_ALGORITMO_DE_CIFRADO_SRE', {
      errorTrace: errorDescriptionLiteral,
    });
  }
};
