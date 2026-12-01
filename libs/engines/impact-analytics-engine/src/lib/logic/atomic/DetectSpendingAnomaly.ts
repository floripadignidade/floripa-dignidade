/**
 * @file libs/engines/impact-analytics-engine/src/lib/logic/atomic/DetectSpendingAnomaly.ts
 * @section Impact Analytics - Spending Anomaly Detector
 * @description Átomo encargado de identificar discrepancias críticas entre
 * inversión pública y aprobación ciudadana usando los umbrales SSOT institucionales.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { BAYESIAN_ALGORITHM_CONFIGURATION } from '../../constants/BayesianAlgorithm.config';

/**
 * Evalúa si una partida presupuestaria representa un riesgo de legitimidad social.
 *
 * @param amountNumeric - Monto financiero ejecutado.
 * @param communityTrustScoreNumeric - Nivel de confianza ciudadana (0.0 a 1.0).
 * @returns {boolean} Verdadero si supera el umbral de gasto con confianza bajo el mínimo ético.
 */
export const DetectSpendingAnomaly = (
  amountNumeric: number,
  communityTrustScoreNumeric: number,
): boolean => {
  const { CRITICAL_SPENDING_THRESHOLD_NUMERIC, CRITICAL_TRUST_LIMIT_NUMERIC } =
    BAYESIAN_ALGORITHM_CONFIGURATION.ANOMALY_THRESHOLDS;

  return (
    amountNumeric > CRITICAL_SPENDING_THRESHOLD_NUMERIC &&
    communityTrustScoreNumeric < CRITICAL_TRUST_LIMIT_NUMERIC
  );
};
