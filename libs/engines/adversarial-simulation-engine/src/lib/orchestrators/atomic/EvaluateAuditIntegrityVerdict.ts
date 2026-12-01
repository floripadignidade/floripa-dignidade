/**
 * @file libs/engines/adversarial-simulation-engine/src/lib/orchestrators/atomic/EvaluateAuditIntegrityVerdict.ts
 * @section Adversarial Orchestrators - Audit Verdict Evaluator (Atom)
 * @description Átomo encargado de evaluar los hallazgos de seguridad del reporte forense
 * consolidado y emitir el dictamen final (rechazo ante `CRITICAL_COLLAPSE` o `HIGH_RISK`,
 * o aprobación nominal) conforme a `TelemetrySignalSchema`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
  type SeverityLevel,
} from '@floripa-dignidade/telemetry';

import type { TThreatSeverityLevel } from '../../schemas/AdversarialVulnerability.schema';
import type { IForensicAuditReport } from '../../schemas/ForensicAuditReport.schema';

const AUDIT_JUDGE_MODULE_IDENTIFIER: ModuleIdentifier =
  ModuleIdentifierSchema.parse('SECURITY_AUDIT_JUDGE');

const BLOCKING_SEVERITY_LEVELS_SET: ReadonlySet<TThreatSeverityLevel> = new Set([
  'CRITICAL_COLLAPSE',
  'HIGH_RISK',
]);

type TAuditVerdictKey = 'REJECTED' | 'APPROVED';

interface IAuditVerdictTelemetrySpecification {
  readonly severityLevelLiteral: SeverityLevel;
  readonly operationCodeLiteral: OperationCode;
  readonly messageContentLiteral: string;
  readonly semanticIntentTag: string;
}

const VERDICT_TELEMETRY_SPECIFICATIONS: Readonly<
  Record<TAuditVerdictKey, IAuditVerdictTelemetrySpecification>
> = Object.freeze({
  REJECTED: Object.freeze({
    severityLevelLiteral: 'CRITICAL',
    operationCodeLiteral: OperationCodeSchema.parse('AUDIT_VERDICT_REJECTED'),
    messageContentLiteral:
      'AUDITORÍA ADVERSARIA REPROBADA: El sistema permitió vulnerabilidades críticas o de alto riesgo.',
    semanticIntentTag: 'ADVERSARIAL_AUDIT_VERDICT_REJECTED',
  }),
  APPROVED: Object.freeze({
    severityLevelLiteral: 'INFO',
    operationCodeLiteral: OperationCodeSchema.parse('AUDIT_VERDICT_APPROVED'),
    messageContentLiteral:
      'Auditoría adversaria aprobada. Los contratos estructurales evaluados son íntegros.',
    semanticIntentTag: 'ADVERSARIAL_AUDIT_VERDICT_APPROVED',
  }),
});

/**
 * Evalúa si existen brechas bloqueantes (`CRITICAL_COLLAPSE` o `HIGH_RISK`) en el reporte
 * forense y emite la señal de dictamen SRE correspondiente.
 *
 * @param forensicReportSnapshot - Snapshot inmutable consolidado de la sesión de auditoría.
 * @param correlationIdentifierFallback - Identificador UUID v4 de trazabilidad distribuida.
 */
export const EvaluateAuditIntegrityVerdict = (
  forensicReportSnapshot: IForensicAuditReport,
  correlationIdentifierFallback?: string,
): void => {
  const correlationIdentifier: CorrelationIdentifier = ResolveCorrelationIdentifier(
    correlationIdentifierFallback,
  );

  const criticalBreachesCountQuantity =
    forensicReportSnapshot.detectedVulnerabilitiesCollection.filter(
      (vulnerabilitySnapshot) => vulnerabilitySnapshot.threatSeverityLevel === 'CRITICAL_COLLAPSE',
    ).length;

  const highRiskBreachesCountQuantity =
    forensicReportSnapshot.detectedVulnerabilitiesCollection.filter(
      (vulnerabilitySnapshot) => vulnerabilitySnapshot.threatSeverityLevel === 'HIGH_RISK',
    ).length;

  const blockingBreachesCountQuantity =
    forensicReportSnapshot.detectedVulnerabilitiesCollection.filter((vulnerabilitySnapshot) =>
      BLOCKING_SEVERITY_LEVELS_SET.has(vulnerabilitySnapshot.threatSeverityLevel),
    ).length;

  const hasBlockingBreachesBoolean = blockingBreachesCountQuantity > 0;
  const verdictKeyLiteral: TAuditVerdictKey = hasBlockingBreachesBoolean ? 'REJECTED' : 'APPROVED';
  const verdictSpecification = VERDICT_TELEMETRY_SPECIFICATIONS[verdictKeyLiteral];

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: verdictSpecification.severityLevelLiteral,
    moduleIdentifierLiteral: AUDIT_JUDGE_MODULE_IDENTIFIER,
    operationCodeLiteral: verdictSpecification.operationCodeLiteral,
    correlationIdentifier,
    messageContentLiteral: verdictSpecification.messageContentLiteral,
    semanticIntentTag: verdictSpecification.semanticIntentTag,
    contextMetadataSnapshot: Object.freeze({
      reportIdentifier: forensicReportSnapshot.reportIdentifier,
      totalSimulationsExecutedQuantity: forensicReportSnapshot.totalSimulationsExecutedQuantity,
      totalVulnerabilitiesCountQuantity:
        forensicReportSnapshot.detectedVulnerabilitiesCollection.length,
      criticalBreachesCountQuantity,
      highRiskBreachesCountQuantity,
      blockingBreachesCountQuantity,
      executionDurationInMillisecondsNumeric:
        forensicReportSnapshot.executionDurationInMillisecondsNumeric,
      hasBlockingBreachesBoolean,
    }),
  });
};
