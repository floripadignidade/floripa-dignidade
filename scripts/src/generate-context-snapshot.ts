/**
 * @file scripts/src/generate-context-snapshot.ts
 * @section Scripts & Automation - Context Snapshot Engine CLI Runner
 * @description Disparador de línea de comandos (CLI) encargado de orquestar la generación
 * determinista de snapshots granulares de contexto e hidratación para humanos y agentes de IA.
 * Parsea banderas CLI, valida parámetros con Zod, invoca `BuildGranularContextSnapshot`
 * de `@floripa-dignidade/context-snapshot-engine` y emite telemetría SRE.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { promises as filesystemPromises } from 'node:fs';
import { dirname, resolve } from 'node:path';
import process from 'node:process';
import { z } from 'zod';

import {
  BuildGranularContextSnapshot,
  ContextSnapshotModeSchema,
  ContextSnapshotOutputFormatSchema,
} from '@floripa-dignidade/context-snapshot-engine';
import {
  EmitTelemetrySignal,
  GenerateCorrelationIdentifier,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
} from '@floripa-dignidade/telemetry';

const SCRIPT_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'CONTEXT_SNAPSHOT_CLI_RUNNER',
);

const CLI_TRIGGER_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'CLI_CONTEXT_SNAPSHOT_TRIGGERED',
);

const CLI_COMPLETED_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'CLI_CONTEXT_SNAPSHOT_COMPLETED',
);

const CLI_COLLAPSE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'CLI_CONTEXT_SNAPSHOT_COLLAPSE',
);

const NEGATED_BOOLEAN_FLAGS_MAPPING: Readonly<Record<string, string>> = Object.freeze({
  'no-affected': 'isGitAffectedIncludedBoolean',
  'no-docs': 'isDocumentationIncludedBoolean',
});

const VALUE_FLAGS_MAPPING: Readonly<Record<string, string>> = Object.freeze({
  mode: 'snapshotModeLiteral',
  format: 'outputFormatLiteral',
  depth: 'dependencyDepthQuantity',
  'max-tokens': 'maximumTokenBudgetQuantity',
  objective: 'sessionObjectiveLiteral',
  output: 'outputFilePathLiteral',
});

const ContextSnapshotCliArgumentsSchema = z
  .object({
    snapshotModeLiteral: ContextSnapshotModeSchema.default('HYDRATION_BOOTSTRAP'),
    outputFormatLiteral: ContextSnapshotOutputFormatSchema.default('MARKDOWN'),
    focusTargetsCollection: z.array(z.string().trim().min(1)).default([]),
    dependencyDepthQuantity: z.coerce.number().int().min(0).max(3).default(1),
    isGitAffectedIncludedBoolean: z.boolean().default(true),
    isDocumentationIncludedBoolean: z.boolean().default(true),
    maximumTokenBudgetQuantity: z.coerce.number().int().min(4_000).max(800_000).optional(),
    sessionObjectiveLiteral: z.string().trim().optional(),
    outputFilePathLiteral: z.string().trim().optional(),
  })
  .readonly();

type TContextSnapshotCliArguments = z.infer<typeof ContextSnapshotCliArgumentsSchema>;

const applyKeyValueFlagAction = (
  keyLiteral: string,
  valueLiteral: string,
  parsedAccumulator: Record<string, unknown>,
  focusTargetsList: string[],
): void => {
  if (keyLiteral === 'focus') {
    const splitTargets = valueLiteral
      .split(',')
      .map((target) => target.trim())
      .filter(Boolean);
    focusTargetsList.push(...splitTargets);
    return;
  }

  const targetFieldLiteral = VALUE_FLAGS_MAPPING[keyLiteral];
  if (targetFieldLiteral !== undefined) {
    parsedAccumulator[targetFieldLiteral] = valueLiteral;
  }
};

const parseRawCliArgumentsAction = (
  rawArgumentsCollection: readonly string[],
): Record<string, unknown> => {
  const parsedAccumulator: Record<string, unknown> = {};
  const focusTargetsList: string[] = [];

  for (const argumentLiteral of rawArgumentsCollection) {
    if (!argumentLiteral.startsWith('--')) continue;

    const cleanArgumentLiteral = argumentLiteral.slice(2);
    const equalsIndexNumeric = cleanArgumentLiteral.indexOf('=');

    if (equalsIndexNumeric === -1) {
      const negatedFieldLiteral = NEGATED_BOOLEAN_FLAGS_MAPPING[cleanArgumentLiteral];
      if (negatedFieldLiteral !== undefined) {
        parsedAccumulator[negatedFieldLiteral] = false;
      }
      continue;
    }

    applyKeyValueFlagAction(
      cleanArgumentLiteral.slice(0, equalsIndexNumeric),
      cleanArgumentLiteral.slice(equalsIndexNumeric + 1),
      parsedAccumulator,
      focusTargetsList,
    );
  }

  if (focusTargetsList.length > 0) {
    parsedAccumulator['focusTargetsCollection'] = focusTargetsList;
  }

  return parsedAccumulator;
};

const writeSnapshotOutputAction = async (
  renderedPayloadLiteral: string,
  outputFilePathLiteral: string | undefined,
): Promise<void> => {
  if (outputFilePathLiteral) {
    const absoluteOutputPathLiteral = resolve(process.cwd(), outputFilePathLiteral);
    await filesystemPromises.mkdir(dirname(absoluteOutputPathLiteral), { recursive: true });
    await filesystemPromises.writeFile(absoluteOutputPathLiteral, renderedPayloadLiteral, 'utf-8');
    console.warn(`\n[SNAPSHOT_EMITTED]: Artefacto persistido en: ${absoluteOutputPathLiteral}\n`);
    return;
  }

  process.stdout.write(renderedPayloadLiteral);
};

const executeCommandLineRunner = async (): Promise<void> => {
  const correlationIdentifier = GenerateCorrelationIdentifier();
  const rawArgumentsSnapshot = parseRawCliArgumentsAction(process.argv.slice(2));
  const parsedCliArguments: TContextSnapshotCliArguments =
    ContextSnapshotCliArgumentsSchema.parse(rawArgumentsSnapshot);

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'INFO',
    moduleIdentifierLiteral: SCRIPT_MODULE_IDENTIFIER,
    operationCodeLiteral: CLI_TRIGGER_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral: 'Iniciando runner CLI para generación de snapshot de contexto granular.',
    semanticIntentTag: 'CLI_CONTEXT_SNAPSHOT_START',
    contextMetadataSnapshot: Object.freeze({
      snapshotModeLiteral: parsedCliArguments.snapshotModeLiteral,
      focusTargetsCountQuantity: parsedCliArguments.focusTargetsCollection.length,
      outputFormatLiteral: parsedCliArguments.outputFormatLiteral,
    }),
  });

  try {
    const artifactSnapshot = await BuildGranularContextSnapshot({
      snapshotModeLiteral: parsedCliArguments.snapshotModeLiteral,
      outputFormatLiteral: parsedCliArguments.outputFormatLiteral,
      focusTargetsCollection: parsedCliArguments.focusTargetsCollection,
      dependencyDepthQuantity: parsedCliArguments.dependencyDepthQuantity,
      isGitAffectedIncludedBoolean: parsedCliArguments.isGitAffectedIncludedBoolean,
      isDocumentationIncludedBoolean: parsedCliArguments.isDocumentationIncludedBoolean,
      ...(parsedCliArguments.maximumTokenBudgetQuantity !== undefined && {
        maximumTokenBudgetQuantity: parsedCliArguments.maximumTokenBudgetQuantity,
      }),
      ...(parsedCliArguments.sessionObjectiveLiteral !== undefined && {
        sessionObjectiveLiteral: parsedCliArguments.sessionObjectiveLiteral,
      }),
      correlationIdentifier,
    });

    await writeSnapshotOutputAction(
      artifactSnapshot.renderedTextPayloadLiteral,
      parsedCliArguments.outputFilePathLiteral,
    );

    const budgetSummary = artifactSnapshot.tokenBudgetSummary;
    console.warn(
      `\n[CONTEXT_METRICS]: ~${budgetSummary.totalEstimatedTokensQuantity} tokens | ` +
        `Foco: ${artifactSnapshot.includedFullSourcePathsCollection.length} archivos | ` +
        `Esqueletos: ${artifactSnapshot.includedSkeletonPathsCollection.length} | ` +
        `Secretos Redactados: ${budgetSummary.redactedSecretsCountQuantity} | ` +
        `Modo: ${artifactSnapshot.snapshotModeLiteral}\n`,
    );

    void EmitTelemetrySignal({
      occurrenceTimestampISO: new Date().toISOString(),
      severityLevelLiteral: 'INFO',
      moduleIdentifierLiteral: SCRIPT_MODULE_IDENTIFIER,
      operationCodeLiteral: CLI_COMPLETED_OPERATION_CODE,
      correlationIdentifier,
      messageContentLiteral: 'Generación de snapshot de contexto completada nominalmente.',
      semanticIntentTag: 'CLI_CONTEXT_SNAPSHOT_SUCCESS',
      contextMetadataSnapshot: Object.freeze({
        totalEstimatedTokensQuantity: budgetSummary.totalEstimatedTokensQuantity,
        wasBudgetTruncatedBoolean: budgetSummary.wasBudgetTruncatedBoolean,
      }),
    });

    process.exit(0);
  } catch (caughtExecutionError: unknown) {
    const errorDescriptionLiteral =
      caughtExecutionError instanceof Error
        ? caughtExecutionError.message
        : String(caughtExecutionError);

    void EmitTelemetrySignal({
      occurrenceTimestampISO: new Date().toISOString(),
      severityLevelLiteral: 'CRITICAL',
      moduleIdentifierLiteral: SCRIPT_MODULE_IDENTIFIER,
      operationCodeLiteral: CLI_COLLAPSE_OPERATION_CODE,
      correlationIdentifier,
      messageContentLiteral: `Fallo crítico en runner CLI de snapshot: ${errorDescriptionLiteral}`,
      semanticIntentTag: 'CLI_CONTEXT_SNAPSHOT_FAULT',
      contextMetadataSnapshot: Object.freeze({ errorDescriptionLiteral }),
    });

    console.error(`\n[CRITICAL_SNAPSHOT_FAILURE]: ${errorDescriptionLiteral}\n`);
    process.exit(1);
  }
};

void executeCommandLineRunner();
