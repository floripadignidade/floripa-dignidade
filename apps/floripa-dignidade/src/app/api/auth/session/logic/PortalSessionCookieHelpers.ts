/**
 * @file apps/floripa-dignidade/src/app/api/auth/session/logic/PortalSessionCookieHelpers.ts
 * @section API Auth Gateway - RFC 6265bis Cookie & Sliding Renewal Helpers (Atom)
 * @description Utilitarios puros para detección de protocolo HTTPS, lectura de cookies
 * aisladas `__Host-fd_portal_session` / `fd_portal_session`, emisión o invalidación
 * determinista (`Max-Age=0`) y cálculo de renovación deslizante para sesiones persistentes.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y RFC 6265bis.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { NextRequest, NextResponse } from 'next/server';

import type { IPortalSessionSnapshot } from '@floripa-dignidade/contracts';
import {
  type ISignedPortalSessionResult,
  PORTAL_SESSION_DEV_COOKIE_NAME_LITERAL,
  PORTAL_SESSION_HOST_COOKIE_NAME_LITERAL,
  ResolveProfileSessionPolicy,
} from '@floripa-dignidade/identity';

const SLIDING_RENEWAL_THRESHOLD_RATIO_NUMERIC = 0.5;

/**
 * Determina si la solicitud HTTP arribó sobre HTTPS (Vercel Edge o TLS directo).
 *
 * @param incomingRequest - Solicitud HTTP entrante en Next.js.
 * @returns {boolean} Verdadero cuando corresponde emitir cookie con prefijo `__Host-`.
 */
export const ResolveIsSecureHttpsProtocolBoolean = (incomingRequest: NextRequest): boolean => {
  const forwardedProtocolLiteral = incomingRequest.headers
    .get('x-forwarded-proto')
    ?.split(',')[0]
    ?.trim()
    .toLowerCase();

  return forwardedProtocolLiteral === 'https' || incomingRequest.nextUrl.protocol === 'https:';
};

/**
 * Extrae el token firmado de sesión del portal priorizando la cookie `__Host-`.
 *
 * @param incomingRequest - Solicitud HTTP entrante en Next.js.
 * @returns {string | undefined} Token compacto `fd1.*` si está presente en cookies.
 */
export const ReadPortalSessionTokenFromRequest = (
  incomingRequest: NextRequest,
): string | undefined =>
  incomingRequest.cookies.get(PORTAL_SESSION_HOST_COOKIE_NAME_LITERAL)?.value ??
  incomingRequest.cookies.get(PORTAL_SESSION_DEV_COOKIE_NAME_LITERAL)?.value;

/**
 * Adjunta la cookie `HttpOnly` firmada conforme a RFC 6265bis (sin atributo `Domain`).
 *
 * @param targetResponse - Respuesta HTTP saliente sobre la cual se emite `Set-Cookie`.
 * @param signedSessionResult - Resultado firmado retornado por `SignPortalSessionToken`.
 */
export const ApplyPortalSessionCookieAction = (
  targetResponse: NextResponse,
  signedSessionResult: ISignedPortalSessionResult,
): void => {
  targetResponse.cookies.set({
    name: signedSessionResult.cookieNameLiteral,
    value: signedSessionResult.signedTokenLiteral,
    httpOnly: signedSessionResult.isHttpOnlyBoolean,
    secure: signedSessionResult.isSecureBoolean,
    sameSite: signedSessionResult.sameSiteLiteral,
    path: signedSessionResult.cookiePathLiteral,
    maxAge: signedSessionResult.cookieMaxAgeInSecondsQuantity,
  });
};

/**
 * Invalida deterministamente las cookies de sesión del portal emitiendo `Max-Age=0`.
 *
 * @param targetResponse - Respuesta HTTP saliente donde se expirarán las cookies.
 * @param isSecureHttpsProtocolBoolean - Indica si el origen actual opera bajo HTTPS.
 */
export const ClearPortalSessionCookiesAction = (
  targetResponse: NextResponse,
  isSecureHttpsProtocolBoolean: boolean,
): void => {
  const expiredTimestampDate = new Date(0);

  if (isSecureHttpsProtocolBoolean) {
    targetResponse.cookies.set({
      name: PORTAL_SESSION_HOST_COOKIE_NAME_LITERAL,
      value: '',
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
      expires: expiredTimestampDate,
    });
  }

  targetResponse.cookies.set({
    name: PORTAL_SESSION_DEV_COOKIE_NAME_LITERAL,
    value: '',
    httpOnly: true,
    secure: isSecureHttpsProtocolBoolean,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
    expires: expiredTimestampDate,
  });
};

/**
 * Evalúa si una sesión persistente (1 año o 7 días) debe renovarse automáticamente
 * por superar el 50 % de su ventana de expiración. Excluye sesiones privilegiadas cortas.
 *
 * @param sessionSnapshot - Snapshot verificado de la sesión activa actual.
 * @returns {boolean} Verdadero cuando corresponde re-emitir una cookie renovada.
 */
export const ShouldRenewSlidingSessionBoolean = (
  sessionSnapshot: IPortalSessionSnapshot,
): boolean => {
  const sessionPolicySnapshot = ResolveProfileSessionPolicy(
    sessionSnapshot.assignedAuthorityRoleLiteral,
  );

  if (!sessionPolicySnapshot.isPersistentCookieBoolean) {
    return false;
  }

  const renewalThresholdInSecondsQuantity = Math.floor(
    sessionPolicySnapshot.maxAgeInSecondsQuantity * SLIDING_RENEWAL_THRESHOLD_RATIO_NUMERIC,
  );

  return sessionSnapshot.sessionMaxAgeInSecondsQuantity <= renewalThresholdInSecondsQuantity;
};
