/**
 * @file libs/modules/identity/src/lib/logic/atomic/TransmitIdentityAuthorityLedgerPatch.ts
 * @section User Management & Identity - Cloud Ledger Patch Transmitter (Atom)
 * @description Átomo de red encargado de despachar la actualización parcial (PATCH) sobre
 * `public.citizen_identities_ledger` vía PostgREST con timeout SRE (`8_000 ms`) y
 * trazabilidad distribuida `X-Floripa-Correlation-ID`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Tolerancia a Fallos).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { IIdentityPhysicalRecord } from '@floripa-dignidade/contracts';
import { InternalSystemException } from '@floripa-dignidade/exceptions';

interface ITransmitIdentityAuthorityParameters {
  readonly primaryCloudUrlLiteral: string;
  readonly cloudSecurityKeySecret: string;
  readonly identityIdentifierLiteral: string;
  readonly ledgerRecordSnapshot: IIdentityPhysicalRecord;
  readonly correlationIdentifier?: string;
}

/**
 * Ejecuta la mutación PATCH hacia PostgREST con timeout de `8_000 ms` y `keepalive: true`.
 *
 * @param parametersSnapshot - Credenciales validadas, identificador de ciudadano y carga SQL.
 * @throws {InternalSystemException} Si la petición falla o el servidor rechaza la actualización.
 */
export const TransmitIdentityAuthorityLedgerPatch = async (
  parametersSnapshot: ITransmitIdentityAuthorityParameters,
): Promise<void> => {
  const {
    primaryCloudUrlLiteral,
    cloudSecurityKeySecret,
    identityIdentifierLiteral,
    ledgerRecordSnapshot,
    correlationIdentifier,
  } = parametersSnapshot;

  const targetEndpointPathLiteral = `/rest/v1/citizen_identities_ledger?citizen_id=eq.${encodeURIComponent(identityIdentifierLiteral)}`;
  const targetAbsoluteUrlLiteral = `${primaryCloudUrlLiteral}${targetEndpointPathLiteral}`;

  try {
    const networkResponse = await fetch(targetAbsoluteUrlLiteral, {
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
      body: JSON.stringify(ledgerRecordSnapshot),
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
      ? parseInt(errorDescriptionLiteral.split('_').pop() ?? '500', 10)
      : 500;

    throw new InternalSystemException('IDENTITY_PERSISTENCE_TRANSACTION_FAULT', {
      originalErrorLiteral: errorDescriptionLiteral,
      httpStatusNumeric: Number.isNaN(parsedHttpStatusNumeric) ? 500 : parsedHttpStatusNumeric,
    });
  }
};
