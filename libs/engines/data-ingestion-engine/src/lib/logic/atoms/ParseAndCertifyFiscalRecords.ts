/**
 * @file libs/engines/data-ingestion-engine/src/lib/logic/atoms/ParseAndCertifyFiscalRecords.ts
 * @section Data Ingestion - Fiscal Records Certification Engine (Atom)
 * @description Átomo puro encargado de certificar individualmente cada partida
 * presupuestaria contra el contrato SSOT 'PublicExpenditureSchema', descartando
 * registros corruptos y emitiendo señales telemétricas de advertencia.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad y Precisión).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { type IPublicExpenditure, PublicExpenditureSchema } from '@floripa-dignidade/contracts';
import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

const CERTIFIER_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('FISCAL_RECORDS_CERTIFIER_ATOM');
const DROPPED_RECORD_OPERATION_CODE = OperationCodeSchema.parse('CORRUPTED_FISCAL_RECORD_DROPPED');

/**
 * Certifica individualmente una colección cruda de registros fiscales contra el contrato SSOT.
 *
 * @param rawFiscalRecordsCollectionSnapshot - Matriz de datos no verificados.
 * @param correlationIdentifier - Identificador de correlación para trazabilidad.
 * @returns {IPublicExpenditure[]} Lista pura de gastos certificados.
 */
export const ParseAndCertifyFiscalRecords = (
  rawFiscalRecordsCollectionSnapshot: readonly unknown[],
  correlationIdentifier: string,
): IPublicExpenditure[] => {
  const resolvedCorrelationIdentifier = ResolveCorrelationIdentifier(correlationIdentifier);
  const validatedExpendituresCollection: IPublicExpenditure[] = [];

  for (const rawFiscalRecordSnapshot of rawFiscalRecordsCollectionSnapshot) {
    const recordValidationResultSnapshot =
      PublicExpenditureSchema.safeParse(rawFiscalRecordSnapshot);

    if (!recordValidationResultSnapshot.success) {
      void EmitTelemetrySignal({
        occurrenceTimestampISO: new Date().toISOString(),
        severityLevelLiteral: 'WARNING',
        moduleIdentifierLiteral: CERTIFIER_MODULE_IDENTIFIER,
        operationCodeLiteral: DROPPED_RECORD_OPERATION_CODE,
        correlationIdentifier: resolvedCorrelationIdentifier,
        messageContentLiteral:
          'Registro fiscal descartado por no cumplir el contrato institucional de gasto público.',
        semanticIntentTag: 'FISCAL_RECORD_VALIDATION_WARNING',
        contextMetadataSnapshot: Object.freeze({
          issuesCollection: recordValidationResultSnapshot.error.flatten(),
        }),
      });
      continue;
    }

    validatedExpendituresCollection.push(recordValidationResultSnapshot.data);
  }

  return validatedExpendituresCollection;
};
