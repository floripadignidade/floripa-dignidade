/**
 * @file libs/modules/territorial-engine/src/lib/logic/SyncFlorianopolisTerritorialData.ts
 * @section Territorial Logic - Florianópolis Synchronization Orchestrator (Master)
 * @description Orquestador principal encargado de actualizar la base maestra territorial
 * (`public.territorial_master_data`), coordinando captura IBGE, normalización por lotes,
 * persistencia idempotente y preservación de `GlobalBaseException` sin reportes duplicados.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 (Confiabilidad y Resiliencia).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { GlobalBaseException, InternalSystemException } from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ReportForensicException,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { ResolveTerritorialDictionary } from '../i18n/ResolveTerritorialDictionary';
import {
  TerritorialTechnicalIdentifierSchema,
  type TTerritorialTechnicalIdentifier,
} from '../schemas/TerritorialEntity.schema';
import { FetchIbgeDistricts } from './atomic/FetchIbgeDistricts';
import { PersistTerritorialEntitiesToCloud } from './atomic/PersistTerritorialEntitiesToCloud';
import { ProcessTerritorialBatch } from './atomic/ProcessTerritorialBatch';

const ORCHESTRATOR_IDENTIFIER = ModuleIdentifierSchema.parse('TERRITORIAL_SYNC_ORCHESTRATOR');
const SYNC_TRACE_OPERATION_CODE = OperationCodeSchema.parse(
  'EXECUTE_FULL_TERRITORIAL_SYNC_PIPELINE',
);
const SYNC_NOMINAL_OPERATION_CODE = OperationCodeSchema.parse('SYNC_NOMINAL_SUCCESS');
const SYNC_PARTIAL_OPERATION_CODE = OperationCodeSchema.parse('SYNC_PARTIALLY_COMPLETED');
const SYNC_COLLAPSE_OPERATION_CODE = OperationCodeSchema.parse(
  'TERRITORIAL_SYNC_PIPELINE_COLLAPSE',
);

const FLORIANOPOLIS_MUNICIPALITY_ID: TTerritorialTechnicalIdentifier =
  TerritorialTechnicalIdentifierSchema.parse('4205407');

const handleTerritorialSyncFailureAction = (
  caughtExecutionError: unknown,
  correlationIdentifier: CorrelationIdentifier,
): GlobalBaseException => {
  if (caughtExecutionError instanceof GlobalBaseException) {
    return caughtExecutionError;
  }

  const originalErrorLiteral =
    caughtExecutionError instanceof Error
      ? caughtExecutionError.message
      : 'UNKNOWN_ORCHESTRATION_FAULT';

  const systemException = new InternalSystemException(
    'COLAPSO_EN_PIPELINE_DE_SINCRONIZACION_TERRITORIAL',
    {
      originalErrorLiteral,
      correlationIdentifier,
    },
  );

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'CRITICAL',
    moduleIdentifierLiteral: ORCHESTRATOR_IDENTIFIER,
    operationCodeLiteral: SYNC_COLLAPSE_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral: 'Fallo no controlado en la orquestación de sincronización territorial.',
    semanticIntentTag: 'INFRASTRUCTURE_PIPELINE_FAULT',
    contextMetadataSnapshot: Object.freeze({
      originalErrorLiteral,
      operationalErrorCodeLiteral: systemException.operationalErrorCodeLiteral,
    }),
  });

  ReportForensicException(systemException, correlationIdentifier);
  return systemException;
};

/**
 * Ejecuta el ciclo completo de sincronización territorial para el municipio de Florianópolis.
 *
 * @param correlationIdentifierFallback - Identificador UUID v4 opcional de trazabilidad.
 * @param localeIdentifier - Código BCP 47 opcional para mensajes localizados.
 */
export const SyncFlorianopolisTerritorialData = async (
  correlationIdentifierFallback?: string,
  localeIdentifier?: string,
): Promise<void> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);
  const dictionarySnapshot = ResolveTerritorialDictionary(localeIdentifier);

  return await TraceExecutionTime(
    ORCHESTRATOR_IDENTIFIER,
    SYNC_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<void> => {
      try {
        const rawIbgeDistrictsCollection = await FetchIbgeDistricts(
          correlationIdentifier,
          localeIdentifier,
        );

        const { normalizedEntitiesCollection, failedRecordsCountQuantity } =
          ProcessTerritorialBatch(
            rawIbgeDistrictsCollection,
            FLORIANOPOLIS_MUNICIPALITY_ID,
            correlationIdentifier,
            localeIdentifier,
          );

        const hasDataToSyncBoolean = normalizedEntitiesCollection.length > 0;
        if (hasDataToSyncBoolean) {
          await PersistTerritorialEntitiesToCloud(
            normalizedEntitiesCollection,
            correlationIdentifier,
            localeIdentifier,
          );
        }

        const isPartiallySuccessfulBoolean = failedRecordsCountQuantity > 0;

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: isPartiallySuccessfulBoolean ? 'WARNING' : 'INFO',
          moduleIdentifierLiteral: ORCHESTRATOR_IDENTIFIER,
          operationCodeLiteral: isPartiallySuccessfulBoolean
            ? SYNC_PARTIAL_OPERATION_CODE
            : SYNC_NOMINAL_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: dictionarySnapshot.logs.SYNC_NOMINAL,
          semanticIntentTag: 'TERRITORIAL_DATA_SYNC_COMPLETE',
          contextMetadataSnapshot: Object.freeze({
            totalAttemptedQuantity: rawIbgeDistrictsCollection.length,
            successfulRecordsQuantity: normalizedEntitiesCollection.length,
            failedRecordsQuantity: failedRecordsCountQuantity,
            isPersistenceExecutedBoolean: hasDataToSyncBoolean,
          }),
        });
      } catch (caughtExecutionError: unknown) {
        throw handleTerritorialSyncFailureAction(caughtExecutionError, correlationIdentifier);
      }
    },
  );
};
