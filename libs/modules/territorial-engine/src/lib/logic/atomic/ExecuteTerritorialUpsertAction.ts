/**
 * @file libs/modules/territorial-engine/src/lib/logic/atomic/ExecuteTerritorialUpsertAction.ts
 * @section Territorial Logic - Cloud Persistence Transport (Atom)
 * @description Átomo I/O encargado del upsert idempotente en
 * `public.territorial_master_data` mediante `?on_conflict=ibge_id`, timeout SRE de
 * `10_000 ms` y propagación de `X-Floripa-Correlation-ID`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { MapHttpErrorToException } from '@floripa-dignidade/exceptions';
import { ResolveCorrelationIdentifier } from '@floripa-dignidade/telemetry';

import type { ITerritorialCloudLedgerRecord } from './MapTerritoryToCloudLedger';

const UPSERT_TIMEOUT_IN_MILLISECONDS_QUANTITY = 10_000;

/**
 * Ejecuta el upsert idempotente `POST ?on_conflict=ibge_id` hacia `territorial_master_data`.
 *
 * @param cloudUrlLiteral - URL base HTTPS de Supabase sin barra final.
 * @param cloudKeySecret - Clave Service Role validada por `ValidateEnvironmentContract`.
 * @param payloadCollection - Colección de registros mapeados al esquema relacional.
 * @param correlationIdentifierFallback - Identificador UUID v4 opcional de trazabilidad.
 */
export const ExecuteTerritorialUpsertAction = async (
  cloudUrlLiteral: string,
  cloudKeySecret: string,
  payloadCollection: readonly ITerritorialCloudLedgerRecord[],
  correlationIdentifierFallback?: string,
): Promise<void> => {
  if (payloadCollection.length === 0) {
    return;
  }

  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);
  const normalizedBaseUrlLiteral = cloudUrlLiteral.trim().replace(/\/+$/, '');
  const targetEndpointLiteral = `${normalizedBaseUrlLiteral}/rest/v1/territorial_master_data?on_conflict=ibge_id`;

  const networkResponse = await fetch(targetEndpointLiteral, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: cloudKeySecret,
      Authorization: `Bearer ${cloudKeySecret}`,
      Prefer: 'return=minimal, resolution=merge-duplicates',
      'X-Floripa-Correlation-ID': correlationIdentifier,
    },
    body: JSON.stringify(payloadCollection),
    signal: AbortSignal.timeout(UPSERT_TIMEOUT_IN_MILLISECONDS_QUANTITY),
  });

  if (!networkResponse.ok) {
    throw MapHttpErrorToException(networkResponse.status, 'TERRITORIAL_UPSERT_FAULT', {
      httpStatusCodeNumeric: networkResponse.status,
      statusTextLiteral: networkResponse.statusText,
      correlationIdentifier,
    });
  }
};
