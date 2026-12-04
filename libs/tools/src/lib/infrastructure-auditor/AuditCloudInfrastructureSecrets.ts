/**
 * @file libs/tools/src/lib/infrastructure-auditor/AuditCloudInfrastructureSecrets.ts
 * @section Tools & Infrastructure - Cloud Infrastructure Audit Orchestrator
 * @description Orquestador encargado de ejecutar concurrentemente las sondas físicas
 * de infraestructura (PostgreSQL, Supabase PostgREST, Supabase S3 Storage, Resend Email,
 * proveedores cognitivos activos y Meta WhatsApp), consolidar métricas SRE y persistir el
 * reporte inmutable bajo `ResolveWorkspaceRootDirectory()/reports/infrastructure/`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 (Confiabilidad) e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import * as pathModule from 'node:path';

import { GatherEnvironmentMetadata } from '@floripa-dignidade/environment-validator';
import {
  EmitTelemetrySignal,
  GenerateCorrelationIdentifier,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { ResolveWorkspaceRootDirectory } from '../i18n-builder/constants/ResolveWorkspaceRootDirectory';
import { AssembleCognitiveProbesQueue } from './atoms/AssembleCognitiveProbesQueue';
import { CalculateInfrastructureAuditMetrics } from './atoms/CalculateInfrastructureAuditMetrics';
import { PersistInfrastructureAuditReportToDisk } from './atoms/PersistInfrastructureAuditReportToDisk';
import { AuditPostgresDatabaseProbe } from './probes/AuditPostgresDatabaseProbe';
import { AuditResendEmailProbe } from './probes/AuditResendEmailProbe';
import { AuditSupabaseRestProbe } from './probes/AuditSupabaseRestProbe';
import { AuditSupabaseStorageS3Probe } from './probes/AuditSupabaseStorageS3Probe';
import { AuditWhatsAppMetaGatewayProbe } from './probes/AuditWhatsAppMetaGatewayProbe';
import {
  CloudInfrastructureAuditReportIdentifierSchema,
  CloudInfrastructureAuditReportSchema,
  type ICloudInfrastructureAuditReport,
  type IIndividualProviderAuditSnapshot,
  type TCloudInfrastructureAuditReportIdentifier,
} from './schemas/CloudInfrastructureAuditReport.schema';

const ORCHESTRATOR_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'CLOUD_INFRASTRUCTURE_AUDITOR_ORCHESTRATOR',
);

const AUDIT_EXECUTION_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EXECUTE_FULL_CLOUD_INFRASTRUCTURE_AUDIT',
);

const AUDIT_COMPLETED_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'CLOUD_INFRASTRUCTURE_AUDIT_COMPLETED',
);

const DEFAULT_REPORT_FILE_NAME_LITERAL = 'infrastructure-secrets-audit-report.json';

const resolveExecutionEnvironmentLiteral = (
  rawEnvironmentLiteral: string | undefined,
): 'production' | 'test' | 'development' => {
  if (rawEnvironmentLiteral === 'production') {
    return 'production';
  }
  return rawEnvironmentLiteral === 'test' ? 'test' : 'development';
};

/**
 * Ejecuta la auditoría integral de todos los secretos e infraestructura externa del monorepo.
 *
 * @param customOutputDirectoryPathLiteral - Ruta opcional para sobreescritura en CI/CD.
 * @param correlationIdentifierFallback - Identificador de correlación para trazabilidad SRE.
 * @returns {Promise<ICloudInfrastructureAuditReport>} Reporte maestro certificado e inmutable.
 */
export const AuditCloudInfrastructureSecrets = async (
  customOutputDirectoryPathLiteral?: string,
  correlationIdentifierFallback?: string,
): Promise<ICloudInfrastructureAuditReport> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);
  const executionStartTimestampNumeric = performance.now();
  const auditTimestampISO = new Date().toISOString();

  return await TraceExecutionTime(
    ORCHESTRATOR_MODULE_IDENTIFIER,
    AUDIT_EXECUTION_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<ICloudInfrastructureAuditReport> => {
      const environmentMetadataSnapshot = GatherEnvironmentMetadata(correlationIdentifier);
      const cognitiveProbesQueueCollection = AssembleCognitiveProbesQueue(
        environmentMetadataSnapshot,
        correlationIdentifier,
      );

      const probesResultsCollection: IIndividualProviderAuditSnapshot[] = await Promise.all([
        AuditPostgresDatabaseProbe(correlationIdentifier),
        AuditSupabaseRestProbe(correlationIdentifier),
        AuditSupabaseStorageS3Probe(correlationIdentifier),
        AuditResendEmailProbe(correlationIdentifier),
        ...cognitiveProbesQueueCollection,
        AuditWhatsAppMetaGatewayProbe(correlationIdentifier),
      ]);

      const executionDurationInMillisecondsQuantity = Math.round(
        performance.now() - executionStartTimestampNumeric,
      );
      const calculatedMetricsSnapshot =
        CalculateInfrastructureAuditMetrics(probesResultsCollection);
      const executionEnvironmentLiteral = resolveExecutionEnvironmentLiteral(
        environmentMetadataSnapshot['NODE_ENV'],
      );

      const validatedAuditReportSnapshot = CloudInfrastructureAuditReportSchema.parse({
        reportIdentifier: CloudInfrastructureAuditReportIdentifierSchema.parse(
          GenerateCorrelationIdentifier(),
        ) as TCloudInfrastructureAuditReportIdentifier,
        auditTimestampISO,
        executionDurationInMillisecondsQuantity,
        ...calculatedMetricsSnapshot,
        providersAuditCollection: probesResultsCollection,
        correlationIdentifier,
        executionEnvironmentLiteral,
      });

      const targetDirectoryPathLiteral =
        customOutputDirectoryPathLiteral ??
        pathModule.join(ResolveWorkspaceRootDirectory(), 'reports', 'infrastructure');

      const persistedReportFilePathLiteral = await PersistInfrastructureAuditReportToDisk(
        targetDirectoryPathLiteral,
        DEFAULT_REPORT_FILE_NAME_LITERAL,
        validatedAuditReportSnapshot,
      );

      void EmitTelemetrySignal({
        occurrenceTimestampISO: new Date().toISOString(),
        severityLevelLiteral: calculatedMetricsSnapshot.isInfrastructureFullyOperationalBoolean
          ? 'INFO'
          : 'CRITICAL',
        moduleIdentifierLiteral: ORCHESTRATOR_MODULE_IDENTIFIER,
        operationCodeLiteral: AUDIT_COMPLETED_OPERATION_CODE,
        correlationIdentifier,
        messageContentLiteral: `Auditoría física completada. Veredicto: [${
          calculatedMetricsSnapshot.isInfrastructureFullyOperationalBoolean
            ? '100% NOMINAL'
            : 'COMPROMETIDA'
        }]. Reporte en: ${persistedReportFilePathLiteral}`,
        executionLatencyInMillisecondsQuantity: executionDurationInMillisecondsQuantity,
        semanticIntentTag: 'INFRASTRUCTURE_AUDIT_CONSOLIDATION',
        contextMetadataSnapshot: Object.freeze({
          ...calculatedMetricsSnapshot,
          persistedReportFilePathLiteral,
        }),
      });

      return validatedAuditReportSnapshot;
    },
  );
};
