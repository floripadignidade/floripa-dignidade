/**
 * @file libs/engines/adversarial-simulation-engine/src/lib/orchestrators/ExecuteSecurityAuditPipeline.ts
 * @section Adversarial Orchestrators - Security Audit Pipeline (Master)
 * @description Orquestador maestro encargado de coordinar el ciclo completo de
 * simulación adversaria en memoria. Valida la ruta de salida al inicio, ejecuta
 * fuzzing paralelo sobre esquemas escalares y `ZodObject`, exporta el reporte
 * Shannon AI y emite el dictamen SRE reprobando `CRITICAL_COLLAPSE` y `HIGH_RISK`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { ZodTypeAny } from 'zod';

import {
  GlobalBaseException,
  InternalSystemException,
  ValidationException,
} from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ReportForensicException,
  ResolveCorrelationIdentifier,
  type SeverityLevel,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { ExportShannonForensicReport } from '../adapters/ExportShannonForensicReport';
import { LoadAdversarialArsenal } from '../generators/atomic/LoadAdversarialArsenal';
import { AdversarialSimulationI18nSchema } from '../i18n/AdversarialSimulationI18n.schema';
import defaultDictionarySnapshot from '../i18n/pt-BR.json';
import type { IAdversarialVulnerability } from '../schemas/AdversarialVulnerability.schema';
import type { IForensicAuditReport } from '../schemas/ForensicAuditReport.schema';
import { ExecuteAdversarialFuzzing } from '../simulators/ExecuteAdversarialFuzzing';
import { ConsolidateForensicReport } from './atomic/ConsolidateForensicReport';
import { EvaluateAuditIntegrityVerdict } from './atomic/EvaluateAuditIntegrityVerdict';

const PIPELINE_ORCHESTRATOR_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'ADVERSARIAL_PIPELINE_ORCHESTRATOR',
);
const PIPELINE_TRACE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EXECUTE_FULL_ADVERSARIAL_AUDIT_SESSION',
);
const SESSION_STARTED_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'ADVERSARIAL_SESSION_STARTED',
);
const SESSION_COMPLETED_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'ADVERSARIAL_SESSION_COMPLETED',
);
const PIPELINE_FAULT_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'ADVERSARIAL_PIPELINE_CRITICAL_FAULT',
);
const DEFAULT_DICTIONARY_LOGS =
  AdversarialSimulationI18nSchema.parse(defaultDictionarySnapshot).logs;

/**
 * Contrato de inyección de dependencia para esquemas Zod sujetos a auditoría adversaria.
 */
export interface ITargetSchemaDefinition {
  readonly apparatusNameLiteral: string;
  readonly schemaInstance: ZodTypeAny;
}

/** @deprecated Utilizar `ITargetSchemaDefinition`. */
export type ITargetAduanaDefinition = ITargetSchemaDefinition;

const emitPipelineSignalAction = (
  severityLevelLiteral: SeverityLevel,
  operationCodeLiteral: OperationCode,
  correlationIdentifier: CorrelationIdentifier,
  messageContentLiteral: string,
  semanticIntentTag: string,
  contextMetadataSnapshot: Readonly<Record<string, unknown>>,
): void => {
  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral,
    moduleIdentifierLiteral: PIPELINE_ORCHESTRATOR_IDENTIFIER,
    operationCodeLiteral,
    correlationIdentifier,
    messageContentLiteral,
    semanticIntentTag,
    contextMetadataSnapshot: Object.freeze({ ...contextMetadataSnapshot }),
  });
};

const handlePipelineFailureAction = (
  caughtExecutionError: unknown,
  targetDefinitionsCollection: readonly ITargetSchemaDefinition[],
  correlationIdentifier: CorrelationIdentifier,
): GlobalBaseException => {
  if (caughtExecutionError instanceof GlobalBaseException) {
    return caughtExecutionError;
  }

  const errorDescriptionLiteral =
    caughtExecutionError instanceof Error
      ? caughtExecutionError.message
      : String(caughtExecutionError);

  const normalizedException = new InternalSystemException(
    'FALLO_EN_PIPELINE_DE_SIMULACION_ADVERSARIA',
    { originalErrorLiteral: errorDescriptionLiteral, correlationIdentifier },
  );

  emitPipelineSignalAction(
    'CRITICAL',
    PIPELINE_FAULT_OPERATION_CODE,
    correlationIdentifier,
    `Fallo catastrófico en la sesión de auditoría: ${errorDescriptionLiteral}`,
    'ADVERSARIAL_AUDIT_PIPELINE_FAULT',
    {
      attemptedTargetsQuantity: targetDefinitionsCollection.length,
      operationalErrorCodeLiteral: normalizedException.operationalErrorCodeLiteral,
    },
  );

  ReportForensicException(normalizedException, correlationIdentifier);
  return normalizedException;
};

/**
 * Ejecuta la matriz de pruebas adversarias en paralelo contra los esquemas suministrados.
 *
 * @param targetDefinitionsCollection - Colección de esquemas Zod a auditar.
 * @param outputDirectoryLiteral - Ruta de salida para el reporte Shannon AI.
 * @param correlationIdentifierFallback - Identificador UUID v4 opcional de trazabilidad.
 * @returns {Promise<IForensicAuditReport>} Reporte consolidado, validado e inmutable.
 * @throws {ValidationException} Si la ruta de salida está vacía.
 */
export const ExecuteSecurityAuditPipeline = async (
  targetDefinitionsCollection: readonly ITargetSchemaDefinition[],
  outputDirectoryLiteral: string,
  correlationIdentifierFallback?: string,
): Promise<IForensicAuditReport> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);
  const trimmedOutputDirectoryLiteral = outputDirectoryLiteral.trim();

  if (trimmedOutputDirectoryLiteral.length === 0) {
    const validationException = new ValidationException('SHANNON_EXPORT_DIRECTORY_REQUIRED', {
      correlationIdentifier,
    });
    ReportForensicException(validationException, correlationIdentifier);
    throw validationException;
  }

  return await TraceExecutionTime(
    PIPELINE_ORCHESTRATOR_IDENTIFIER,
    PIPELINE_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<IForensicAuditReport> => {
      const executionStartTimestampNumeric = globalThis.performance.now();
      emitPipelineSignalAction(
        'INFO',
        SESSION_STARTED_OPERATION_CODE,
        correlationIdentifier,
        DEFAULT_DICTIONARY_LOGS.SIMULATION_STARTED.replace(
          '{target}',
          `${targetDefinitionsCollection.length} schemas`,
        ),
        'ADVERSARIAL_AUDIT_STARTED',
        { targetCountQuantity: targetDefinitionsCollection.length },
      );

      try {
        const adversarialWeaponsCollection = LoadAdversarialArsenal();
        const resultsByTargetCollection = await Promise.all(
          targetDefinitionsCollection.map((targetDefinition) =>
            ExecuteAdversarialFuzzing({
              targetApparatusIdentifierLiteral: targetDefinition.apparatusNameLiteral,
              targetSchemaInstance: targetDefinition.schemaInstance,
              adversarialWeaponsCollection,
              correlationIdentifier,
            }),
          ),
        );

        const globalVulnerabilitiesCollection: IAdversarialVulnerability[] =
          resultsByTargetCollection.flat();
        const finalForensicReportSnapshot = ConsolidateForensicReport({
          vulnerabilitiesCollection: globalVulnerabilitiesCollection,
          totalSimulationsExecutedQuantity:
            targetDefinitionsCollection.length * adversarialWeaponsCollection.length,
          startTimestampNumeric: executionStartTimestampNumeric,
          endTimestampNumeric: globalThis.performance.now(),
        });

        await ExportShannonForensicReport(
          finalForensicReportSnapshot,
          trimmedOutputDirectoryLiteral,
          correlationIdentifier,
        );
        EvaluateAuditIntegrityVerdict(finalForensicReportSnapshot, correlationIdentifier);

        const isSystemCompromisedBoolean = globalVulnerabilitiesCollection.some(
          (vulnerabilitySnapshot) =>
            vulnerabilitySnapshot.threatSeverityLevel === 'CRITICAL_COLLAPSE' ||
            vulnerabilitySnapshot.threatSeverityLevel === 'HIGH_RISK',
        );

        emitPipelineSignalAction(
          'INFO',
          SESSION_COMPLETED_OPERATION_CODE,
          correlationIdentifier,
          DEFAULT_DICTIONARY_LOGS.SIMULATION_COMPLETED.replace(
            '{quantity}',
            String(finalForensicReportSnapshot.totalSimulationsExecutedQuantity),
          ),
          'ADVERSARIAL_AUDIT_COMPLETED',
          {
            breachCountQuantity: globalVulnerabilitiesCollection.length,
            isSystemCompromisedBoolean,
          },
        );

        return finalForensicReportSnapshot;
      } catch (caughtExecutionError: unknown) {
        throw handlePipelineFailureAction(
          caughtExecutionError,
          targetDefinitionsCollection,
          correlationIdentifier,
        );
      }
    },
  );
};
