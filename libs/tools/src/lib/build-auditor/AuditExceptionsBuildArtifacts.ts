// libs/tools/src/lib/build-auditor/AuditExceptionsBuildArtifacts.ts

/**
 * @file libs/tools/src/lib/build-auditor/AuditExceptionsBuildArtifacts.ts
 * @section Tools Logic - Exceptions Build Auditor (Master Orchestrator)
 * @description Escanea físicamente los directorios de salida para validar la
 * integridad de los artefactos generados por TSC y SWC, certifica el reporte
 * contra `BuildAuditReportSchema`, mide ejecución con `TraceExecutionTime` y
 * emite señales SRE conformes a `TelemetrySignalSchema`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { promises as filesystemPromises } from 'node:fs';
import { basename, dirname, join } from 'node:path';

import { InternalSystemException } from '@floripa-dignidade/exceptions';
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

import { ResolveWorkspaceRootDirectory } from '../i18n-builder/constants/ResolveWorkspaceRootDirectory';
import {
  BuildAuditReportSchema,
  type IBuildArtifact,
  type IBuildAuditReport,
} from './schemas/BuildAuditReport.schema';

const BUILD_AUDITOR_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'EXCEPTIONS_BUILD_AUDITOR',
);

const AUDIT_TRACE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EXECUTE_PHYSICAL_ARTIFACT_AUDIT',
);

const PATH_UNREACHABLE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'PHYSICAL_PATH_UNREACHABLE',
);

const AUDIT_COMPLETED_OPERATION_CODE: OperationCode =
  OperationCodeSchema.parse('BUILD_AUDIT_COMPLETED');

interface IAuditTargetSpecification {
  readonly pathLiteral: string;
  readonly artifactCategoryLabelLiteral: IBuildArtifact['artifactTypeLiteral'];
}

const scanAuditTargetDirectoryAction = async (
  auditTarget: IAuditTargetSpecification,
  correlationIdentifier: CorrelationIdentifier,
): Promise<readonly IBuildArtifact[]> => {
  try {
    const directoryEntriesCollection = await filesystemPromises.readdir(auditTarget.pathLiteral, {
      withFileTypes: true,
    });

    const discoveredArtifactsCollection: IBuildArtifact[] = [];

    for (const entrySnapshot of directoryEntriesCollection) {
      if (!entrySnapshot.isFile()) {
        continue;
      }

      const fileAbsolutePathLiteral = join(auditTarget.pathLiteral, entrySnapshot.name);
      const fileStatusMetadata = await filesystemPromises.stat(fileAbsolutePathLiteral);

      discoveredArtifactsCollection.push(
        Object.freeze({
          fileNameLiteral: entrySnapshot.name,
          fileAbsolutePathLiteral,
          fileSizeInBytesQuantity: fileStatusMetadata.size,
          artifactTypeLiteral: auditTarget.artifactCategoryLabelLiteral,
        }),
      );
    }

    return discoveredArtifactsCollection;
  } catch (caughtInputOutputError: unknown) {
    const errorDescriptionLiteral =
      caughtInputOutputError instanceof Error
        ? caughtInputOutputError.message
        : String(caughtInputOutputError);

    void EmitTelemetrySignal({
      occurrenceTimestampISO: new Date().toISOString(),
      severityLevelLiteral: 'WARNING',
      moduleIdentifierLiteral: BUILD_AUDITOR_MODULE_IDENTIFIER,
      operationCodeLiteral: PATH_UNREACHABLE_OPERATION_CODE,
      correlationIdentifier,
      messageContentLiteral: `No se pudo acceder a la ruta de auditoría: ${auditTarget.pathLiteral}`,
      semanticIntentTag: 'BUILD_AUDIT_PATH_UNREACHABLE',
      contextMetadataSnapshot: Object.freeze({
        targetPathLiteral: auditTarget.pathLiteral,
        artifactCategoryLiteral: auditTarget.artifactCategoryLabelLiteral,
        errorDescriptionLiteral,
      }),
    });

    return [];
  }
};

/**
 * Ejecuta la auditoría física de artefactos del búnker `@floripa-dignidade/exceptions`.
 *
 * @param correlationIdentifierFallback - Identificador UUID v4 opcional de trazabilidad SRE.
 * @returns {Promise<void>} Promesa resuelta tras persistir el reporte validado y emitir telemetría.
 * @throws {InternalSystemException} Si el sistema de archivos impide persistir el informe forense.
 */
export const AuditExceptionsBuildArtifacts = async (
  correlationIdentifierFallback?: string,
): Promise<void> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);
  const workspaceRootDirectoryPathLiteral = ResolveWorkspaceRootDirectory();

  return await TraceExecutionTime(
    BUILD_AUDITOR_MODULE_IDENTIFIER,
    AUDIT_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<void> => {
      const targetAuditPathsCollection: readonly IAuditTargetSpecification[] = [
        {
          pathLiteral: join(workspaceRootDirectoryPathLiteral, 'dist/out-tsc/libs/core/exceptions'),
          artifactCategoryLabelLiteral: 'ADN_DECLARATION',
        },
        {
          pathLiteral: join(workspaceRootDirectoryPathLiteral, 'dist/libs/core/exceptions'),
          artifactCategoryLabelLiteral: 'LOGIC_EXECUTABLE',
        },
      ];

      const scanBatchesCollection = await Promise.all(
        targetAuditPathsCollection.map((auditTarget) =>
          scanAuditTargetDirectoryAction(auditTarget, correlationIdentifier),
        ),
      );

      const discoveredArtifactsCollection: readonly IBuildArtifact[] = scanBatchesCollection.flat();

      const isBuildNominalBoolean = discoveredArtifactsCollection.length > 0;
      const reportFilePathLiteral = join(
        workspaceRootDirectoryPathLiteral,
        'reports/exceptions-build-audit.json',
      );

      const finalAuditReportSnapshot: IBuildAuditReport = BuildAuditReportSchema.parse({
        auditTimestampISO: new Date().toISOString(),
        targetBunkerIdentifier: '@floripa-dignidade/exceptions',
        isBuildCompliantWithZenithStandardBoolean: isBuildNominalBoolean,
        discoveredArtifactsCollection: [...discoveredArtifactsCollection],
        missingCriticalArtifactsCollection: isBuildNominalBoolean ? [] : ['ALL_ARTIFACTS_MISSING'],
      });

      try {
        await filesystemPromises.mkdir(dirname(reportFilePathLiteral), { recursive: true });
        await filesystemPromises.writeFile(
          reportFilePathLiteral,
          `${JSON.stringify(finalAuditReportSnapshot, null, 2)}\n`,
          'utf-8',
        );

        console.warn(
          `[${BUILD_AUDITOR_MODULE_IDENTIFIER}]: Reporte forense generado en ${basename(reportFilePathLiteral)}`,
        );
      } catch (caughtPersistenceError: unknown) {
        const persistenceException = new InternalSystemException(
          'FALLO_AL_GRABAR_REPORTE_DE_AUDITORIA',
          {
            originalErrorLiteral:
              caughtPersistenceError instanceof Error
                ? caughtPersistenceError.message
                : String(caughtPersistenceError),
            targetPathLiteral: reportFilePathLiteral,
            correlationIdentifier,
          },
        );

        ReportForensicException(persistenceException, correlationIdentifier);
        throw persistenceException;
      }

      void EmitTelemetrySignal({
        occurrenceTimestampISO: new Date().toISOString(),
        severityLevelLiteral: isBuildNominalBoolean ? 'INFO' : 'CRITICAL',
        moduleIdentifierLiteral: BUILD_AUDITOR_MODULE_IDENTIFIER,
        operationCodeLiteral: AUDIT_COMPLETED_OPERATION_CODE,
        correlationIdentifier,
        messageContentLiteral: 'La auditoría física de integridad de construcción ha finalizado.',
        semanticIntentTag: 'BUILD_AUDIT_COMPLETED',
        contextMetadataSnapshot: Object.freeze({
          artifactsDiscoveredQuantity: discoveredArtifactsCollection.length,
          isNominalBoolean: isBuildNominalBoolean,
        }),
      });
    },
  );
};
