/**
 * @file libs/engines/adversarial-simulation-engine/src/index.ts
 * @section Adversarial Simulation Engine - Package Entry Point (Barrel)
 * @description Único punto de exportación autorizado para el motor de simulación
 * adversaria en memoria. Expone contratos Zod, generadores de vectores, simulador
 * estructural, exportador Shannon AI y orquestador bajo doctrina Source-First.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

/** Versión técnica sincronizada con `package.json`. */
export const ADVERSARIAL_SIMULATION_ENGINE_VERSION = '1.4.0';

/**
 * @section 1. Contratos Estructurales (SSOT)
 */
export {
  AdversarialAttackCategorySchema,
  AdversarialVulnerabilitySchema,
  ThreatSeverityLevelSchema,
} from './lib/schemas/AdversarialVulnerability.schema';

export type {
  IAdversarialVulnerability,
  TAdversarialAttackCategory,
  TThreatSeverityLevel,
} from './lib/schemas/AdversarialVulnerability.schema';

export { ForensicAuditReportSchema } from './lib/schemas/ForensicAuditReport.schema';

export type { IForensicAuditReport } from './lib/schemas/ForensicAuditReport.schema';

export { AdversarialPayloadSchema } from './lib/generators/schemas/AdversarialPayload.schema';

export type { IAdversarialPayload } from './lib/generators/schemas/AdversarialPayload.schema';

export { AdversarialSimulationI18nSchema } from './lib/i18n/AdversarialSimulationI18n.schema';

export type { IAdversarialSimulationI18n } from './lib/i18n/AdversarialSimulationI18n.schema';

/**
 * @section 2. Generadores de Vectores Adversarios
 */
export { GenerateSqlInjectionPayload } from './lib/generators/GenerateSqlInjectionPayload';
export { GenerateCrossSiteScriptingPayload } from './lib/generators/GenerateCrossSiteScriptingPayload';
export { LoadAdversarialArsenal } from './lib/generators/atomic/LoadAdversarialArsenal';

/**
 * @section 3. Simuladores, Adaptadores y Orquestadores
 */
export { ExecuteAdversarialFuzzing } from './lib/simulators/ExecuteAdversarialFuzzing';
export type { IExecuteAdversarialFuzzingParameters } from './lib/simulators/ExecuteAdversarialFuzzing';

export { ExportShannonForensicReport } from './lib/adapters/ExportShannonForensicReport';
export { MapReportToShannonPayload } from './lib/adapters/atomic/MapReportToShannonPayload';

export { ConsolidateForensicReport } from './lib/orchestrators/atomic/ConsolidateForensicReport';
export type { IConsolidationParameters } from './lib/orchestrators/atomic/ConsolidateForensicReport';

export { EvaluateAuditIntegrityVerdict } from './lib/orchestrators/atomic/EvaluateAuditIntegrityVerdict';
export { ExecuteSecurityAuditPipeline } from './lib/orchestrators/ExecuteSecurityAuditPipeline';

export type {
  ITargetAduanaDefinition,
  ITargetSchemaDefinition,
} from './lib/orchestrators/ExecuteSecurityAuditPipeline';
