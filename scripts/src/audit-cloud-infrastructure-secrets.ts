/**
 * @file scripts/src/audit-cloud-infrastructure-secrets.ts
 * @section Scripts & Automation - Cloud Infrastructure Secrets Auditor CLI
 * @description Gatillo CLI puro (Trigger Pattern ADR 0003) para ejecutar la auditoría
 * física en vivo de secretos cloud e imprimir la matriz ANSI consolidada.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 (Confiabilidad) y ADR 0027.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import process from 'node:process';

import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';
import {
  AuditCloudInfrastructureSecrets,
  type ICloudInfrastructureAuditReport,
  RenderCloudInfrastructureAuditMatrix,
} from '@floripa-dignidade/tools';

const SCRIPT_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('CLOUD_INFRASTRUCTURE_CLI_RUNNER');
const CLI_AUDIT_TRIGGERED_CODE = OperationCodeSchema.parse('CLI_AUDIT_EXECUTION_TRIGGERED');

const executeAuditCommandLineInterfaceAction = async (): Promise<void> => {
  const correlationIdentifier = ResolveCorrelationIdentifier();

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'INFO',
    moduleIdentifierLiteral: SCRIPT_MODULE_IDENTIFIER,
    operationCodeLiteral: CLI_AUDIT_TRIGGERED_CODE,
    correlationIdentifier,
    messageContentLiteral: 'Iniciando ejecución de auditoría de infraestructura cloud desde CLI.',
    semanticIntentTag: 'CLI_INFRASTRUCTURE_AUDIT_START',
  });

  try {
    const auditReportSnapshot: ICloudInfrastructureAuditReport =
      await AuditCloudInfrastructureSecrets(undefined, correlationIdentifier);

    RenderCloudInfrastructureAuditMatrix(auditReportSnapshot);

    if (auditReportSnapshot.isInfrastructureFullyOperationalBoolean) {
      console.warn(
        '\x1b[1m\x1b[32m✔ INFRAESTRUCTURA 100% OPERATIVA: Todas las credenciales activas fueron autenticadas físicamente.\x1b[0m\n',
      );
      process.exit(0);
    }

    console.warn(
      '\x1b[1m\x1b[31m✖ ALERTA DE PREVUELO: Existen servicios con credenciales ausentes, rechazadas o inaccesibles.\x1b[0m\n',
    );
    process.exit(1);
  } catch (caughtExecutionError: unknown) {
    const errorDescriptionLiteral =
      caughtExecutionError instanceof Error
        ? caughtExecutionError.message
        : String(caughtExecutionError);

    console.error(`\n\x1b[1m\x1b[31mERROR FATAL EN AUDITORÍA:\x1b[0m ${errorDescriptionLiteral}\n`);
    process.exit(1);
  }
};

void executeAuditCommandLineInterfaceAction();
