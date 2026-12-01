/**
 * @file libs/engines/context-snapshot-engine/src/lib/schemas/ContextSnapshot.schema.ts
 * @section Context Snapshot Engine - Core Structural Contracts (SSOT)
 * @description Contratos Zod inmutables para solicitudes de snapshots granulares de
 * hidratación, esqueletos AST extraídos vía TypeScript Compiler API, presupuesto de tokens,
 * redacción de secretos y entradas de Bitácora Verbosa entre sesiones.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ISO/IEC 25010).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 27001, ISO/IEC 42010 y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

/**
 * @name ContextSnapshotModeSchema
 * @description Modos operativos soportados para humanos/chats y agentes autónomos (IA).
 */
export const ContextSnapshotModeSchema = z
  .enum(['HYDRATION_BOOTSTRAP', 'SURGICAL_FOCUS', 'SKELETON_ONLY', 'AI_HEALING_MINIMAL'])
  .describe('Modo de ensamblaje y compresión semántica del snapshot de contexto.');

export type TContextSnapshotMode = z.infer<typeof ContextSnapshotModeSchema>;

/**
 * @name ContextSnapshotOutputFormatSchema
 * @description Formatos de salida para consumo humano (Markdown/TXT) o máquina (JSON).
 */
export const ContextSnapshotOutputFormatSchema = z
  .enum(['MARKDOWN', 'TEXT', 'JSON'])
  .describe('Formato de serialización del artefacto de contexto generado.');

export type TContextSnapshotOutputFormat = z.infer<typeof ContextSnapshotOutputFormatSchema>;

/**
 * @name ContextSnapshotRequestSchema
 * @description Contrato Zod inmutable para parametrizar cualquier generación granular.
 */
export const ContextSnapshotRequestSchema = z
  .object({
    snapshotModeLiteral: ContextSnapshotModeSchema.default('HYDRATION_BOOTSTRAP'),
    outputFormatLiteral: ContextSnapshotOutputFormatSchema.default('MARKDOWN'),
    focusTargetsCollection: z
      .array(z.string().trim().min(1))
      .readonly()
      .default([])
      .describe('Rutas relativas, nombres de workspace Nx o rutas Next.js con código íntegro.'),
    dependencyDepthQuantity: z
      .number()
      .int()
      .min(0)
      .max(3)
      .default(1)
      .describe('Niveles de expansión automática hacia dependencias, consumidores y tests espejo.'),
    isGitAffectedIncludedBoolean: z
      .boolean()
      .default(true)
      .describe('Incluye archivos modificados o sin commitear en Git dentro del foco completo.'),
    isDocumentationIncludedBoolean: z
      .boolean()
      .default(true)
      .describe('Incluye estándares canónicos relevantes y la Bitácora Verbosa en Capa 0.'),
    maximumTokenBudgetQuantity: z
      .number()
      .int()
      .min(4_000)
      .max(800_000)
      .default(120_000)
      .describe('Límite máximo de tokens estimado para evitar saturación de ventana.'),
    sessionObjectiveLiteral: z
      .string()
      .trim()
      .max(500)
      .optional()
      .describe('Objetivo explícito de la sesión que se inyecta en la Cápsula de Hidratación.'),
    correlationIdentifier: z
      .string()
      .trim()
      .uuid()
      .optional()
      .describe('Identificador UUID v4 opcional para trazabilidad distribuida de la ejecución.'),
  })
  .readonly()
  .describe('Parámetros de entrada validados para generar un snapshot granular.');

export type IContextSnapshotRequestInput = z.input<typeof ContextSnapshotRequestSchema>;
export type IContextSnapshotRequest = z.output<typeof ContextSnapshotRequestSchema>;

/**
 * @name AstSymbolCategorySchema
 * @description Taxonomía de símbolos extraídos desde la TypeScript Compiler API.
 */
export const AstSymbolCategorySchema = z
  .enum([
    'ZOD_SCHEMA',
    'INTERFACE',
    'TYPE_ALIAS',
    'FUNCTION_OR_HOOK',
    'REACT_COMPONENT',
    'CLASS',
    'CONSTANT',
    'NEXTJS_ROUTE_EXPORT',
  ])
  .describe('Clasificación sintáctica de un símbolo TypeScript exportado.');

export type TAstSymbolCategory = z.infer<typeof AstSymbolCategorySchema>;

/**
 * @name AstExtractedFileSkeletonSchema
 * @description Representación estructural sin cuerpos de implementación para Capa 2.
 */
export const AstExtractedFileSkeletonSchema = z
  .object({
    relativePathLiteral: z.string().trim().min(1),
    workspaceIdentifierLiteral: z.string().trim().min(1),
    fileSectionSummaryLiteral: z.string().optional(),
    internalWorkspaceImportsCollection: z.array(z.string()).readonly(),
    exportedSymbolsCollection: z
      .array(
        z
          .object({
            symbolNameLiteral: z.string().min(1),
            symbolCategoryLiteral: AstSymbolCategorySchema,
            signatureLiteral: z.string().min(1),
            semanticDescriptionLiteral: z.string().optional(),
          })
          .readonly(),
      )
      .readonly(),
    skeletonCodeLiteral: z.string(),
    originalLinesQuantity: z.number().int().nonnegative(),
    estimatedTokensQuantity: z.number().int().nonnegative(),
    contentSha256PrefixLiteral: z.string().length(8),
  })
  .readonly()
  .describe('Esqueleto estructural compacto de un archivo fuente o auxiliar.');

export type IAstExtractedFileSkeleton = z.infer<typeof AstExtractedFileSkeletonSchema>;

/**
 * @name VerboseJournalVerificationGateSchema
 * @description Estado verificable de compuertas de calidad de una sesión de ingeniería.
 */
export const VerboseJournalVerificationGateSchema = z
  .object({
    typecheckStatusLiteral: z.enum(['PASSED', 'FAILED', 'NOT_RUN']),
    lintStatusLiteral: z.enum(['PASSED', 'FAILED', 'NOT_RUN']),
    formatCheckStatusLiteral: z.enum(['PASSED', 'FAILED', 'NOT_RUN']),
    weaverBuildStatusLiteral: z.enum(['PASSED', 'FAILED', 'NOT_RUN']),
    unitTestsStatusLiteral: z.enum(['PASSED', 'FAILED', 'NOT_RUN']),
    portalBuildStatusLiteral: z.enum(['PASSED', 'FAILED', 'NOT_RUN']),
    cmsBuildStatusLiteral: z.enum(['PASSED', 'FAILED', 'NOT_RUN']),
  })
  .readonly()
  .describe('Estado de verificación de las compuertas de calidad en la sesión.');

/**
 * @name VerboseJournalEntrySchema
 * @description Registro append-only inmutable de Bitácora Verbosa para hidratar hilos futuros.
 */
export const VerboseJournalEntrySchema = z
  .object({
    sessionIdentifier: z.string().uuid(),
    recordedAtTimestampISO: z.string().datetime(),
    gitCommitShaLiteral: z.string().trim().min(7).max(40),
    branchNameLiteral: z.string().trim().min(1),
    milestonePhaseLiteral: z.string().trim().min(3),
    objectiveLiteral: z.string().trim().min(10),
    architecturalDecisionsCollection: z
      .array(
        z
          .object({
            decisionLiteral: z.string().trim().min(5),
            rationaleLiteral: z.string().trim().min(5),
            rejectedAlternativesCollection: z.array(z.string()).default([]).readonly(),
          })
          .readonly(),
      )
      .readonly(),
    invariantsToPreserveCollection: z
      .array(z.string().trim().min(5))
      .min(1)
      .readonly()
      .describe('Reglas críticas que las siguientes sesiones tienen prohibido romper.'),
    apparatusDeltaCollection: z
      .array(
        z
          .object({
            relativePathLiteral: z.string().trim().min(1),
            changeActionLiteral: z.enum(['CREATED', 'MODIFIED', 'DELETED', 'VERIFIED']),
            summaryLiteral: z.string().trim().min(5),
          })
          .readonly(),
      )
      .readonly(),
    verificationGatesSnapshot: VerboseJournalVerificationGateSchema,
    nextFocusCommandLiteral: z.string().trim().min(5),
    pendingRisksOrBlockersCollection: z.array(z.string()).default([]).readonly(),
  })
  .readonly()
  .describe('Entrada inmutable de Bitácora Verbosa registrada en session-ledger.jsonl.');

export type IVerboseJournalEntry = z.infer<typeof VerboseJournalEntrySchema>;

/**
 * @name ContextSnapshotArtifactSchema
 * @description Contrato maestro de salida emitido por el motor de snapshot granular.
 */
export const ContextSnapshotArtifactSchema = z
  .object({
    artifactIdentifier: z.string().uuid(),
    correlationIdentifier: z.string().uuid(),
    generatedAtTimestampISO: z.string().datetime(),
    snapshotModeLiteral: ContextSnapshotModeSchema,
    gitBranchLiteral: z.string().min(1),
    gitCommitShaLiteral: z.string().min(1),
    dirtyFilesCollection: z.array(z.string()).readonly(),
    tokenBudgetSummary: z
      .object({
        maximumTokenBudgetQuantity: z.number().int().positive(),
        totalEstimatedTokensQuantity: z.number().int().nonnegative(),
        layerZeroTokensQuantity: z.number().int().nonnegative(),
        layerOneTokensQuantity: z.number().int().nonnegative(),
        layerTwoSkeletonTokensQuantity: z.number().int().nonnegative(),
        layerThreeFullSourceTokensQuantity: z.number().int().nonnegative(),
        wasBudgetTruncatedBoolean: z.boolean(),
        redactedSecretsCountQuantity: z.number().int().nonnegative(),
      })
      .readonly(),
    includedFullSourcePathsCollection: z.array(z.string()).readonly(),
    includedSkeletonPathsCollection: z.array(z.string()).readonly(),
    omittedDueToBudgetPathsCollection: z.array(z.string()).readonly(),
    skeletonEntriesCollection: z.array(AstExtractedFileSkeletonSchema).readonly(),
    fullSourceFilesCollection: z
      .array(
        z
          .object({
            relativePathLiteral: z.string().min(1),
            workspaceIdentifierLiteral: z.string().min(1),
            estimatedTokensQuantity: z.number().int().nonnegative(),
            contentLiteral: z.string(),
          })
          .readonly(),
      )
      .readonly(),
    renderedTextPayloadLiteral: z.string(),
  })
  .readonly()
  .describe('Artefacto consolidado en 4 capas emitido por BuildGranularContextSnapshot.');

export type IContextSnapshotArtifact = z.infer<typeof ContextSnapshotArtifactSchema>;
