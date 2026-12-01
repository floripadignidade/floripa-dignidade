/**
 * @file libs/engines/impact-analytics-engine/src/lib/logic/atomic/AssembleSocialEfficiencyReport.ts
 * @section Impact Analytics - Social Efficiency Assembler
 * @description Átomo puro encargado de construir y sellar el reporte inmutable
 * de correlación entre ejecución financiera e impacto social.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Inmutabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { ISocialEfficiencyReport } from '../../schemas/SocialEfficiencyReport.schema';

interface ISocialEfficiencyAssemblerParameters {
  readonly expenditureIdentifier: string;
  readonly ibgeIdentifier: string;
  readonly territoryNameLiteral: string;
  readonly executedAmountNumeric: number;
  readonly communityTrustScoreNumeric: number;
  readonly efficiencyIndexNumeric: number;
  readonly isAnomalyDetectedBoolean: boolean;
}

/**
 * Ensambla el snapshot inmutable de eficiencia social.
 *
 * @param parameters - Métricas calculadas del cruce gasto-territorio.
 * @returns {ISocialEfficiencyReport} Reporte sellado profundamente con `Object.freeze`.
 */
export const AssembleSocialEfficiencyReport = (
  parameters: ISocialEfficiencyAssemblerParameters,
): ISocialEfficiencyReport => {
  return Object.freeze({
    expenditureIdentifier: parameters.expenditureIdentifier,
    territorialContext: Object.freeze({
      ibgeIdentifier: parameters.ibgeIdentifier,
      territoryNameLiteral: parameters.territoryNameLiteral,
    }),
    analysisMetrics: Object.freeze({
      executedAmountNumeric: parameters.executedAmountNumeric,
      communityTrustScoreNumeric: parameters.communityTrustScoreNumeric,
      efficiencyIndexNumeric: parameters.efficiencyIndexNumeric,
    }),
    anomalyAlertBoolean: parameters.isAnomalyDetectedBoolean,
    generationTimestampISO: new Date().toISOString(),
  });
};
