/**
 * @file libs/shared/ui-foundry/src/lib/molecules/logic/PortalAccessModalActions.ts
 * @section Shared UI Foundry - Portal Access Credentials Client (Atom)
 * @description Despacha de forma segura el envío de credenciales locales hacia
 * `POST /api/auth/login` y `POST /api/auth/register` con timeout SRE (`10_000 ms`),
 * correlación distribuida y resolución segura de ruta de destino por rol mediante
 * `ResolveRoleDashboardRoute` desde `@floripa-dignidade/shared-utility`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Security by Design).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { type TIdentityAccessRole } from '@floripa-dignidade/contracts';
import { ResolveRoleDashboardRoute } from '@floripa-dignidade/shared-utility';

export type TCredentialsSubmissionModeLiteral = 'LOGIN' | 'REGISTER';

export interface ISubmitPortalCredentialsParameters {
  readonly modeLiteral: TCredentialsSubmissionModeLiteral;
  readonly emailAddressLiteral: string;
  readonly passwordLiteral: string;
  readonly activeLocaleIdentifier: string;
  readonly correlationIdentifier: string;
}

export interface ISubmitPortalCredentialsResult {
  readonly isOperationSuccessfulBoolean: boolean;
  readonly redirectPathLiteral: string | null;
  readonly errorIdentifierLiteral: string | null;
}

interface IAuthGatewayJsonResponse {
  readonly isOperationSuccessfulBoolean?: boolean;
  readonly assignedAuthorityRoleLiteral?: TIdentityAccessRole;
  readonly errorIdentifierLiteral?: string;
}

const AUTH_REQUEST_TIMEOUT_IN_MILLISECONDS_QUANTITY = 10_000;

const ENDPOINT_BY_MODE_MAPPING: Readonly<Record<TCredentialsSubmissionModeLiteral, string>> =
  Object.freeze({
    LOGIN: '/api/auth/login',
    REGISTER: '/api/auth/register',
  });

/**
 * Ejecuta la solicitud de ingreso o registro ciudadano y resuelve la ruta destino por rol.
 *
 * @param parametersSnapshot - Modo, credenciales, locale activo y correlación SRE.
 * @returns {Promise<ISubmitPortalCredentialsResult>} Resultado validado para la interfaz modal.
 */
export const SubmitPortalCredentialsAction = async (
  parametersSnapshot: ISubmitPortalCredentialsParameters,
): Promise<ISubmitPortalCredentialsResult> => {
  const endpointPathLiteral = ENDPOINT_BY_MODE_MAPPING[parametersSnapshot.modeLiteral];

  try {
    const authResponse = await globalThis.fetch(endpointPathLiteral, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Floripa-Correlation-ID': parametersSnapshot.correlationIdentifier,
      },
      body: JSON.stringify({
        emailAddressLiteral: parametersSnapshot.emailAddressLiteral,
        passwordLiteral: parametersSnapshot.passwordLiteral,
        ...(parametersSnapshot.modeLiteral === 'REGISTER' && {
          localeIdentifier: parametersSnapshot.activeLocaleIdentifier,
          hasGivenPrivacyConsentBoolean: true,
        }),
        correlationIdentifier: parametersSnapshot.correlationIdentifier,
      }),
      signal: AbortSignal.timeout(AUTH_REQUEST_TIMEOUT_IN_MILLISECONDS_QUANTITY),
    });

    const payloadSnapshot = (await authResponse.json()) as IAuthGatewayJsonResponse;

    if (
      !authResponse.ok ||
      payloadSnapshot.isOperationSuccessfulBoolean !== true ||
      !payloadSnapshot.assignedAuthorityRoleLiteral
    ) {
      return Object.freeze({
        isOperationSuccessfulBoolean: false,
        redirectPathLiteral: null,
        errorIdentifierLiteral:
          payloadSnapshot.errorIdentifierLiteral ?? `HTTP_${authResponse.status}`,
      });
    }

    const redirectPathLiteral = ResolveRoleDashboardRoute({
      assignedAuthorityRoleLiteral: payloadSnapshot.assignedAuthorityRoleLiteral,
      localeIdentifier: parametersSnapshot.activeLocaleIdentifier,
    });

    return Object.freeze({
      isOperationSuccessfulBoolean: true,
      redirectPathLiteral,
      errorIdentifierLiteral: null,
    });
  } catch {
    return Object.freeze({
      isOperationSuccessfulBoolean: false,
      redirectPathLiteral: null,
      errorIdentifierLiteral: 'AUTH_NETWORK_COMMUNICATION_FAULT',
    });
  }
};
