/**
 * @file libs/modules/territorial-engine/src/lib/logic/atomic/PersistTerritorialEntitiesToCloud.ts
 * @section Territorial Logic - Cloud Persistence Orchestrator
 * @description Orquestador encargado de validar variables de infraestructura vía
 * `ValidateEnvironmentContract`, mapear entidades territoriales a `territorial_master_data`
 * y ejecutar el upsert idempotente con trazabilidad SRE.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { ValidateEnvironmentContract } from '@floripa-dignidade/environment-validator';
import {
  GlobalBaseException,
  InternalSystemException,
  MapHttpErrorToException,
} from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ReportForensicException,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { ResolveTerritorialDictionary } from '../../i18n/ResolveTerritorialDictionary';
import type { ITerritorialEntity } from '../../schemas/TerritorialEntity.schema';
import { ExecuteTerritorialUpsertAction } from './ExecuteTerritorialUpsertAction';
import { MapTerritoryToCloudLedger } from './MapTerritoryToCloudLedger';

const PERSISTENCE_ENGINE_IDENTIFIER = ModuleIdentifierSchema.parse(
  'TERRITORIAL_PERSISTENCE_ENGINE',
);
const UPSERT_TRACE_OPERATION_CODE = OperationCodeSchema.parse(
  'UPSERT_TERRITORIAL_DATA_TRANSACTION',
);
const SYNC_NOMINAL_OPERATION_CODE = OperationCodeSchema.parse('TERRITORIAL_SYNC_NOMINAL');
const PERSISTENCE_FAULT_OPERATION_CODE = OperationCodeSchema.parse(
  'TERRITORIAL_CLOUD_PERSISTENCE_FAULT',
);

const normalizePersistenceExceptionAction = (
  caughtExecutionError: unknown,
  affectedRecordsQuantity: number,
  correlationIdentifier: CorrelationIdentifier,
): GlobalBaseException => {
  if (caughtExecutionError instanceof GlobalBaseException) {
    return caughtExecutionError;
  }

  const isTimeoutBoolean =
    caughtExecutionError instanceof Error &&
    (caughtExecutionError.name === 'TimeoutError' || caughtExecutionError.name === 'AbortError');

  if (isTimeoutBoolean) {
    return MapHttpErrorToException(504, 'TERRITORIAL_PERSISTENCE_TIMEOUT', {
      affectedRecordsQuantity,
      correlationIdentifier,
    });
  }

  const originalErrorLiteral =
    caughtExecutionError instanceof Error
      ? caughtExecutionError.message
      : String(caughtExecutionError);

  return new InternalSystemException('FALLO_EN_PERSISTENCIA_TERRITORIAL_SRE', {
    originalErrorLiteral,
    correlationIdentifier,
    affectedRecordsQuantity,
  });
};

/**
 * Persiste una colección de entidades territoriales en `public.territorial_master_data`.
 *
 * @param territorialEntitiesCollection - Lista de entidades validadas y normalizadas.
 * @param correlationIdentifierFallback - Identificador UUID v4 opcional de trazabilidad.
 * @param localeIdentifier - Código BCP 47 opcional para mensajes localizados.
 */
export const PersistTerritorialEntitiesToCloud = async (
  territorialEntitiesCollection: readonly ITerritorialEntity[],
  correlationIdentifierFallback?: string,
  localeIdentifier?: string,
): Promise<void> => {
  if (territorialEntitiesCollection.length === 0) {
    return;
  }

  const correlationIdentifier: CorrelationIdentifier = ResolveCorrelationIdentifier(
    correlationIdentifierFallback,
  );
  const dictionarySnapshot = ResolveTerritorialDictionary(localeIdentifier);

  return await TraceExecutionTime(
    PERSISTENCE_ENGINE_IDENTIFIER,
    UPSERT_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<void> => {
      try {
        const {
          SUPABASE_URL: rawCloudProviderUrlLiteral,
          SUPABASE_SERVICE_ROLE_KEY: cloudSecurityKeySecret,
        } = await ValidateEnvironmentContract(correlationIdentifier);

        const cloudPersistencePayloadCollection = territorialEntitiesCollection.map(
          (entitySnapshot) => MapTerritoryToCloudLedger(entitySnapshot),
        );

        await ExecuteTerritorialUpsertAction(
          rawCloudProviderUrlLiteral,
          cloudSecurityKeySecret,
          cloudPersistencePayloadCollection,
          correlationIdentifier,
        );

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: PERSISTENCE_ENGINE_IDENTIFIER,
          operationCodeLiteral: SYNC_NOMINAL_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: dictionarySnapshot.logs.SYNC_NOMINAL,
          semanticIntentTag: 'TERRITORIAL_CLOUD_SYNC_SUCCESS',
          contextMetadataSnapshot: Object.freeze({
            synchronizedRecordsQuantity: territorialEntitiesCollection.length,
          }),
        });
      } catch (caughtExecutionError: unknown) {
        const normalizedException = normalizePersistenceExceptionAction(
          caughtExecutionError,
          territorialEntitiesCollection.length,
          correlationIdentifier,
        );
        const isClientFaultBoolean = normalizedException.httpStatusCodeNumeric < 500;

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: isClientFaultBoolean ? 'WARNING' : 'CRITICAL',
          moduleIdentifierLiteral: PERSISTENCE_ENGINE_IDENTIFIER,
          operationCodeLiteral: PERSISTENCE_FAULT_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: dictionarySnapshot.errors.PERSISTENCE_FAULT,
          semanticIntentTag: 'INFRASTRUCTURE_IO_FAULT',
          contextMetadataSnapshot: Object.freeze({
            httpStatusCodeNumeric: normalizedException.httpStatusCodeNumeric,
            operationalErrorCodeLiteral: normalizedException.operationalErrorCodeLiteral,
            affectedRecordsQuantity: territorialEntitiesCollection.length,
          }),
        });

        ReportForensicException(normalizedException, correlationIdentifier);
        throw normalizedException;
      }
    },
  );
};
