/**
 * @file libs/engines/impact-analytics-engine/src/lib/constants/BayesianAlgorithm.config.ts
 * @section Impact Analytics - Bayesian Algorithm Configuration
 * @description Única Fuente de Verdad (SSOT) para las constantes matemáticas y
 * umbrales de detección de anomalías del motor de impacto social.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Exactitud).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

export const BAYESIAN_ALGORITHM_CONFIGURATION = Object.freeze({
  /** Peso acumulado mínimo de identidades verificadas para certidumbre estadística plena (1.0). */
  CONFIDENCE_THRESHOLD_WEIGHT_QUANTITY: 10,

  /** Valor neutral asignado a entidades sin historial de evaluaciones (0.5). */
  SYSTEM_GLOBAL_MEAN_SCORE_NUMERIC: 0.5,

  /** Versión técnica del algoritmo bayesiano para trazabilidad histórica. */
  CURRENT_ALGORITHM_VERSION_LITERAL: 'BAYES_STANDARD_V1.3_FLORIPA',

  /** Umbrales institucionales unificados para detección de anomalías sociales y de gasto. */
  ANOMALY_THRESHOLDS: Object.freeze({
    CRITICAL_SPENDING_THRESHOLD_NUMERIC: 150000,
    CRITICAL_TRUST_LIMIT_NUMERIC: 0.35,
    CRITICAL_CONSENSUS_LIMIT_NUMERIC: 0.2,
    MINIMUM_RELIABLE_CONFIDENCE_NUMERIC: 0.4,
    MINIMUM_PARTICIPATION_CONFIDENCE_NUMERIC: 0.15,
  }),
} as const);
