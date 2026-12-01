/**
 * @file libs/modules/messaging-engine/src/lib/logic/queries/FetchSingleLedgerRecord.ts
 * @section Messaging Logic - Single Record Fetcher (Atom)
 * @description Átomo encargado exclusivamente de la extracción física de un único
 * registro desde PostgREST con `limit=1`, timeout SRE (`8_000 ms`) y correlación HTTP.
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

import { createMessagingTimeoutSignalAction } from '../atomic/MessagingOrchestrationHelpers';

const SINGLE_RECORD_TIMEOUT_IN_MILLISECONDS_QUANTITY = 8_000;

/**
 * Ejecuta una consulta física para obtener un registro único en PostgREST.
 *
 * @template TRecordType - Contrato esperado del objeto de retorno.
 * @param tableName - Nombre de la tabla en Supabase.
 * @param queryFilterLiteral - Filtro de búsqueda codificado.
 * @param cloudUrl - Endpoint REST de Supabase.
 * @param cloudKey - Llave de servicio institucional.
 * @param correlationIdentifierFallback - UUID v4 opcional de trazabilidad distribuida.
 * @returns {Promise<TRecordType | null>} El registro hallado o `null` si no existe.
 */
export const FetchSingleLedgerRecord = async <TRecordType>(
  tableName: string,
  queryFilterLiteral: string,
  cloudUrl: string,
  cloudKey: string,
  correlationIdentifierFallback?: string,
): Promise<TRecordType | null> => {
  const correlationIdentifier: CorrelationIdentifier = ResolveCorrelationIdentifier(
    correlationIdentifierFallback,
  );
  const normalizedBaseUrlLiteral = cloudUrl.trim().replace(/\/+$/, '');
  const timeoutSignal = createMessagingTimeoutSignalAction(
    SINGLE_RECORD_TIMEOUT_IN_MILLISECONDS_QUANTITY,
  );

  try {
    const outgoingResponse = await fetch(
      `${normalizedBaseUrlLiteral}/rest/v1/${tableName}?${queryFilterLiteral}&limit=1`,
      {
        method: 'GET',
        headers: {
          apikey: cloudKey,
          Authorization: `Bearer ${cloudKey}`,
          Accept: 'application/json',
          'X-Floripa-Correlation-ID': correlationIdentifier,
        },
        ...(timeoutSignal !== undefined && { signal: timeoutSignal }),
      },
    );

    if (!outgoingResponse.ok) {
      throw new InternalSystemException('FALLO_LECTURA_PUNTUAL_LEDGER', {
        targetTable: tableName,
        httpStatus: outgoingResponse.status,
        correlationIdentifier,
      });
    }

    const resultCollection = (await outgoingResponse.json()) as TRecordType[];
    return resultCollection[0] ?? null;
  } catch (caughtExecutionError: unknown) {
    if (caughtExecutionError instanceof InternalSystemException) {
      throw caughtExecutionError;
    }

    throw new InternalSystemException('FALLO_RED_LECTURA_PUNTUAL_LEDGER', {
      targetTable: tableName,
      originalErrorLiteral:
        caughtExecutionError instanceof Error
          ? caughtExecutionError.message
          : String(caughtExecutionError),
      correlationIdentifier,
    });
  }
};
