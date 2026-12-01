/**
 * @file libs/core/routing/src/lib/logic/handlers/ApplyLinguisticRedirection.ts
 * @section Routing Sensors - Linguistic Redirection Handler
 * @description Sensor perimetral encargado de evaluar y aplicar redirección localizada BCP 47
 * preservando correlación distribuida, parámetros de consulta y fragmento de URL.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010.
 *
 * @author Dirección de Ingeniería - Floripa Dignidade
 * @license UNLICENSED
 */

import { NextResponse } from 'next/server';

import { CalculateRouteRedirection } from '../atomic/CalculateRouteRedirection';
import type { IMiddlewareHandler } from './MiddlewareHandler.schema';

const LINGUISTIC_REDIRECT_REASON_LITERAL = 'BCP47_LOCALE_PREFIX_ENFORCED';

/**
 * Redirige la solicitud entrante cuando la ruta carece de prefijo BCP 47 activo válido.
 *
 * @param incomingRequestSnapshot - Solicitud HTTP interceptada en el Edge.
 * @param routingContextSnapshot - Contexto de enrutamiento con locale detectado y correlación.
 * @returns {Promise<NextResponse | void>} Respuesta 307 localizada o `undefined` para continuar.
 */
export const ApplyLinguisticRedirection: IMiddlewareHandler = async (
  incomingRequestSnapshot,
  routingContextSnapshot,
) => {
  const { pathname } = incomingRequestSnapshot.nextUrl;

  const redirectionDecisionSnapshot = CalculateRouteRedirection(
    pathname,
    routingContextSnapshot.detectedLocale,
    incomingRequestSnapshot.url,
  );

  if (
    redirectionDecisionSnapshot.isRedirectionRequiredBoolean &&
    redirectionDecisionSnapshot.localizedTargetUrl
  ) {
    const redirectResponse = NextResponse.redirect(redirectionDecisionSnapshot.localizedTargetUrl);

    redirectResponse.headers.set(
      'X-Floripa-Correlation-ID',
      routingContextSnapshot.correlationIdentifier,
    );
    redirectResponse.headers.set('X-Floripa-Redirect-Reason', LINGUISTIC_REDIRECT_REASON_LITERAL);

    return redirectResponse;
  }

  return;
};
