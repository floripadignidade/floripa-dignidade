/**
 * @file apps/floripa-dignidade/src/app/api/newsletter/confirm/logic/CalculateConfirmationRedirect.ts
 * @section Newsletter Logic - Redirect Calculator (Atom)
 * @description Función pura encargada de calcular la URL absoluta localizada de destino
 * según el resultado de activación, propagando `?trace=` cuando la activación falla.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { IActivationResult } from '@floripa-dignidade/newsletter';

/**
 * Calcula la instancia URL absoluta para redirección tras confirmar suscripción Double Opt-In.
 *
 * @param activationResultSnapshot - Resultado inmutable devuelto por `ActivateCloudSubscription`.
 * @param targetLocaleIdentifier - Código BCP 47 validado para localización.
 * @param requestBaseUrlLiteral - URL base de la petición HTTP entrante.
 * @param correlationIdentifier - UUID v4 opcional para trazabilidad en vista de token inválido.
 * @returns {URL} Instancia URL validada para `NextResponse.redirect`.
 */
export const CalculateConfirmationRedirect = (
  activationResultSnapshot: IActivationResult,
  targetLocaleIdentifier: string,
  requestBaseUrlLiteral: string,
  correlationIdentifier?: string,
): URL => {
  const failureQuerySuffixLiteral =
    correlationIdentifier !== undefined
      ? `?trace=${encodeURIComponent(correlationIdentifier)}`
      : '';

  const targetPathLiteral = activationResultSnapshot.isActivationSuccessfulBoolean
    ? `/${targetLocaleIdentifier}/newsletter/welcome?status=success`
    : `/${targetLocaleIdentifier}/newsletter/invalid-token${failureQuerySuffixLiteral}`;

  return new URL(targetPathLiteral, requestBaseUrlLiteral);
};
