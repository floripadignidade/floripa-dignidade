/**
 * @file libs/modules/identity/src/lib/logic/atomic/TransmitCitizenCredentialAttemptPatch.ts
 * @section User Management & Identity - Credential Lockout Patch Transmitter (Atom)
 * @description Átomo de red encargado de actualizar el contador de intentos fallidos y
 * marca de bloqueo temporal en `public.citizen_auth_credentials` vía PostgREST con
 * timeout SRE (`8_000 ms`) y trazabilidad `X-Floripa-Correlation-ID`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Tolerancia a Fallos).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { InternalSystemException } from '@floripa-dignidade/exceptions';

/** Carga útil SQL snake_case autorizada para mutar intentos de inicio de sesión. */
export interface ICitizenCredentialAttemptLedgerPatch {
  readonly failed_login_attempts_count: number;
  readonly locked_until_timestamp_iso: string | null;
}

interface ITransmitCitizenCredentialAttemptParameters {
  readonly primaryCloudUrlLiteral: string;
  readonly cloudSecurityKeySecret: string;
  readonly citizenIdentifierLiteral: string;
  readonly ledgerPatchSnapshot: ICitizenCredentialAttemptLedgerPatch;
  readonly correlationIdentifier?: string;
}

/**
 * Despacha la actualización PATCH hacia `public.citizen_auth_credentials` con timeout de `8_000 ms`.
 *
 * @param parametersSnapshot - Credenciales PostgREST, UUID ciudadano y carga de bloqueo.
 * @throws {InternalSystemException} Si la base de datos rechaza o expira la petición.
 */
export const TransmitCitizenCredentialAttemptPatch = async (
  parametersSnapshot: ITransmitCitizenCredentialAttemptParameters,
): Promise<void> => {
  const {
    primaryCloudUrlLiteral,
    cloudSecurityKeySecret,
    citizenIdentifierLiteral,
    ledgerPatchSnapshot,
    correlationIdentifier,
  } = parametersSnapshot;

  const targetEndpointUrlLiteral = `${primaryCloudUrlLiteral}/rest/v1/citizen_auth_credentials?citizen_id=eq.${encodeURIComponent(citizenIdentifierLiteral)}`;

  try {
    const networkResponse = await fetch(targetEndpointUrlLiteral, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        apikey: cloudSecurityKeySecret,
        Authorization: `Bearer ${cloudSecurityKeySecret}`,
        Prefer: 'return=minimal',
        ...(correlationIdentifier !== undefined && {
          'X-Floripa-Correlation-ID': correlationIdentifier,
        }),
      },
      body: JSON.stringify(ledgerPatchSnapshot),
      keepalive: true,
      signal: AbortSignal.timeout(8_000),
    });

    if (!networkResponse.ok) {
      throw new Error(`DATABASE_ENGINE_REJECTION_HTTP_${networkResponse.status}`);
    }
  } catch (caughtError: unknown) {
    const errorDescriptionLiteral =
      caughtError instanceof Error ? caughtError.message : String(caughtError);
    const parsedHttpStatusNumeric = errorDescriptionLiteral.includes('HTTP')
      ? Number.parseInt(errorDescriptionLiteral.split('_').pop() ?? '500', 10)
      : 500;

    throw new InternalSystemException('CITIZEN_CREDENTIAL_LOCK_UPDATE_FAULT', {
      originalErrorLiteral: errorDescriptionLiteral,
      httpStatusNumeric: Number.isNaN(parsedHttpStatusNumeric) ? 500 : parsedHttpStatusNumeric,
    });
  }
};
