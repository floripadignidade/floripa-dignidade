/**
 * @file libs/core/analytics/src/lib/logic/atoms/TransmitAnalyticsBeacon.ts
 * @section Analytics Logic - Beacon Network Transport (Atom)
 * @description Átomo de transporte encargado de transmitir la carga analítica de forma
 * no bloqueante y garantizada ante cierres de página. Utiliza prioritariamente
 * `navigator.sendBeacon` (mediante `Blob` `application/json` cuando está disponible)
 * con respaldo a `fetch` nativo configurado con `keepalive: true`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad y Portabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { IAnalyticsEvent } from '../../schemas/AnalyticsEvent.schema';

/** Endpoint relativo institucional para la ingestión de eventos analíticos del portal. */
const CANONICAL_ANALYTICS_INGESTION_ENDPOINT_LITERAL = '/api/analytics/events';
const ANALYTICS_FETCH_TIMEOUT_IN_MILLISECONDS_QUANTITY = 5000;

interface INavigatorBeaconCapableWindow {
  readonly navigator?: {
    readonly sendBeacon?: (endpointUrlLiteral: string, payloadData: string | Blob) => boolean;
  };
}

const buildBeaconPayloadAction = (serializedPayloadLiteral: string): string | Blob => {
  if (typeof Blob === 'function') {
    return new Blob([serializedPayloadLiteral], { type: 'application/json' });
  }

  return serializedPayloadLiteral;
};

const dispatchViaNavigatorBeaconAction = (
  endpointUrlLiteral: string,
  serializedPayloadLiteral: string,
): boolean => {
  const globalContextReference = globalThis as unknown as INavigatorBeaconCapableWindow;
  const sendBeaconAction = globalContextReference.navigator?.sendBeacon;

  if (typeof sendBeaconAction !== 'function') {
    return false;
  }

  return sendBeaconAction.call(
    globalContextReference.navigator,
    endpointUrlLiteral,
    buildBeaconPayloadAction(serializedPayloadLiteral),
  );
};

const dispatchViaFetchKeepaliveAction = (
  endpointUrlLiteral: string,
  serializedPayloadLiteral: string,
  correlationIdentifier: string,
): boolean => {
  if (typeof fetch !== 'function') {
    return false;
  }

  const abortSignal =
    typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
      ? AbortSignal.timeout(ANALYTICS_FETCH_TIMEOUT_IN_MILLISECONDS_QUANTITY)
      : undefined;

  void fetch(endpointUrlLiteral, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Floripa-Correlation-ID': correlationIdentifier,
    },
    body: serializedPayloadLiteral,
    keepalive: true,
    ...(abortSignal !== undefined && { signal: abortSignal }),
  }).catch(() => {
    // Silencio operativo: la analítica no debe interrumpir el hilo de ejecución principal
  });

  return true;
};

/**
 * Despacha físicamente un evento analítico purificado hacia la infraestructura de recolección.
 *
 * @param validatedEventSnapshot - Evento analítico que superó la validación Zod.
 * @param correlationIdentifier - Identificador único de correlación para la transacción.
 * @returns {boolean} Verdadero si la transmisión fue aceptada por el transporte de red.
 */
export const TransmitAnalyticsBeacon = (
  validatedEventSnapshot: IAnalyticsEvent,
  correlationIdentifier: string,
): boolean => {
  const serializedPayloadLiteral = JSON.stringify({
    ...validatedEventSnapshot,
    correlationIdentifier,
  });

  if (
    dispatchViaNavigatorBeaconAction(
      CANONICAL_ANALYTICS_INGESTION_ENDPOINT_LITERAL,
      serializedPayloadLiteral,
    )
  ) {
    return true;
  }

  return dispatchViaFetchKeepaliveAction(
    CANONICAL_ANALYTICS_INGESTION_ENDPOINT_LITERAL,
    serializedPayloadLiteral,
    correlationIdentifier,
  );
};
