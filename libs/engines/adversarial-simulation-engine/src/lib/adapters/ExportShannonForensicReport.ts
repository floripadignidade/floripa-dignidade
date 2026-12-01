/**
 * @file libs/engines/adversarial-simulation-engine/src/lib/adapters/ExportShannonForensicReport.ts
 * @section Adversarial Adapters - Shannon AI Forensic Exporter (Orchestrator)
 * @description Orquestador de salida encargado de validar parámetros, transformar
 * reportes forenses al formato semántico de Shannon AI y persistirlos en disco
 * bajo medición `TraceExecutionTime` y telemetría SRE conforme a `TelemetrySignalSchema`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad y Seguridad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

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
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import type { IForensicAuditReport } from '../schemas/ForensicAuditReport.schema';
import { MapReportToShannonPayload } from './atomic/MapReportToShannonPayload';
import { PersistForensicReportToDisk } from './atomic/PersistForensicReportToDisk';

const SHANNON_ADAPTER_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'SHANNON_AI_EXPORT_ADAPTER',
);
const ORCHESTRATE_EXPORT_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'ORCHESTRATE_SHANNON_REPORT_EXPORT',
);
const EXPORT_SUCCESS_OPERATION_CODE: OperationCode =
  OperationCodeSchema.parse('REPORT_EXPORT_SUCCESS');
const EXPORT_FAILURE_OPERATION_CODE: OperationCode =
  OperationCodeSchema.parse('REPORT_EXPORT_FAILED');

const handleExportFailureAction = (
  caughtExecutionError: unknown,
  targetDirectoryPathLiteral: string,
  correlationIdentifier: CorrelationIdentifier,
): GlobalBaseException => {
  const errorDescriptionLiteral =
    caughtExecutionError instanceof Error
      ? caughtExecutionError.message
      : String(caughtExecutionError);

  const normalizedException =
    caughtExecutionError instanceof GlobalBaseException
      ? caughtExecutionError
      : new InternalSystemException('SHANNON_REPORT_EXPORT_FAILURE', {
          originalErrorLiteral: errorDescriptionLiteral,
          targetDirectoryPathLiteral,
          correlationIdentifier,
        });

  ReportForensicException(normalizedException, correlationIdentifier);

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'CRITICAL',
    moduleIdentifierLiteral: SHANNON_ADAPTER_MODULE_IDENTIFIER,
    operationCodeLiteral: EXPORT_FAILURE_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral: `Fallo al exportar reporte forense para Shannon AI: ${errorDescriptionLiteral}`,
    semanticIntentTag: 'ADVERSARIAL_REPORT_EXPORT_FAULT',
    contextMetadataSnapshot: Object.freeze({
      targetDirectoryPathLiteral,
      operationalErrorCodeLiteral: normalizedException.operationalErrorCodeLiteral,
    }),
  });

  return normalizedException;
};

/**
 * Ejecuta el flujo integral de transformación y persistencia forense para Shannon AI.
 *
 * @param forensicReportSnapshot - Snapshot inmutable consolidado de la auditoría adversaria.
 * @param targetOutputDirectoryLiteral - Ruta de directorio destino para persistir el artefacto JSON.
 * @param correlationIdentifierFallback - Identificador UUID v4 opcional de trazabilidad distribuida.
 */
export const ExportShannonForensicReport = async (
  forensicReportSnapshot: IForensicAuditReport,
  targetOutputDirectoryLiteral: string,
  correlationIdentifierFallback?: string,
): Promise<void> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);
  const trimmedOutputDirectoryLiteral = targetOutputDirectoryLiteral.trim();

  if (trimmedOutputDirectoryLiteral.length === 0) {
    const validationException = new ValidationException('SHANNON_EXPORT_DIRECTORY_REQUIRED', {
      correlationIdentifier,
    });
    ReportForensicException(validationException, correlationIdentifier);
    throw validationException;
  }

  return await TraceExecutionTime(
    SHANNON_ADAPTER_MODULE_IDENTIFIER,
    ORCHESTRATE_EXPORT_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<void> => {
      try {
        const enrichedReportPayloadSnapshot = MapReportToShannonPayload(forensicReportSnapshot);
        const targetFileNameLiteral = `shannon-report-${forensicReportSnapshot.reportIdentifier}.json`;
        const persistedFilePathLiteral = await PersistForensicReportToDisk(
          trimmedOutputDirectoryLiteral,
          targetFileNameLiteral,
          enrichedReportPayloadSnapshot,
        );
        const detectedVulnerabilitiesCountQuantity =
          forensicReportSnapshot.detectedVulnerabilitiesCollection.length;

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: SHANNON_ADAPTER_MODULE_IDENTIFIER,
          operationCodeLiteral: EXPORT_SUCCESS_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: 'Evidencia adversaria persistida para análisis de Shannon AI.',
          semanticIntentTag: 'ADVERSARIAL_REPORT_EXPORTED',
          contextMetadataSnapshot: Object.freeze({
            persistedPathLiteral: persistedFilePathLiteral,
            reportIdentifier: forensicReportSnapshot.reportIdentifier,
            detectedVulnerabilitiesCountQuantity,
            hasDetectedVulnerabilitiesBoolean: detectedVulnerabilitiesCountQuantity > 0,
          }),
        });
      } catch (caughtExecutionError: unknown) {
        throw handleExportFailureAction(
          caughtExecutionError,
          trimmedOutputDirectoryLiteral,
          correlationIdentifier,
        );
      }
    },
  );
};
