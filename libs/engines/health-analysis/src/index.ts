/**
 * @file libs/engines/health-analysis/src/index.ts
 * @section Cognitive Health Analysis - Master Entry Point (Barrel)
 * @description Único punto de exportación nominal autorizado para el motor de inferencia
 * cognitiva multi-proveedor (`GROQ`, `OPENROUTER`, `GOOGLE_GEMINI`, `HUGGING_FACE`) y
 * análisis de salud algorítmica bajo arquitectura Source-First.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Mantenibilidad y Rendimiento).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

export const MODULE_HEALTH_ANALYSIS_ENGINE_VERSION = '1.6.0';

export { AIProviderSchema, InferenceResponseSchema } from './lib/schemas/Inference.schema';
export type { IInferenceResponse, TAIProvider } from './lib/schemas/Inference.schema';

export { InferenceRequestSchema } from './lib/schemas/InferenceRequest.schema';
export type { IInferenceRequest } from './lib/schemas/InferenceRequest.schema';

export {
  OpenAICompatibleDriverOptionsSchema,
  OpenAICompatibleProviderSchema,
} from './lib/providers/schemas/OpenAICompatibleInferenceDriver.schema';
export type {
  IOpenAICompatibleDriverOptions,
  IOpenAICompatibleDriverOptionsInput,
  IOpenAICompatibleRateLimitSnapshot,
  IOpenAICompatibleTokenUsageSnapshot,
  TOpenAICompatibleProvider,
} from './lib/providers/schemas/OpenAICompatibleInferenceDriver.schema';

export { BrainOrchestrator, CognitiveReasoningOrchestrator } from './lib/logic/BrainOrchestrator';
export {
  AnalyzeSystemHealthInference,
  analyzeSystemHealthInference,
} from './lib/logic/AnalyzeSystemHealthInference';

export {
  ExecuteInferenceWithFailover,
  type IExecuteInferenceWithFailoverParameters,
} from './lib/logic/atomic/ExecuteInferenceWithFailover';

export {
  COGNITIVE_PHYSICAL_PROVIDER_PRIORITY,
  DetermineIntelligenceDriver,
  determineIntelligenceDriver,
  IsCognitiveProviderConfigured,
  ResolveActiveCognitiveProvidersChain,
  ResolveDefaultCognitiveProvider,
  ResolveSecondaryFailoverProvider,
  type IInferenceExecutionOptions,
  type TInferenceDriverAction,
  type TPhysicalCognitiveProvider,
} from './lib/logic/IntelligenceProviderFactory';

export { ValidateCognitiveAdn } from './lib/logic/atomic/ValidateCognitiveAdn';
export { ExecuteOpenAICompatibleInference } from './lib/providers/OpenAICompatibleInferenceDriver';
