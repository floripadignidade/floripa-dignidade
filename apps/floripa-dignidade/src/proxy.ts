/**
 * @file apps/floripa-dignidade/src/proxy.ts
 * @section Edge Routing - Global Request Proxy Interceptor (Next.js 16)
 * @description Punto de entrada oficial del interceptor perimetral de Next.js 16.
 * Delega la filtración anti-bots y redirección lingüística BCP 47 en
 * `GlobalRequestOrchestrator` y propaga `x-floripa-active-locale` hacia las cabeceras
 * de solicitud entrante para renderizado SSR dinámico de `<html lang>` y `dir`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179 e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { type NextRequest, NextResponse } from 'next/server';

import { DEFAULT_LOCALE_IDENTIFIER, SupportedLocaleSchema } from '@floripa-dignidade/contracts';
import { GlobalRequestOrchestrator } from '@floripa-dignidade/routing';

const resolveLocaleFromPathnameAction = (pathnameLiteral: string) => {
  const firstSegmentLiteral = pathnameLiteral.split('/')[1] ?? '';
  const validationResult = SupportedLocaleSchema.safeParse(firstSegmentLiteral);
  return validationResult.success ? validationResult.data : DEFAULT_LOCALE_IDENTIFIER;
};

/**
 * Interceptor de borde Next.js 16 (`proxy.ts`).
 *
 * @param incomingRequestSnapshot - Solicitud HTTP entrante antes del renderizado de rutas.
 * @returns {Promise<NextResponse>} Respuesta orquestada con cabecera `x-floripa-active-locale`.
 */
export async function proxy(incomingRequestSnapshot: NextRequest): Promise<NextResponse> {
  const orchestratedResponse = await GlobalRequestOrchestrator(incomingRequestSnapshot);

  if (orchestratedResponse.status >= 300 || orchestratedResponse.headers.has('location')) {
    return orchestratedResponse;
  }

  const detectedHeaderLocale = orchestratedResponse.headers.get('x-floripa-detected-locale');
  const headerValidation = SupportedLocaleSchema.safeParse(detectedHeaderLocale);
  const activeLocaleLiteral = headerValidation.success
    ? headerValidation.data
    : resolveLocaleFromPathnameAction(incomingRequestSnapshot.nextUrl.pathname);

  const enrichedRequestHeaders = new Headers(incomingRequestSnapshot.headers);
  enrichedRequestHeaders.set('x-floripa-active-locale', activeLocaleLiteral);

  const nextPassThroughResponse = NextResponse.next({
    request: {
      headers: enrichedRequestHeaders,
    },
  });

  orchestratedResponse.headers.forEach((headerValueLiteral, headerNameLiteral) => {
    nextPassThroughResponse.headers.set(headerNameLiteral, headerValueLiteral);
  });

  return nextPassThroughResponse;
}

/**
 * Excluye APIs internas, chunks de Next.js, activos estáticos y metadatos W3C/SEO.
 */
export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|brand|meta|favicon\\.ico|manifest\\.webmanifest|robots\\.txt|sitemap\\.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|webmanifest)$).*)',
  ],
};
