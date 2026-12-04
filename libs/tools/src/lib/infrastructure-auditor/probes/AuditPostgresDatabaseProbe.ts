/**
 * @file libs/tools/src/lib/infrastructure-auditor/probes/AuditPostgresDatabaseProbe.ts
 * @section Tools & Infrastructure - PostgreSQL Database Network Probe (Orchestrator)
 * @description Sonda de conectividad y salud encargada de auditar la disponibilidad,
 * formato de URI, verificación TLS con certificado PEM (`SUPABASE_DB_ROOT_CERT_PEM`) y
 * latencia del motor relacional PostgreSQL configurado en `DATABASE_URL`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import { GatherEnvironmentMetadata } from '@floripa-dignidade/environment-validator';
import {
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

import type { IIndividualProviderAuditSnapshot } from '../schemas/CloudInfrastructureAuditReport.schema';
import { ExecutePostgresSocketHandshake } from './atoms/ExecutePostgresSocketHandshake';
import { ParsePostgresConnectionTarget } from './atoms/ParsePostgresConnectionTarget';
import { ResolvePostgresProbeVerdict } from './atoms/ResolvePostgresProbeVerdict';

const PROBE_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'POSTGRES_DATABASE_NETWORK_PROBE_ATOM',
);

const CREDENTIALS_MISSING_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'POSTGRES_PROBE_CREDENTIALS_MISSING',
);

const PROBE_COMPLETED_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'POSTGRES_PROBE_EXECUTION_COMPLETED',
);

const DatabaseConnectionStringSchema = z.string().trim().min(1);

/**
 * Audita activamente la disponibilidad y conectividad TLS del motor relacional PostgreSQL.
 *
 * @param correlationIdentifierFallback - Identificador de correlación opcional SRE.
 * @returns {Promise<IIndividualProviderAuditSnapshot>} Snapshot inmutable con el diagnóstico.
 */
export const AuditPostgresDatabaseProbe = async (
  correlationIdentifierFallback?: string,
): Promise<IIndividualProviderAuditSnapshot> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);
  const environmentMetadataSnapshot = GatherEnvironmentMetadata(correlationIdentifier);

  const databaseUrlValidationResult = DatabaseConnectionStringSchema.safeParse(
    environmentMetadataSnapshot['DATABASE_URL'],
  );

  if (!databaseUrlValidationResult.success) {
    void EmitTelemetrySignal({
      occurrenceTimestampISO: new Date().toISOString(),
      severityLevelLiteral: 'WARNING',
      moduleIdentifierLiteral: PROBE_MODULE_IDENTIFIER,
      operationCodeLiteral: CREDENTIALS_MISSING_OPERATION_CODE,
      correlationIdentifier,
      messageContentLiteral: 'Sonda de base de datos omitida: DATABASE_URL ausente en el entorno.',
      semanticIntentTag: 'INFRASTRUCTURE_PROBE_SKIPPED',
    });

    return Object.freeze({
      providerIdentifier: 'DATABASE_POSTGRES_RELATIONAL',
      probeStatusLiteral: 'UNCONFIGURED_CREDENTIALS',
      executionLatencyInMillisecondsQuantity: 0,
      statusDescriptionLiteral: 'La variable de entorno DATABASE_URL no está configurada.',
      endpointTargetLiteral: 'UNKNOWN_HOST',
      hasValidSecretFormatBoolean: false,
      diagnosticErrorLiteral: 'DATABASE_URL_NOT_DEFINED',
    });
  }

  const parsedTarget = ParsePostgresConnectionTarget(databaseUrlValidationResult.data);
  if (!parsedTarget.isTargetValidBoolean) {
    return Object.freeze({
      providerIdentifier: 'DATABASE_POSTGRES_RELATIONAL',
      probeStatusLiteral: 'UNCONFIGURED_CREDENTIALS',
      executionLatencyInMillisecondsQuantity: 0,
      statusDescriptionLiteral: 'La cadena DATABASE_URL posee un formato de URI inválido.',
      endpointTargetLiteral: 'MALFORMED_URI',
      hasValidSecretFormatBoolean: false,
      ...(parsedTarget.diagnosticErrorLiteral !== undefined && {
        diagnosticErrorLiteral: parsedTarget.diagnosticErrorLiteral,
      }),
    });
  }

  const rootCertificatePemCandidate =
    typeof environmentMetadataSnapshot['SUPABASE_DB_ROOT_CERT_PEM'] === 'string'
      ? environmentMetadataSnapshot['SUPABASE_DB_ROOT_CERT_PEM']
      : undefined;

  const { isReachableBoolean, latencyInMillisecondsQuantity, diagnosticMessageLiteral } =
    await ExecutePostgresSocketHandshake(
      parsedTarget.targetHostLiteral,
      parsedTarget.targetPortQuantity,
      parsedTarget.isSecureSocketsLayerRequiredBoolean,
      rootCertificatePemCandidate,
    );

  const { finalProbeStatusLiteral, severityLevelLiteral } = ResolvePostgresProbeVerdict(
    isReachableBoolean,
    latencyInMillisecondsQuantity,
  );

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral,
    moduleIdentifierLiteral: PROBE_MODULE_IDENTIFIER,
    operationCodeLiteral: PROBE_COMPLETED_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral: `Sonda de PostgreSQL completada: [${finalProbeStatusLiteral}]. ${diagnosticMessageLiteral}`,
    executionLatencyInMillisecondsQuantity: latencyInMillisecondsQuantity,
    semanticIntentTag: 'INFRASTRUCTURE_PROBE_RESULT',
    contextMetadataSnapshot: Object.freeze({
      targetHostLiteral: parsedTarget.targetHostLiteral,
      targetPortQuantity: parsedTarget.targetPortQuantity,
      finalProbeStatusLiteral,
    }),
  });

  return Object.freeze({
    providerIdentifier: 'DATABASE_POSTGRES_RELATIONAL',
    probeStatusLiteral: finalProbeStatusLiteral,
    executionLatencyInMillisecondsQuantity: Math.round(latencyInMillisecondsQuantity),
    statusDescriptionLiteral: diagnosticMessageLiteral,
    endpointTargetLiteral: parsedTarget.sanitizedEndpointTargetLiteral,
    hasValidSecretFormatBoolean: true,
    ...(!isReachableBoolean && {
      diagnosticErrorLiteral: diagnosticMessageLiteral,
    }),
  });
};
