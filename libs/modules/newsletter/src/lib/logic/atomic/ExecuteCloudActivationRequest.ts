/**
 * @file libs/modules/newsletter/src/lib/logic/atomic/ExecuteCloudActivationRequest.ts
 * @section Newsletter Logic - Cloud Activation Transport (Atom)
 * @description Átomo I/O encargado de ejecutar el `PATCH` HTTP hacia
 * `public.newsletter_subscribers` con codificación segura de parámetros, timeout SRE
 * de `10_000 ms` y cabecera estándar `X-Floripa-Correlation-ID`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { IPrimaryCloudPatchHeaders } from './BuildCloudPatchHeaders';

const ACTIVATION_TIMEOUT_IN_MILLISECONDS_QUANTITY = 10_000;

/**
 * Ejecuta el `PATCH` físico hacia `public.newsletter_subscribers` para activar al suscriptor.
 *
 * @param cloudUrlLiteral - URL base HTTPS de Supabase sin barra final.
 * @param headersSnapshot - Cabeceras de seguridad inyectadas.
 * @param tokenLiteral - Token UUID v4 de verificación Double Opt-In.
 * @param correlationIdentifier - Identificador UUID v4 de correlación distribuida.
 * @returns {Promise<Response>} Respuesta HTTP cruda de PostgREST.
 */
export const ExecuteCloudActivationRequest = async (
  cloudUrlLiteral: string,
  headersSnapshot: IPrimaryCloudPatchHeaders,
  tokenLiteral: string,
  correlationIdentifier: string,
): Promise<Response> => {
  const encodedTokenLiteral = encodeURIComponent(tokenLiteral);
  const requestUrlLiteral =
    `${cloudUrlLiteral}/rest/v1/newsletter_subscribers` +
    `?verification_token=eq.${encodedTokenLiteral}&status=eq.PENDING_VERIFICATION`;

  return await fetch(requestUrlLiteral, {
    method: 'PATCH',
    headers: {
      ...headersSnapshot,
      'X-Floripa-Correlation-ID': correlationIdentifier,
    },
    body: JSON.stringify({
      status: 'ACTIVE',
      verified_at: new Date().toISOString(),
      activation_correlation_id: correlationIdentifier,
    }),
    signal: AbortSignal.timeout(ACTIVATION_TIMEOUT_IN_MILLISECONDS_QUANTITY),
  });
};
