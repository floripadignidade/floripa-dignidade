/**
 * @file libs/modules/messaging-engine/src/lib/logic/queries/FetchLedgerCount.ts
 * @section Messaging Logic - Infrastructure Counter (Atom)
 * @description Átomo encargado exclusivamente de la extracción física de la
 * cantidad de registros en un Ledger mediante la cabecera 'Content-Range'.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { InternalSystemException } from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

const COUNT_FETCH_TIMEOUT_IN_MILLISECONDS_QUANTITY = 8000;

/**
 * Ejecuta una consulta de conteo exacto en el Tier de Datos vía PostgREST.
 *
 * @param tableName - Nombre de la tabla en Supabase.
 * @param queryFilterLiteral - Filtros de búsqueda (ej: 'id=eq.uuid').
 * @param cloudUrl - Endpoint REST institucional.
 * @param cloudKey - Llave de seguridad autorizada.
 * @param correlationIdentifierFallback - Identificador opcional de correlación distribuida.
 * @returns {Promise<number>} Cantidad total de registros que cumplen el filtro.
 * @throws {InternalSystemException} Si la consulta falla o excede el timeout.
 */
export const FetchLedgerCount = async (
  tableName: string,
  queryFilterLiteral: string,
  cloudUrl: string,
  cloudKey: string,
  correlationIdentifierFallback?: string,
): Promise<number> => {
  const correlationIdentifier: CorrelationIdentifier = ResolveCorrelationIdentifier(
    correlationIdentifierFallback,
  );

  try {
    const outgoingResponse = await fetch(
      `${cloudUrl}/rest/v1/${tableName}?${queryFilterLiteral}&limit=0`,
      {
        method: 'GET',
        headers: {
          apikey: cloudKey,
          Authorization: `Bearer ${cloudKey}`,
          Prefer: 'count=exact',
          'X-Floripa-Correlation-ID': correlationIdentifier,
        },
        signal: AbortSignal.timeout(COUNT_FETCH_TIMEOUT_IN_MILLISECONDS_QUANTITY),
      },
    );

    if (!outgoingResponse.ok) {
      throw new InternalSystemException('FALLO_CONTEO_FISICO_LEDGER', {
        targetTable: tableName,
        httpStatus: outgoingResponse.status,
        correlationIdentifier,
      });
    }

    const contentRangeHeaderLiteral = outgoingResponse.headers.get('Content-Range');

    if (!contentRangeHeaderLiteral) {
      return 0;
    }

    const totalPartLiteral = contentRangeHeaderLiteral.split('/')[1];
    return totalPartLiteral ? parseInt(totalPartLiteral, 10) : 0;
  } catch (caughtExecutionError: unknown) {
    if (caughtExecutionError instanceof InternalSystemException) {
      throw caughtExecutionError;
    }

    throw new InternalSystemException('FALLO_RED_CONTEO_LEDGER', {
      targetTable: tableName,
      originalErrorLiteral:
        caughtExecutionError instanceof Error
          ? caughtExecutionError.message
          : String(caughtExecutionError),
      correlationIdentifier,
    });
  }
};
