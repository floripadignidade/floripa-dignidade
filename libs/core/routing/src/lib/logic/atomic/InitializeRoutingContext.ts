/**
 * @file libs/core/routing/src/lib/logic/atomic/InitializeRoutingContext.ts
 * @section Routing Logic - Context Initialization Atom
 * @description Inicializa y valida estructuralmente el contexto de enrutamiento por solicitud,
 * propagando correlación distribuida hacia la detección BCP 47 y enriqueciendo metadatos HTTP.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y ADR 0030.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { NextRequest } from 'next/server';

import { ResolveCorrelationIdentifier } from '@floripa-dignidade/telemetry';

import { DEFAULT_SYSTEM_LOCALE_IDENTIFIER } from '../../constants/RoutingGlobalConfiguration';
import { type IRoutingContext, RoutingContextSchema } from '../../schemas/RoutingContext.schema';
import { AnalyzeRequestMetadata } from './AnalyzeRequestMetadata';
import { DetermineDeviceLocale } from './DetermineDeviceLocale';

/**
 * Crea y valida una instancia inmutable del contexto de ruteo para la transacción actual.
 *
 * @param incomingRequestSnapshot - Solicitud física capturada en el Edge Runtime.
 * @param correlationIdentifierFallback - Identificador de correlación opcional para trazabilidad.
 * @returns {IRoutingContext} Contexto validado y sellado contra mutaciones.
 */
export const InitializeRoutingContext = (
  incomingRequestSnapshot: NextRequest,
  correlationIdentifierFallback?: string,
): IRoutingContext => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);
  const detectedLocale = DetermineDeviceLocale(
    incomingRequestSnapshot.headers.get('accept-language'),
    DEFAULT_SYSTEM_LOCALE_IDENTIFIER,
    correlationIdentifier,
  );

  const initialRoutingContext: IRoutingContext = Object.freeze({
    correlationIdentifier,
    detectedLocale,
    clientMetadata: Object.freeze({
      ipAddressLiteral: 'unknown',
      userAgentLiteral: 'unknown',
    }),
    isRequestAuthorizedBoolean: true,
  });

  const enrichedRoutingContext = AnalyzeRequestMetadata(
    incomingRequestSnapshot.headers,
    initialRoutingContext,
  );

  return Object.freeze(RoutingContextSchema.parse(enrichedRoutingContext));
};
