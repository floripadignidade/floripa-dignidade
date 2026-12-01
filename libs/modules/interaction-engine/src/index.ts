/**
 * @file libs/modules/interaction-engine/src/index.ts
 * @section Interaction Engine - Package Entry Point (Master Barrel)
 * @description Único punto de exportación nominal autorizado para `@floripa-dignidade/interaction-engine`.
 * Centraliza contratos inmutables, resolución i18n, procesador ISO 20488, cola offline,
 * transporte cloud y el hook cliente `usePublicReaction`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO 20488.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

/**
 * @version 1.2.0
 * Estatus: Sincronizado con package.json bajo estándar OEDP-V18.1.
 */
export const MODULE_INTERACTION_ENGINE_VERSION = '1.2.0';

/**
 * @section Contratos Estructurales e Identificadores Nominales
 */
export {
  EmoticonIntentionSchema,
  PublicReactionIdentifierSchema,
  PublicReactionSchema,
  TargetEntityIdentifierSchema,
} from './lib/schemas/PublicReaction.schema';
export type {
  IPublicReaction,
  TEmoticonIntention,
  TPublicReactionIdentifier,
  TTargetEntityIdentifier,
} from './lib/schemas/PublicReaction.schema';

/**
 * @section Internacionalización (ADR 0030)
 */
export { InteractionEngineI18nSchema } from './lib/i18n/InteractionEngineI18n.schema';
export type { IInteractionEngineI18n } from './lib/i18n/InteractionEngineI18n.schema';
export { ResolveInteractionDictionary } from './lib/i18n/ResolveInteractionDictionary';

/**
 * @section Orquestación, Lógica Pura y Resiliencia Offline
 */
export { ProcessPublicReactionTransaction } from './lib/logic/ProcessPublicReactionTransaction';
export type { IProcessedPublicReaction } from './lib/logic/ProcessPublicReactionTransaction';

export { BuildPublicReactionPayload } from './lib/logic/atomic/BuildPublicReactionPayload';
export type { IRawPublicReactionPayload } from './lib/logic/atomic/BuildPublicReactionPayload';

export { CalculateOptimisticConsensus } from './lib/logic/atomic/CalculateOptimisticConsensus';

export { ExecutePublicReactionFlow } from './lib/logic/atomic/ExecutePublicReactionFlow';
export { ExecuteReactionParametersSchema } from './lib/logic/atomic/ExecutePublicReactionFlowHelpers';
export type {
  IExecuteReactionFlowResult,
  IExecuteReactionParameters,
} from './lib/logic/atomic/ExecutePublicReactionFlowHelpers';

export {
  ClearOfflineReactionsQueueAction,
  EnqueueOfflineReactionAction,
  QueuedOfflineReactionSchema,
  ReadPendingOfflineReactionsAction,
  RemoveOfflineReactionAction,
} from './lib/logic/atomic/OfflineReactionQueueStorage';
export type { IQueuedOfflineReaction } from './lib/logic/atomic/OfflineReactionQueueStorage';

export { ReconcilePendingOfflineReactions } from './lib/logic/atomic/ReconcilePendingOfflineReactions';
export type {
  IOfflineReconciliationSummary,
  IReconcileOfflineReactionsOptions,
} from './lib/logic/atomic/ReconcilePendingOfflineReactions';

export { TransmitPublicReactionToCloud } from './lib/logic/atomic/TransmitPublicReactionToCloud';

/**
 * @section Conectores React de Interfaz
 */
export { usePublicReaction } from './lib/logic/hooks/usePublicReaction';
export type {
  IUsePublicReactionOptions,
  IUsePublicReactionResult,
} from './lib/logic/hooks/usePublicReaction';
export { NormalizeOptimisticImpactScore } from './lib/logic/hooks/usePublicReactionHelpers';
