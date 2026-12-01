/**
 * @file libs/engines/financial-ingestion-engine/src/lib/logic/atoms/TransmitFinancialBatch.ts
 * @section Financial Ingestion - Cloud Batch Transmitter Atom
 * @description Átomo encargado de ejecutar la persistencia física idempotente (upsert
 * sobre clave natural) hacia Supabase PostgREST bajo timeout SRE y trazabilidad completa.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { GlobalBaseException, MapHttpErrorToException } from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ReportForensicException,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { FINANCIAL_PERSISTENCE_CONFIG } from '../../constants/FinancialPersistence.config';
import type { IFinancialLedgerRow } from './MapFinancialRecordsToLedger';

/**
 * @interface ITransmissionParameters
 * @description Contrato inmutable para la operación de transmisión masiva.
 */
export interface ITransmissionParameters {
  readonly cloudUrlLiteral: string;
  readonly cloudSecurityKeySecret: string;
  readonly ledgerPayloadCollection: readonly IFinancialLedgerRow[];
  readonly correlationIdentifier?: string;
}

const TRANSMITTER_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  FINANCIAL_PERSISTENCE_CONFIG.MODULE_IDENTIFIER,
);
const TRANSMISSION_TRACE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EXECUTE_CLOUD_LEDGER_TRANSMISSION',
);
const TRANSMISSION_SUCCESS_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'CLOUD_BATCH_TRANSMISSION_SUCCESS',
);
const TRANSMISSION_FAULT_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'CLOUD_BATCH_TRANSMISSION_FAULT',
);

const buildUpsertEndpointUrlAction = (cloudUrlLiteral: string): string => {
  const normalizedBaseUrlLiteral = cloudUrlLiteral.trim().replace(/\/+$/, '');
  const onConflictQueryLiteral = encodeURIComponent(
    FINANCIAL_PERSISTENCE_CONFIG.ON_CONFLICT_COLUMNS_LITERAL,
  );
  return `${normalizedBaseUrlLiteral}/rest/v1/${FINANCIAL_PERSISTENCE_CONFIG.TARGET_DATABASE_TABLE_NAME_LITERAL}?on_conflict=${onConflictQueryLiteral}`;
};

const normalizeBatchTransmissionErrorAction = (
  caughtExecutionError: unknown,
  correlationIdentifier: CorrelationIdentifier,
): GlobalBaseException => {
  if (caughtExecutionError instanceof GlobalBaseException) {
    return caughtExecutionError;
  }

  const isTimeoutErrorBoolean =
    caughtExecutionError instanceof Error &&
    (caughtExecutionError.name === 'TimeoutError' || caughtExecutionError.name === 'AbortError');
  const errorDescriptionLiteral =
    caughtExecutionError instanceof Error
      ? caughtExecutionError.message
      : String(caughtExecutionError);

  return MapHttpErrorToException(
    isTimeoutErrorBoolean ? 504 : 500,
    isTimeoutErrorBoolean ? 'LEDGER_PERSISTENCE_TIMEOUT' : 'FALLO_FISICO_TRANSMISION_LEDGER',
    Object.freeze({
      originalErrorLiteral: errorDescriptionLiteral,
      targetTableLiteral: FINANCIAL_PERSISTENCE_CONFIG.TARGET_DATABASE_TABLE_NAME_LITERAL,
      correlationIdentifier,
    }),
  );
};

const dispatchBatchUpsertAction = async (
  parameters: ITransmissionParameters,
  correlationIdentifier: CorrelationIdentifier,
): Promise<void> => {
  const targetEndpointLiteral = buildUpsertEndpointUrlAction(parameters.cloudUrlLiteral);
  const networkResponse = await fetch(targetEndpointLiteral, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: parameters.cloudSecurityKeySecret,
      Authorization: `Bearer ${parameters.cloudSecurityKeySecret}`,
      Prefer: 'return=minimal, resolution=merge-duplicates',
      'X-Floripa-Correlation-ID': correlationIdentifier,
    },
    body: JSON.stringify(parameters.ledgerPayloadCollection),
    signal: AbortSignal.timeout(
      FINANCIAL_PERSISTENCE_CONFIG.NETWORK_TRANSMISSION_TIMEOUT_MILLISECONDS_QUANTITY,
    ),
  });

  if (!networkResponse.ok) {
    throw MapHttpErrorToException(
      networkResponse.status,
      'LEDGER_PERSISTENCE_REJECTED',
      Object.freeze({
        httpStatusNumeric: networkResponse.status,
        targetTable: FINANCIAL_PERSISTENCE_CONFIG.TARGET_DATABASE_TABLE_NAME_LITERAL,
        correlationIdentifier,
      }),
    );
  }
};

/**
 * Ejecuta el despacho físico idempotente de lotes financieros hacia Supabase PostgREST.
 *
 * @param parameters - Configuración de conexión, clave y carga útil mapeada.
 * @returns {Promise<void>} Promesa resuelta al completar la persistencia.
 * @throws {GlobalBaseException} Si la API remota rechaza el lote o excede el timeout.
 */
export const TransmitFinancialBatch = async (
  parameters: ITransmissionParameters,
): Promise<void> => {
  const correlationIdentifier: CorrelationIdentifier = ResolveCorrelationIdentifier(
    parameters.correlationIdentifier,
  );
  if (parameters.ledgerPayloadCollection.length === 0) {
    return;
  }

  return await TraceExecutionTime(
    TRANSMITTER_MODULE_IDENTIFIER,
    TRANSMISSION_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<void> => {
      try {
        await dispatchBatchUpsertAction(parameters, correlationIdentifier);

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: TRANSMITTER_MODULE_IDENTIFIER,
          operationCodeLiteral: TRANSMISSION_SUCCESS_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: 'Lote financiero transmitido al Ledger en Supabase.',
          semanticIntentTag: 'DATA_LAKE_INGESTION',
          contextMetadataSnapshot: Object.freeze({
            recordsQuantity: parameters.ledgerPayloadCollection.length,
            targetTable: FINANCIAL_PERSISTENCE_CONFIG.TARGET_DATABASE_TABLE_NAME_LITERAL,
          }),
        });
      } catch (caughtExecutionError: unknown) {
        const normalizedException = normalizeBatchTransmissionErrorAction(
          caughtExecutionError,
          correlationIdentifier,
        );

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'CRITICAL',
          moduleIdentifierLiteral: TRANSMITTER_MODULE_IDENTIFIER,
          operationCodeLiteral: TRANSMISSION_FAULT_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: 'Fallo crítico en el enlace físico con el Ledger financiero.',
          semanticIntentTag: 'INFRASTRUCTURE_IO_FAULT',
          contextMetadataSnapshot: Object.freeze({
            errorTraceLiteral: normalizedException.message,
            httpStatusCodeNumeric: normalizedException.httpStatusCodeNumeric,
            operationalErrorCodeLiteral: normalizedException.operationalErrorCodeLiteral,
            attemptedRecordsQuantity: parameters.ledgerPayloadCollection.length,
          }),
        });

        ReportForensicException(normalizedException, correlationIdentifier);
        throw normalizedException;
      }
    },
  );
};
