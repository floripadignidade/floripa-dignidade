/**
 * @file libs/engines/impact-analytics-engine/src/index.ts
 * @section Impact Analytics Engine - Package Entry Point
 * @description Único punto de exportación autorizado para el motor de inteligencia
 * estadística, agregación bayesiana, análisis territorial, eficiencia social y
 * detección de anomalías del ecosistema Floripa Dignidade.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Modularidad y Exactitud).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

/**
 * @version 1.2.0
 * Identificador de versión sincronizado con package.json.
 */
export const IMPACT_ANALYTICS_ENGINE_VERSION = '1.2.0';

/**
 * @section 1. Constantes y Contratos de Entrada
 */
export { BAYESIAN_ALGORITHM_CONFIGURATION } from './lib/constants/BayesianAlgorithm.config';
export { EvaluationInputSchema, type IEvaluationInput } from './lib/schemas/EvaluationInput.schema';
export {
  ExpenditureInputSchema,
  type IExpenditureInput,
} from './lib/schemas/ExpenditureInput.schema';

/**
 * @section 2. Contratos de Indicadores, Reportes y Veredictos
 */
export {
  AcceptanceTrendSchema,
  type EvaluatedEntityIdentifier,
  EvaluatedEntityIdentifierSchema,
  type ImpactIndicatorIdentifier,
  IndicatorIdentifierSchema,
  type IPopularAcceptanceIndicator,
  PopularAcceptanceIndicatorSchema,
  type TAcceptanceTrend,
  type TEvaluatedEntityIdentifier,
  type TImpactIndicatorIdentifier,
} from './lib/schemas/PopularAcceptanceIndicator.schema';

export {
  type ITerritorialImpactReport,
  TerritorialClusterSchema,
  TerritorialImpactReportSchema,
} from './lib/schemas/TerritorialImpactReport.schema';

export {
  type ISocialEfficiencyReport,
  SocialEfficiencyReportSchema,
} from './lib/schemas/SocialEfficiencyReport.schema';

export {
  AnomalySeveritySchema,
  type ISocialAnomalyVerdict,
  SocialAnomalyVerdictSchema,
  type TAnomalySeverity,
} from './lib/schemas/SocialAnomalyVerdict.schema';

/**
 * @section 3. Contratos Lingüísticos (i18n)
 */
export {
  type IImpactAnalyticsI18n,
  ImpactAnalyticsI18nSchema,
} from './lib/i18n/ImpactAnalyticsI18n.schema';

/**
 * @section 4. Orquestadores y Detectores Analíticos
 */
export { AggregateBayesianImpactMetrics } from './lib/logic/AggregateBayesianImpactMetrics';
export { GenerateImpactAnalyticsReport } from './lib/logic/GenerateImpactAnalyticsReport';
export { LinkPmfExpenditureToSocialImpact } from './lib/logic/LinkPmfExpenditureToSocialImpact';
export {
  DetectSocialAnomaly,
  type IAnomalyDetectionParameters,
} from './lib/logic/atomic/DetectSocialAnomaly';

export type { IComprehensiveReportResult } from './lib/logic/atomic/AssembleComprehensiveImpactReport';
export type { ITerritorialClusterResult } from './lib/logic/atomic/AggregateTerritorialSentiment';
