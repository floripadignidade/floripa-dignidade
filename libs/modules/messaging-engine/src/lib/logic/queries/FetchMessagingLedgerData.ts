/**
 * @file libs/modules/messaging-engine/src/lib/logic/queries/FetchMessagingLedgerData.ts
 * @section Messaging Logic - Ledger Data Fetcher (Atom)
 * @description Átomo encargado exclusivamente de la extracción física de registros
 * desde las tablas de mensajería en Supabase PostgREST con timeout SRE y correlación.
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

const MESSAGING_FETCH_TIMEOUT_IN_MILLISECONDS_QUANTITY = 8000;

/**
 * Ejecuta una consulta física con timeout y trazabilidad contra una tabla de mensajería.
 *
 * @template TRecordType - Contrato esperado de los registros.
 * @param tableName - Nombre físico de la tabla en PostgREST.
 * @param queryFilterLiteral - Cadena de filtrado y ordenamiento.
 * @param cloudUrl - URL base del servicio Supabase.
 * @param cloudKey - Llave de servicio autorizada.
 * @param limitQuantity - Límite superior de registros a extraer.
 * @param correlationIdentifierFallback - Identificador opcional de correlación distribuida.
 * @returns {Promise<TRecordType[]>} Arreglo con los registros recuperados.
 * @throws {InternalSystemException} Si la consulta falla o excede el timeout.
 */
export const FetchMessagingLedgerData = async <TRecordType>(
  tableName: string,
  queryFilterLiteral: string,
  cloudUrl: string,
  cloudKey: string,
  limitQuantity: number,
  correlationIdentifierFallback?: string,
): Promise<TRecordType[]> => {
  const correlationIdentifier: CorrelationIdentifier = ResolveCorrelationIdentifier(
    correlationIdentifierFallback,
  );

  try {
    const outgoingResponse = await fetch(
      `${cloudUrl}/rest/v1/${tableName}?${queryFilterLiteral}&limit=${limitQuantity}`,
      {
        method: 'GET',
        headers: {
          apikey: cloudKey,
          Authorization: `Bearer ${cloudKey}`,
          'X-Floripa-Correlation-ID': correlationIdentifier,
        },
        signal: AbortSignal.timeout(MESSAGING_FETCH_TIMEOUT_IN_MILLISECONDS_QUANTITY),
      },
    );

    if (!outgoingResponse.ok) {
      throw new InternalSystemException('FALLO_LECTURA_LEDGER_COMUNICACION', {
        targetTable: tableName,
        httpStatus: outgoingResponse.status,
        correlationIdentifier,
      });
    }

    return (await outgoingResponse.json()) as TRecordType[];
  } catch (caughtExecutionError: unknown) {
    if (caughtExecutionError instanceof InternalSystemException) {
      throw caughtExecutionError;
    }

    throw new InternalSystemException('FALLO_RED_LECTURA_LEDGER_COMUNICACION', {
      targetTable: tableName,
      originalErrorLiteral:
        caughtExecutionError instanceof Error
          ? caughtExecutionError.message
          : String(caughtExecutionError),
      correlationIdentifier,
    });
  }
};
