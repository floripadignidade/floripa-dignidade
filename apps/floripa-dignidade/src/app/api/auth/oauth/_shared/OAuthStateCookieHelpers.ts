/**
 * @file apps/floripa-dignidade/src/app/api/auth/oauth/_shared/OAuthStateCookieHelpers.ts
 * @section API Auth OAuth Gateway - Temporal PKCE Cookie Helpers (Atom)
 * @description Utilitarios RFC 6265bis para emitir, leer e invalidar la cookie temporal
 * `HttpOnly` de estado PKCE (`__Host-fd_oauth_state` / `fd_oauth_state`, TTL `600 s`)
 * y construir redirecciones seguras hacia la pantalla de contingencia localizada.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y RFC 6265bis.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { type NextRequest, NextResponse } from 'next/server';

import {
  DEFAULT_LOCALE_IDENTIFIER,
  SupportedLocaleSchema,
  type TSupportedLocale,
} from '@floripa-dignidade/contracts';
import {
  OAUTH_STATE_COOKIE_MAX_AGE_SECONDS_QUANTITY,
  OAUTH_STATE_DEV_COOKIE_NAME_LITERAL,
  OAUTH_STATE_HOST_COOKIE_NAME_LITERAL,
  ResolveOAuthStateCookieNameLiteral,
} from '@floripa-dignidade/identity';
import type { CorrelationIdentifier } from '@floripa-dignidade/telemetry';

/**
 * Resuelve el locale BCP 47 seguro y tipado con marca nominal desde un candidato de consulta.
 *
 * @param rawLocaleCandidate - Cadena de idioma provista en la URL.
 * @returns {TSupportedLocale} Locale BCP 47 garantizado y branded.
 */
export const ResolveSafeOAuthLocaleLiteral = (
  rawLocaleCandidate: string | null | undefined,
): TSupportedLocale => {
  const validationResult = SupportedLocaleSchema.safeParse(rawLocaleCandidate);
  return validationResult.success ? validationResult.data : DEFAULT_LOCALE_IDENTIFIER;
};

/** Lee la cookie temporal firmada `fdo1.*` priorizando `__Host-fd_oauth_state`. */
export const ReadOAuthStateTokenFromRequest = (incomingRequest: NextRequest): string | undefined =>
  incomingRequest.cookies.get(OAUTH_STATE_HOST_COOKIE_NAME_LITERAL)?.value ??
  incomingRequest.cookies.get(OAUTH_STATE_DEV_COOKIE_NAME_LITERAL)?.value;

/** Emite la cookie temporal `HttpOnly` de estado PKCE con vigencia de 10 minutos (`600 s`). */
export const ApplyOAuthStateCookieAction = (
  targetResponse: NextResponse,
  signedStateTokenLiteral: string,
  isSecureHttpsProtocolBoolean: boolean,
): void => {
  targetResponse.cookies.set({
    name: ResolveOAuthStateCookieNameLiteral(isSecureHttpsProtocolBoolean),
    value: signedStateTokenLiteral,
    httpOnly: true,
    secure: isSecureHttpsProtocolBoolean,
    sameSite: 'lax',
    path: '/',
    maxAge: OAUTH_STATE_COOKIE_MAX_AGE_SECONDS_QUANTITY,
  });
};

/** Invalida deterministamente la cookie temporal de estado PKCE (`Max-Age=0`). */
export const ClearOAuthStateCookiesAction = (
  targetResponse: NextResponse,
  isSecureHttpsProtocolBoolean: boolean,
): void => {
  const expiredTimestampDate = new Date(0);

  if (isSecureHttpsProtocolBoolean) {
    targetResponse.cookies.set({
      name: OAUTH_STATE_HOST_COOKIE_NAME_LITERAL,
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
    name: OAUTH_STATE_DEV_COOKIE_NAME_LITERAL,
    value: '',
    httpOnly: true,
    secure: isSecureHttpsProtocolBoolean,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
    expires: expiredTimestampDate,
  });
};

/** Construye redirección limpia hacia `/[locale]/error` eliminando cookies temporales PKCE. */
export const BuildOAuthErrorRedirectResponse = (
  requestOriginLiteral: string,
  localeIdentifier: string,
  errorCodeLiteral: string,
  correlationIdentifier: CorrelationIdentifier,
  isSecureHttpsProtocolBoolean: boolean,
): NextResponse => {
  const safeLocaleLiteral = ResolveSafeOAuthLocaleLiteral(localeIdentifier);
  const errorTargetUrl = new URL(`/${safeLocaleLiteral}/error`, requestOriginLiteral);
  errorTargetUrl.searchParams.set('code', errorCodeLiteral);
  errorTargetUrl.searchParams.set('trace', correlationIdentifier);

  const redirectResponse = NextResponse.redirect(errorTargetUrl, 302);
  redirectResponse.headers.set('Cache-Control', 'no-store');
  redirectResponse.headers.set('X-Floripa-Correlation-ID', correlationIdentifier);
  ClearOAuthStateCookiesAction(redirectResponse, isSecureHttpsProtocolBoolean);
  return redirectResponse;
};
