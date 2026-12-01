/**
 * @file libs/core/routing/src/lib/logic/atomic/CalculateRouteRedirection.ts
 * @section Routing Logic - Route Redirection Calculator Apparatus
 * @description Evalúa si la ruta actual requiere redirección hacia un prefijo lingüístico
 * BCP 47 activo con límite estricto de segmento `(?:\/|$)`, normalización de raíz y
 * preservación íntegra de parámetros de consulta (`search`) y fragmento (`hash`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010.
 *
 * @author Dirección de Ingeniería - Floripa Dignidade
 * @license UNLICENSED
 */

import { SUPPORTED_LOCALE_COLLECTION } from '../../constants/RoutingGlobalConfiguration';

/**
 * @interface IRouteCalculationResult
 * @description Contrato inmutable con el resultado de la evaluación de redirección de ruta.
 */
export interface IRouteCalculationResult {
  readonly isRedirectionRequiredBoolean: boolean;
  readonly localizedTargetUrl?: URL;
}

const escapeRegularExpressionAction = (rawSegmentLiteral: string): string =>
  rawSegmentLiteral.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const SUPPORTED_LOCALE_SEGMENT_PATTERNS_COLLECTION: readonly RegExp[] = Object.freeze(
  SUPPORTED_LOCALE_COLLECTION.map(
    (localeIdentifier) => new RegExp(`^/${escapeRegularExpressionAction(localeIdentifier)}(?:/|$)`),
  ),
);

const buildLocalizedPathnameAction = (
  normalizedPathnameLiteral: string,
  detectedLocaleIdentifier: string,
): string =>
  normalizedPathnameLiteral === '/'
    ? `/${detectedLocaleIdentifier}`
    : `/${detectedLocaleIdentifier}${normalizedPathnameLiteral}`;

/**
 * Calcula de forma atómica si una ruta necesita ser interceptada y redirigida con prefijo BCP 47.
 *
 * @param currentPathnameLiteral - Ruta actual solicitada por el cliente.
 * @param detectedLocaleIdentifier - Código BCP 47 activo resuelto para la solicitud.
 * @param baseRequestUrlLiteral - URL completa original para preservar origen, query string y fragmento.
 * @returns {IRouteCalculationResult} Objeto sellado e inmutable con la decisión calculada.
 */
export const CalculateRouteRedirection = (
  currentPathnameLiteral: string,
  detectedLocaleIdentifier: string,
  baseRequestUrlLiteral: string,
): IRouteCalculationResult => {
  const normalizedPathnameLiteral = currentPathnameLiteral.startsWith('/')
    ? currentPathnameLiteral
    : `/${currentPathnameLiteral}`;

  const isPathAlreadyLocalizedBoolean = SUPPORTED_LOCALE_SEGMENT_PATTERNS_COLLECTION.some(
    (localeSegmentPattern) => localeSegmentPattern.test(normalizedPathnameLiteral),
  );

  if (isPathAlreadyLocalizedBoolean) {
    return Object.freeze({
      isRedirectionRequiredBoolean: false,
    });
  }

  const localizedUrl = new URL(baseRequestUrlLiteral);
  localizedUrl.pathname = buildLocalizedPathnameAction(
    normalizedPathnameLiteral,
    detectedLocaleIdentifier,
  );

  return Object.freeze({
    isRedirectionRequiredBoolean: true,
    localizedTargetUrl: localizedUrl,
  });
};
