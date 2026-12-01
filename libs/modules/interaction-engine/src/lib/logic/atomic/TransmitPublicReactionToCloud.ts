/**
 * @file libs/modules/interaction-engine/src/lib/logic/atomic/TransmitPublicReactionToCloud.ts
 * @section Interaction Logic - Cloud Transmission Atom
 * @description Átomo de transporte HTTP encargado del despacho `POST` de reacciones
 * ciudadanas hacia el gateway destino con timeout SRE (`8_000 ms`), propagación de
 * correlación `X-Floripa-Correlation-ID` y reporte forense único.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y RFC 9110.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  GlobalBaseException,
  InternalSystemException,
  MapHttpErrorToException,
} from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  ReportForensicException,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

import type { IProcessedPublicReaction } from '../ProcessPublicReactionTransaction';

const REACTION_CLOUD_TIMEOUT_IN_MILLISECONDS_QUANTITY = 8_000;

const createTimeoutAbortSignalAction = (): AbortSignal | undefined => {
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    return AbortSignal.timeout(REACTION_CLOUD_TIMEOUT_IN_MILLISECONDS_QUANTITY);
  }
  return undefined;
};

const normalizeReactionTransportFailureAction = (
  caughtNetworkError: unknown,
  targetApiEndpointLiteral: string,
  correlationIdentifier: CorrelationIdentifier,
): GlobalBaseException => {
  if (caughtNetworkError instanceof GlobalBaseException) {
    return caughtNetworkError;
  }

  const isTimeoutErrorBoolean =
    caughtNetworkError instanceof Error &&
    (caughtNetworkError.name === 'TimeoutError' || caughtNetworkError.name === 'AbortError');
  const errorDescriptionLiteral =
    caughtNetworkError instanceof Error ? caughtNetworkError.message : String(caughtNetworkError);

  const normalizedException = isTimeoutErrorBoolean
    ? MapHttpErrorToException(504, 'TIMEOUT_TRANSMISION_FISICA_REACCION', {
        targetApiEndpointLiteral,
        timeoutInMillisecondsQuantity: REACTION_CLOUD_TIMEOUT_IN_MILLISECONDS_QUANTITY,
        correlationIdentifier,
      })
    : new InternalSystemException('FALLO_TRANSMISION_FISICA_REACCION', {
        originalErrorLiteral: errorDescriptionLiteral,
        targetApiEndpointLiteral,
        correlationIdentifier,
      });

  ReportForensicException(normalizedException, correlationIdentifier);
  return normalizedException;
};

/**
 * Despacha físicamente una reacción validada hacia el endpoint remoto o ruta API interna.
 *
 * @param targetApiEndpointLiteral - URL HTTPS o ruta relativa interna (`/api/...`).
 * @param validatedReactionSnapshot - Reacción validada con peso de impacto calculado.
 * @param correlationIdentifierFallback - UUID v4 opcional propagado desde el flujo.
 * @returns {Promise<void>}
 * @throws {GlobalBaseException} Ante rechazo HTTP (`4xx`/`5xx`), timeout (`504`) o fallo de red.
 */
export const TransmitPublicReactionToCloud = async (
  targetApiEndpointLiteral: string,
  validatedReactionSnapshot: IProcessedPublicReaction,
  correlationIdentifierFallback?: string,
): Promise<void> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);
  const timeoutSignal = createTimeoutAbortSignalAction();

  try {
    const outgoingResponse = await fetch(targetApiEndpointLiteral, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Floripa-Correlation-ID': correlationIdentifier,
      },
      body: JSON.stringify(validatedReactionSnapshot),
      ...(timeoutSignal !== undefined && { signal: timeoutSignal }),
    });

    if (!outgoingResponse.ok) {
      const httpException = MapHttpErrorToException(
        outgoingResponse.status,
        'FALLO_TRANSMISION_FISICA_REACCION',
        {
          httpStatusCodeNumeric: outgoingResponse.status,
          targetApiEndpointLiteral,
          correlationIdentifier,
        },
      );
      ReportForensicException(httpException, correlationIdentifier);
      throw httpException;
    }
  } catch (caughtNetworkError: unknown) {
    throw normalizeReactionTransportFailureAction(
      caughtNetworkError,
      targetApiEndpointLiteral,
      correlationIdentifier,
    );
  }
};
