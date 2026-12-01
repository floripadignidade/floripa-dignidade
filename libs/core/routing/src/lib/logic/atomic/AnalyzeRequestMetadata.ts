/**
 * @file libs/core/routing/src/lib/logic/atomic/AnalyzeRequestMetadata.ts
 * @section Routing Logic - Request Metadata Analyzer Apparatus
 * @description Extrae e inyecta metadatos técnicos desde las cabeceras HTTP en una copia
 * inmutable del contexto de enrutamiento, normalizando IP multi-capa y User-Agent.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Seguridad y Mantenibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { IRoutingContext } from '../../schemas/RoutingContext.schema';

const extractFirstClientIpAddressLiteral = (incomingRequestHeaders: Headers): string => {
  const rawForwardedForHeaderLiteral = incomingRequestHeaders.get('x-forwarded-for');
  if (!rawForwardedForHeaderLiteral) {
    return '127.0.0.1';
  }

  const firstIpAddressLiteral = rawForwardedForHeaderLiteral.split(',')[0]?.trim();
  return firstIpAddressLiteral && firstIpAddressLiteral.length > 0
    ? firstIpAddressLiteral
    : '127.0.0.1';
};

/**
 * Analiza las cabeceras de la solicitud entrante y retorna un nuevo contexto enriquecido.
 *
 * @param incomingRequestHeaders - Cabeceras nativas de la petición HTTP.
 * @param existingRoutingContext - Contexto previo que será evolucionado de forma inmutable.
 * @returns {IRoutingContext} Nuevo `IRoutingContext` sellado con metadatos técnicos.
 */
export const AnalyzeRequestMetadata = (
  incomingRequestHeaders: Headers,
  existingRoutingContext: IRoutingContext,
): IRoutingContext => {
  const clientIpAddressLiteral = extractFirstClientIpAddressLiteral(incomingRequestHeaders);
  const userAgentLiteral = incomingRequestHeaders.get('user-agent') || 'unknown-agent';

  return Object.freeze({
    ...existingRoutingContext,
    clientMetadata: Object.freeze({
      ...existingRoutingContext.clientMetadata,
      ipAddressLiteral: clientIpAddressLiteral,
      userAgentLiteral,
    }),
  });
};
