/**
 * @file libs/engines/financial-ingestion-engine/src/lib/logic/atoms/MapFinancialRecordsToLedger.ts
 * @section Financial Ingestion - Ledger Data Mapper Orchestrator
 * @description Átomo encargado de transformar una colección de registros financieros
 * al esquema físico de persistencia. Orquesta el mapeo individual, sella la
 * inmutabilidad del lote y emite trazabilidad SRE conforme a `TelemetrySignalSchema`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad y Precisión).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

import type { IProjectFinancialRecord } from '../../schemas/ProjectFinancialLedger.schema';
import {
  type IFinancialLedgerRow,
  MapProjectFinancialRecordToLedgerRow,
} from './MapProjectFinancialRecordToLedgerRow';

export type { IFinancialLedgerRow };

const MAPPER_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'FINANCIAL_LEDGER_MAPPER_ATOM',
);

const MAPPING_NOMINAL_OPERATION_CODE: OperationCode =
  OperationCodeSchema.parse('DATA_MAPPING_NOMINAL');

/**
 * Transforma una colección de registros validados en un snapshot inmutable para PostgREST.
 *
 * @param financialRecordsCollection - Lista de registros validados (Inmutable).
 * @param correlationIdentifierFallback - Identificador UUID v4 opcional para trazabilidad forense.
 * @returns {readonly IFinancialLedgerRow[]} Colección mapeada bajo el estándar físico PostgREST.
 */
export const MapFinancialRecordsToLedger = (
  financialRecordsCollection: readonly IProjectFinancialRecord[],
  correlationIdentifierFallback?: string,
): readonly IFinancialLedgerRow[] => {
  if (financialRecordsCollection.length === 0) {
    return Object.freeze([]);
  }

  const correlationIdentifier: CorrelationIdentifier = ResolveCorrelationIdentifier(
    correlationIdentifierFallback,
  );
  const currentIngestionTimestampISO = new Date().toISOString();
  const executionStartTimestampNumeric = globalThis.performance.now();

  const mappedLedgerRowsCollection: IFinancialLedgerRow[] = financialRecordsCollection.map(
    (recordSnapshot) =>
      MapProjectFinancialRecordToLedgerRow(
        recordSnapshot,
        currentIngestionTimestampISO,
        correlationIdentifier,
      ),
  );

  const executionLatencyInMillisecondsQuantity = Math.max(
    0,
    globalThis.performance.now() - executionStartTimestampNumeric,
  );

  void EmitTelemetrySignal({
    occurrenceTimestampISO: currentIngestionTimestampISO,
    severityLevelLiteral: 'INFO',
    moduleIdentifierLiteral: MAPPER_MODULE_IDENTIFIER,
    operationCodeLiteral: MAPPING_NOMINAL_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral:
      'Transformación de registros financieros a esquema de Ledger finalizada.',
    semanticIntentTag: 'FINANCIAL_DATA_MAPPING',
    executionLatencyInMillisecondsQuantity,
    contextMetadataSnapshot: Object.freeze({
      processedRecordsQuantity: financialRecordsCollection.length,
      timestampISO: currentIngestionTimestampISO,
    }),
  });

  return Object.freeze(mappedLedgerRowsCollection);
};
