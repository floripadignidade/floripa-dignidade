/**
 * @file libs/modules/reputation-engine/src/index.ts
 * @section Reputation Engine - Master Package Entry Point (Barrel)
 * @description Punto único de exportación nominal para el módulo de evaluación
 * pública ciudadana y auditoría cognitiva de veracidad.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Modularidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

/** Constante oficial de versión inmutable del módulo. */
export const MODULE_REPUTATION_ENGINE_VERSION = '1.2.0';

/**
 * @section 1. Contratos Estructurales Zod
 */
export {
  EvaluatedEntityIdentifierSchema,
  EvaluatedEntityTypeSchema,
  EvaluationTransactionIdentifierSchema,
  EvaluatorIdentityIdentifierSchema,
  PublicEvaluationPulseSchema,
  type IPublicEvaluationPulse,
  type TEvaluatedEntityIdentifier,
  type TEvaluatedEntityType,
  type TEvaluationTransactionIdentifier,
  type TEvaluatorIdentityIdentifier,
} from './lib/schemas/PublicEvaluationPulse.schema';

export {
  ModerationActionSchema,
  SemanticFlagSchema,
  VeracityAnalysisSchema,
  type IVeracityAnalysis,
  type TModerationAction,
  type TSemanticFlag,
} from './lib/schemas/VeracityAnalysis.schema';

export {
  PublicEvaluationSubmissionResultSchema,
  type IPublicEvaluationSubmissionResult,
} from './lib/logic/atomic/schemas/ProcessPublicEvaluationSubmission.schema';

export {
  AnalyzeEvaluationVeracityParametersSchema,
  type IAnalyzeEvaluationVeracityParameters,
} from './lib/logic/atomic/schemas/AnalyzeEvaluationVeracity.schema';

/**
 * @section 2. Contratos y Resolución Lingüística (i18n)
 */
export {
  ReputationEngineI18nSchema,
  type IReputationEngineI18n,
} from './lib/i18n/ReputationEngineI18n.schema';
export { ResolveReputationDictionary } from './lib/i18n/ResolveReputationDictionary';

/**
 * @section 3. Orquestadores de Dominio
 */
export { ProcessPublicEvaluationSubmission } from './lib/logic/ProcessPublicEvaluationSubmission';
export { AnalyzeEvaluationVeracity } from './lib/logic/atomic/AnalyzeEvaluationVeracity';
