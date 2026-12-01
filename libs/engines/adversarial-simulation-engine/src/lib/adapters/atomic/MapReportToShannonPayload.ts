/**
 * @file libs/engines/adversarial-simulation-engine/src/lib/adapters/atomic/MapReportToShannonPayload.ts
 * @section Adversarial Adapters - Shannon Payload Mapper
 * @description Átomo de lógica pura encargado de enriquecer el reporte forense
 * con directivas semánticas específicas para análisis automatizado de Pull Requests.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Modularidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { IForensicAuditReport } from '../../schemas/ForensicAuditReport.schema';

/**
 * Transforma un reporte de auditoría en un objeto compatible con Shannon AI.
 *
 * @param forensicReportSnapshot - Datos consolidados e inmutables de la simulación.
 * @returns {Record<string, unknown>} Payload enriquecido semánticamente.
 */
export const MapReportToShannonPayload = (
  forensicReportSnapshot: IForensicAuditReport,
): Record<string, unknown> => {
  const hasDetectedVulnerabilitiesBoolean =
    forensicReportSnapshot.detectedVulnerabilitiesCollection.length > 0;

  return {
    _shannonDirectives: {
      analyzeForPullRequestBoolean: true,
      requiredActionLiteral: hasDetectedVulnerabilitiesBoolean
        ? 'BLOCK_MERGE_AND_SUGGEST_FIXES'
        : 'APPROVE_SECURITY_CHECK',
    },
    ...forensicReportSnapshot,
  };
};
