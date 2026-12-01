/**
 * @file libs/engines/impact-analytics-engine/src/lib/logic/atomic/AssembleComprehensiveImpactReport.ts
 * @section Impact Analytics - Comprehensive Report Assembler
 * @description Átomo de lógica pura encargado de empaquetar los resultados de la
 * analítica bayesiana global y del desglose territorial en una estructura inmutable.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Integridad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { IPopularAcceptanceIndicator } from '../../schemas/PopularAcceptanceIndicator.schema';
import type { ITerritorialImpactReport } from '../../schemas/TerritorialImpactReport.schema';

/**
 * @interface IComprehensiveReportResult
 * @description Snapshot compuesto e inmutable del impacto social consolidado.
 */
export interface IComprehensiveReportResult {
  readonly globalIndicator: IPopularAcceptanceIndicator;
  readonly territorialReport: ITerritorialImpactReport;
  readonly metadata: {
    readonly aggregationProtocolLiteral: string;
    readonly reportOccurrenceTimestampISO: string;
  };
}

/**
 * Ensambla y sella el reporte compuesto de impacto social bajo estándares de inmutabilidad.
 *
 * @param globalIndicator - Resultado validado del motor bayesiano global.
 * @param territorialReport - Snapshot validado del desglose territorial.
 * @returns {IComprehensiveReportResult} Reporte consolidado sellado con `Object.freeze`.
 */
export const AssembleComprehensiveImpactReport = (
  globalIndicator: IPopularAcceptanceIndicator,
  territorialReport: ITerritorialImpactReport,
): IComprehensiveReportResult => {
  return Object.freeze({
    globalIndicator,
    territorialReport,
    metadata: Object.freeze({
      aggregationProtocolLiteral: 'MULTIDIMENSIONAL_ANALYTICS_V1',
      reportOccurrenceTimestampISO: new Date().toISOString(),
    }),
  });
};
