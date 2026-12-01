/**
 * @file libs/engines/impact-analytics-engine/src/lib/logic/atomic/IdentifyTerritorialAprovalScore.ts
 * @section Impact Analytics - Territorial Approval Lookup
 * @description Átomo de lógica pura encargado de extraer el score de aprobación
 * de un territorio normalizado dentro de un reporte territorial de impacto.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Exactitud).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { BAYESIAN_ALGORITHM_CONFIGURATION } from '../../constants/BayesianAlgorithm.config';
import type { ITerritorialImpactReport } from '../../schemas/TerritorialImpactReport.schema';

export interface ITerritorialApprovalLookupResult {
  readonly trustScoreNumeric: number;
  readonly territoryNameLiteral: string;
}

/**
 * Busca la métrica de confianza agregada para un territorio normalizado.
 * Si no existe coincidencia directa, retorna el valor neutral de equilibrio (0.5).
 *
 * @param targetTerritoryIdentifier - Identificador o nombre del territorio objetivo.
 * @param globalImpactReport - Reporte territorial consolidado.
 * @returns {ITerritorialApprovalLookupResult} Score territorial y etiqueta resuelta.
 */
export const IdentifyTerritorialApprovalScore = (
  targetTerritoryIdentifier: string,
  globalImpactReport: ITerritorialImpactReport,
): ITerritorialApprovalLookupResult => {
  const normalizedTargetTerritoryLiteral = targetTerritoryIdentifier.trim().toUpperCase();

  const matchingTerritoryCluster = globalImpactReport.territorialClustersCollection.find(
    (cluster) =>
      cluster.territoryIdentifierLiteral.trim().toUpperCase() === normalizedTargetTerritoryLiteral,
  );

  return Object.freeze({
    trustScoreNumeric:
      matchingTerritoryCluster?.aggregatedTrustScoreNumeric ??
      BAYESIAN_ALGORITHM_CONFIGURATION.SYSTEM_GLOBAL_MEAN_SCORE_NUMERIC,
    territoryNameLiteral:
      matchingTerritoryCluster?.territoryIdentifierLiteral ??
      (normalizedTargetTerritoryLiteral.length > 0
        ? normalizedTargetTerritoryLiteral
        : 'FLORIANOPOLIS_GLOBAL'),
  });
};

/**
 * @deprecated Utilizar `IdentifyTerritorialApprovalScore`. Alias mantenido para compatibilidad interna.
 */
export const IdentifyTerritorialAprovalScore = IdentifyTerritorialApprovalScore;
