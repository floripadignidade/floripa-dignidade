/**
 * @file libs/engines/financial-ingestion-engine/src/lib/logic/orchestrators/PersistFinancialLedgerToCloud.ts
 * @section Financial Ingestion - Cloud Persistence Orchestrator
 * @description Orquestador encargado de coordinar el volcado de partidas presupuestarias
 * hacia la tabla `public.project_financial_ledger` en Supabase, resolviendo entorno
 * mediante `ValidateEnvironmentContract` y evitando reportes duplicados en cascada.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { ValidateEnvironmentContract } from '@floripa-dignidade/environment-validator';
import { GlobalBaseException, InternalSystemException } from '@floripa-dignidade/exceptions';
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
import type { IProjectFinancialRecord } from '../../schemas/ProjectFinancialLedger.schema';
import { MapFinancialRecordsToLedger } from '../atoms/MapFinancialRecordsToLedger';
import { TransmitFinancialBatch } from '../atoms/TransmitFinancialBatch';

const PERSISTENCE_ORCHESTRATOR_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'FINANCIAL_PERSISTENCE_ORCHESTRATOR',
);
const PERSISTENCE_TRACE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EXECUTE_LEDGER_PERSISTENCE_PIPELINE',
);
const PERSISTENCE_SUCCESS_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'FINANCIAL_INGESTION_NOMINAL_SUCCESS',
);
const PERSISTENCE_FAULT_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'FINANCIAL_PERSISTENCE_CRITICAL_FAULT',
);

const handleUnexpectedPersistenceFailureAction = (
  caughtExecutionError: unknown,
  affectedRecordsQuantity: number,
  correlationIdentifier: CorrelationIdentifier,
): InternalSystemException => {
  const errorDescriptionLiteral =
    caughtExecutionError instanceof Error
      ? caughtExecutionError.message
      : String(caughtExecutionError);

  const normalizedException = new InternalSystemException('FALLO_EN_PERSISTENCIA_FINANCIERA_SRE', {
    originalErrorLiteral: errorDescriptionLiteral,
    correlationIdentifier,
  });

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'CRITICAL',
    moduleIdentifierLiteral: PERSISTENCE_ORCHESTRATOR_IDENTIFIER,
    operationCodeLiteral: PERSISTENCE_FAULT_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral: 'Fallo crítico en la orquestación de persistencia financiera.',
    semanticIntentTag: 'INFRASTRUCTURE_COLLAPSE',
    contextMetadataSnapshot: Object.freeze({
      errorTraceLiteral: errorDescriptionLiteral,
      affectedRecordsQuantity,
      operationalErrorCodeLiteral: normalizedException.operationalErrorCodeLiteral,
    }),
  });

  ReportForensicException(normalizedException, correlationIdentifier);
  return normalizedException;
};

/**
 * Ejecuta la transacción íntegra de volcado financiero hacia `public.project_financial_ledger`.
 *
 * @param financialRecordsCollection - Lista de registros purificados (Inmutable).
 * @param correlationIdentifierFallback - Identificador UUID v4 opcional para trazabilidad forense.
 * @returns {Promise<void>} Operación resuelta al completar la persistencia en la nube.
 * @throws {GlobalBaseException} Si la validación de entorno o la transmisión cloud fallan.
 */
export const PersistFinancialLedgerToCloud = async (
  financialRecordsCollection: readonly IProjectFinancialRecord[],
  correlationIdentifierFallback?: string,
): Promise<void> => {
  const correlationIdentifier: CorrelationIdentifier = ResolveCorrelationIdentifier(
    correlationIdentifierFallback,
  );

  return await TraceExecutionTime(
    PERSISTENCE_ORCHESTRATOR_IDENTIFIER,
    PERSISTENCE_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<void> => {
      try {
        const { SUPABASE_URL: cloudUrlLiteral, SUPABASE_SERVICE_ROLE_KEY: cloudSecurityKeySecret } =
          await ValidateEnvironmentContract(correlationIdentifier);

        const ledgerPayloadCollection = MapFinancialRecordsToLedger(
          financialRecordsCollection,
          correlationIdentifier,
        );

        await TransmitFinancialBatch({
          cloudUrlLiteral,
          cloudSecurityKeySecret,
          ledgerPayloadCollection,
          correlationIdentifier,
        });

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: PERSISTENCE_ORCHESTRATOR_IDENTIFIER,
          operationCodeLiteral: PERSISTENCE_SUCCESS_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: 'Orquestación de persistencia financiera completada nominalmente.',
          semanticIntentTag: 'DATA_LAKE_SYNCHRONIZATION',
          contextMetadataSnapshot: Object.freeze({
            synchronizedRecordsQuantity: financialRecordsCollection.length,
            targetTableLiteral: FINANCIAL_PERSISTENCE_CONFIG.TARGET_DATABASE_TABLE_NAME_LITERAL,
          }),
        });
      } catch (caughtExecutionError: unknown) {
        if (caughtExecutionError instanceof GlobalBaseException) {
          throw caughtExecutionError;
        }

        throw handleUnexpectedPersistenceFailureAction(
          caughtExecutionError,
          financialRecordsCollection.length,
          correlationIdentifier,
        );
      }
    },
  );
};
