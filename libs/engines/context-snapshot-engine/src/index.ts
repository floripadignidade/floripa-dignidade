/**
 * @file libs/engines/context-snapshot-engine/src/index.ts
 * @section Context Snapshot Engine - Master Entry Point (Barrel)
 * @description Único punto de exportación autorizado para el motor de snapshots
 * granulares, esqueletos AST, hidratación de sesiones y Bitácora Verbosa.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

export const CONTEXT_SNAPSHOT_ENGINE_VERSION = '1.0.0';

export {
  AstExtractedFileSkeletonSchema,
  AstSymbolCategorySchema,
  ContextSnapshotArtifactSchema,
  ContextSnapshotModeSchema,
  ContextSnapshotOutputFormatSchema,
  ContextSnapshotRequestSchema,
  VerboseJournalEntrySchema,
  VerboseJournalVerificationGateSchema,
} from './lib/schemas/ContextSnapshot.schema';

export type {
  IAstExtractedFileSkeleton,
  IContextSnapshotArtifact,
  IContextSnapshotRequest,
  IContextSnapshotRequestInput,
  IVerboseJournalEntry,
  TAstSymbolCategory,
  TContextSnapshotMode,
  TContextSnapshotOutputFormat,
} from './lib/schemas/ContextSnapshot.schema';

export type {
  IContextEnvironmentPort,
  IContextFileSystemPort,
  IDirectoryEntrySnapshot,
  IGitContextSnapshot,
} from './lib/ports/ContextEnvironmentPort';

export { CreateNodeContextEnvironmentAdapter } from './lib/adapters/NodeContextEnvironmentAdapter';
export { BuildGranularContextSnapshot } from './lib/BuildGranularContextSnapshot';
export {
  AppendVerboseJournalEntry,
  ReadVerboseJournalEntries,
  RenderVerboseJournalMarkdown,
} from './lib/journal/VerboseJournalManager';
