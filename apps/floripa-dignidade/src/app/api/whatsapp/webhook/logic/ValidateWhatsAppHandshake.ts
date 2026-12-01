/**
 * @file apps/floripa-dignidade/src/app/api/whatsapp/webhook/logic/ValidateWhatsAppHandshake.ts
 * @section WhatsApp Logic - Verification Token Validator Atom
 * @description Átomo encargado de verificar en tiempo constante (`timingSafeEqual` sobre
 * digests SHA-256) la legitimidad de la solicitud GET de suscripción enviada por Meta.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Node.js Runtime).
 * Normas: ISO/IEC 11179, ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { createHash, timingSafeEqual } from 'node:crypto';

interface IVerificationOutcome {
  readonly isAuthorizedBoolean: boolean;
  readonly challengeLiteral: string | null;
}

/**
 * Evalúa los parámetros del hub de Meta contra el token institucional mediante comparación
 * criptográfica en tiempo constante sobre hashes SHA-256.
 *
 * @param queryParameters - Parámetros de búsqueda de la URL.
 * @param systemVerifyTokenSecret - Token de verificación resuelto desde entorno servidor.
 * @returns {IVerificationOutcome} Resultado de validación y desafío `hub.challenge`.
 */
export const ValidateWhatsAppHandshake = (
  queryParameters: URLSearchParams,
  systemVerifyTokenSecret: string,
): IVerificationOutcome => {
  const modeLiteral = queryParameters.get('hub.mode');
  const tokenLiteral = queryParameters.get('hub.verify_token');
  const challengeLiteral = queryParameters.get('hub.challenge');

  if (modeLiteral !== 'subscribe' || !tokenLiteral || systemVerifyTokenSecret.length === 0) {
    return Object.freeze({
      isAuthorizedBoolean: false,
      challengeLiteral,
    });
  }

  const providedTokenDigestBuffer = createHash('sha256').update(tokenLiteral, 'utf8').digest();
  const expectedTokenDigestBuffer = createHash('sha256')
    .update(systemVerifyTokenSecret, 'utf8')
    .digest();

  const isAuthorizedBoolean = timingSafeEqual(providedTokenDigestBuffer, expectedTokenDigestBuffer);

  return Object.freeze({
    isAuthorizedBoolean,
    challengeLiteral,
  });
};
