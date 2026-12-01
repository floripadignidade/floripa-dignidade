/**
 * @file libs/modules/identity/src/lib/logic/atomic/PortalSessionCryptoPrimitives.ts
 * @section User Management & Identity - Isomorphic Session Crypto Primitives (Atom)
 * @description Codificación Base64URL segura y derivación de llaves HMAC-SHA256 sobre
 * Web Crypto API (`globalThis.crypto.subtle`), garantizando ejecución isomórfica en
 * Vercel Edge Runtime y Node.js sin acoplar módulos exclusivos de servidor.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Isomorphic).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

const PORTAL_SESSION_DOMAIN_SEPARATOR_LITERAL = 'FLORIPA_PORTAL_SESSION_V1:';
const UTF8_TEXT_ENCODER = new TextEncoder();
const UTF8_TEXT_DECODER = new TextDecoder();

/** Copia una vista `Uint8Array` a un `ArrayBuffer` exacto compatible con Web Crypto `BufferSource`. */
export const CopyBytesToExactArrayBuffer = (sourceBytes: Uint8Array): ArrayBuffer => {
  const targetArrayBuffer = new ArrayBuffer(sourceBytes.byteLength);
  new Uint8Array(targetArrayBuffer).set(sourceBytes);
  return targetArrayBuffer;
};

/** Codifica bytes binarios a cadena Base64URL sin relleno `=`. */
export const EncodeBytesToBase64UrlLiteral = (sourceBytes: Uint8Array): string => {
  let binaryStringLiteral = '';
  for (const byteValueNumeric of sourceBytes) {
    binaryStringLiteral += String.fromCharCode(byteValueNumeric);
  }

  return btoa(binaryStringLiteral).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
};

/** Codifica texto UTF-8 a Base64URL sin relleno. */
export const EncodeUtf8ToBase64UrlLiteral = (plainTextLiteral: string): string =>
  EncodeBytesToBase64UrlLiteral(UTF8_TEXT_ENCODER.encode(plainTextLiteral));

/** Decodifica una cadena Base64URL hacia `Uint8Array` o retorna `null` si está malformada. */
export const DecodeBase64UrlToBytes = (base64UrlLiteral: string): Uint8Array | null => {
  if (!/^[A-Za-z0-9_-]+$/.test(base64UrlLiteral)) {
    return null;
  }

  try {
    const paddedBase64Literal = base64UrlLiteral
      .replace(/-/g, '+')
      .replace(/_/g, '/')
      .padEnd(Math.ceil(base64UrlLiteral.length / 4) * 4, '=');

    const binaryStringLiteral = atob(paddedBase64Literal);
    const decodedBytes = new Uint8Array(binaryStringLiteral.length);

    for (let indexNumeric = 0; indexNumeric < binaryStringLiteral.length; indexNumeric += 1) {
      decodedBytes[indexNumeric] = binaryStringLiteral.charCodeAt(indexNumeric);
    }

    return decodedBytes;
  } catch {
    return null;
  }
};

/** Decodifica Base64URL hacia cadena UTF-8 o retorna `null` ante entrada inválida. */
export const DecodeBase64UrlToUtf8Literal = (base64UrlLiteral: string): string | null => {
  const decodedBytes = DecodeBase64UrlToBytes(base64UrlLiteral);
  if (decodedBytes === null) {
    return null;
  }

  try {
    return UTF8_TEXT_DECODER.decode(decodedBytes);
  } catch {
    return null;
  }
};

/** Importa el secreto institucional con separación de dominio para firma y verificación HMAC-SHA256. */
export const ImportPortalSessionHmacKey = async (
  signingSecretLiteral: string,
  keyUsagesCollection: readonly ('sign' | 'verify')[],
): Promise<CryptoKey> => {
  const domainKeyMaterialBytes = UTF8_TEXT_ENCODER.encode(
    `${PORTAL_SESSION_DOMAIN_SEPARATOR_LITERAL}${signingSecretLiteral}`,
  );

  return await globalThis.crypto.subtle.importKey(
    'raw',
    CopyBytesToExactArrayBuffer(domainKeyMaterialBytes),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    [...keyUsagesCollection],
  );
};
