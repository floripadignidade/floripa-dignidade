/**
 * @file libs/engines/adversarial-simulation-engine/src/lib/orchestrators/atomic/ConsolidateForensicReport.ts
 * @section Adversarial Orchestrators - Forensic Consolidation Atom
 * @description Átomo de lógica pura encargado de construir, validar contra
 * `ForensicAuditReportSchema` y sellar inmutablemente el reporte forense de auditoría.
 * Soporta marcas monotónicas (`performance.now()`) y marcas Epoch (`Date.now()`) sin
 * generar fechas anómalas de 1970.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Precisión y Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { IAdversarialVulnerability } from '../../schemas/AdversarialVulnerability.schema';
import {
  ForensicAuditReportSchema,
  type IForensicAuditReport,
} from '../../schemas/ForensicAuditReport.schema';

const UNIX_EPOCH_THRESHOLD_IN_MILLISECONDS_QUANTITY = 1_000_000_000_000;

/**
 * @interface IConsolidationParameters
 * @description Contrato inmutable de entrada para consolidar los resultados de la simulación.
 */
export interface IConsolidationParameters {
  readonly vulnerabilitiesCollection: readonly IAdversarialVulnerability[];
  readonly totalSimulationsExecutedQuantity: number;
  readonly startTimestampNumeric: number;
  readonly endTimestampNumeric: number;
}

const resolveAuditIsoInterval = (
  startTimestampNumeric: number,
  endTimestampNumeric: number,
): {
  readonly executionDurationInMillisecondsNumeric: number;
  readonly auditStartTimestampISO: string;
  readonly auditEndTimestampISO: string;
} => {
  const executionDurationInMillisecondsNumeric = Math.max(
    0,
    endTimestampNumeric - startTimestampNumeric,
  );

  const isEpochPairBoolean =
    startTimestampNumeric >= UNIX_EPOCH_THRESHOLD_IN_MILLISECONDS_QUANTITY &&
    endTimestampNumeric >= UNIX_EPOCH_THRESHOLD_IN_MILLISECONDS_QUANTITY;

  if (isEpochPairBoolean) {
    return {
      executionDurationInMillisecondsNumeric,
      auditStartTimestampISO: new Date(startTimestampNumeric).toISOString(),
      auditEndTimestampISO: new Date(endTimestampNumeric).toISOString(),
    };
  }

  const currentEpochMillisecondsNumeric = Date.now();

  return {
    executionDurationInMillisecondsNumeric,
    auditStartTimestampISO: new Date(
      currentEpochMillisecondsNumeric - Math.round(executionDurationInMillisecondsNumeric),
    ).toISOString(),
    auditEndTimestampISO: new Date(currentEpochMillisecondsNumeric).toISOString(),
  };
};

/**
 * Ensambla, certifica contra `ForensicAuditReportSchema` y congela el reporte forense final.
 *
 * @param parametersSnapshot - Hallazgos, volumen de vectores ejecutados y marcas temporales.
 * @returns {IForensicAuditReport} Reporte forense validado e inmutable.
 */
export const ConsolidateForensicReport = (
  parametersSnapshot: IConsolidationParameters,
): IForensicAuditReport => {
  const isoIntervalSnapshot = resolveAuditIsoInterval(
    parametersSnapshot.startTimestampNumeric,
    parametersSnapshot.endTimestampNumeric,
  );

  const validatedReportSnapshot = ForensicAuditReportSchema.parse({
    reportIdentifier: globalThis.crypto.randomUUID(),
    totalSimulationsExecutedQuantity: parametersSnapshot.totalSimulationsExecutedQuantity,
    executionDurationInMillisecondsNumeric:
      isoIntervalSnapshot.executionDurationInMillisecondsNumeric,
    detectedVulnerabilitiesCollection: [...parametersSnapshot.vulnerabilitiesCollection],
    auditStartTimestampISO: isoIntervalSnapshot.auditStartTimestampISO,
    auditEndTimestampISO: isoIntervalSnapshot.auditEndTimestampISO,
  });

  return Object.freeze(validatedReportSnapshot);
};
