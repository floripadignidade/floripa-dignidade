/**
 * @file scripts/src/record-verbose-journal.ts
 * @section Scripts & Automation - Verbose Journal CLI Runner
 * @description Disparador de terminal encargado de registrar sesiones inmutables
 * de ingeniería en `.docs/04-registro-historico/session-ledger.jsonl` y regenerar
 * `.docs/04-registro-historico/BITACORA_HIDRATACION.md` mediante `@floripa-dignidade/context-snapshot-engine`.
 * Soporta captura interactiva por consola y ejecución declarativa por banderas.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import process, {
  stdin as standardInputReference,
  stdout as standardOutputReference,
} from 'node:process';
import * as readlinePromises from 'node:readline/promises';

import {
  AppendVerboseJournalEntry,
  CreateNodeContextEnvironmentAdapter,
  type IContextEnvironmentPort,
  type IVerboseJournalEntry,
  VerboseJournalEntrySchema,
} from '@floripa-dignidade/context-snapshot-engine';
import {
  GlobalBaseException,
  InternalSystemException,
  ValidationException,
} from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  GenerateCorrelationIdentifier,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ReportForensicException,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

const SCRIPT_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('VERBOSE_JOURNAL_CLI_RUNNER');
const TRIGGER_OPERATION_CODE = OperationCodeSchema.parse('CLI_VERBOSE_JOURNAL_TRIGGERED');
const RECORD_OPERATION_CODE = OperationCodeSchema.parse('RECORD_VERBOSE_JOURNAL_ENTRY');
const COMPLETED_OPERATION_CODE = OperationCodeSchema.parse('VERBOSE_JOURNAL_ENTRY_RECORDED');
const FAILED_OPERATION_CODE = OperationCodeSchema.parse('VERBOSE_JOURNAL_RECORDING_FAILED');

type TVerificationGateStatusLiteral = 'PASSED' | 'FAILED' | 'NOT_RUN';
type TApparatusChangeActionLiteral = 'CREATED' | 'MODIFIED' | 'DELETED' | 'VERIFIED';

const VALID_GATE_STATUS_SET: ReadonlySet<string> = new Set(['PASSED', 'FAILED', 'NOT_RUN']);
const VALID_CHANGE_ACTION_SET: ReadonlySet<string> = new Set([
  'CREATED',
  'MODIFIED',
  'DELETED',
  'VERIFIED',
]);

const EPHEMERAL_NOISE_PREFIXES_COLLECTION: readonly string[] = Object.freeze([
  '.cache/',
  'cache/',
  'dist/',
  '.next/',
  'coverage/',
  'tmp/',
  '.husky/_/',
]);

const EPHEMERAL_NOISE_EXTENSIONS_COLLECTION: readonly string[] = Object.freeze([
  '.tsbuildinfo',
  '.map',
]);

const isEphemeralNoisePathBoolean = (rawPathLiteral: string): boolean => {
  const normalizedPathLiteral = rawPathLiteral.replace(/\\/g, '/').replace(/^\/+/, '');
  if (normalizedPathLiteral.length === 0) {
    return true;
  }

  if (
    EPHEMERAL_NOISE_PREFIXES_COLLECTION.some(
      (prefixLiteral) =>
        normalizedPathLiteral === prefixLiteral.slice(0, -1) ||
        normalizedPathLiteral.startsWith(prefixLiteral),
    )
  ) {
    return true;
  }

  return EPHEMERAL_NOISE_EXTENSIONS_COLLECTION.some((extensionLiteral) =>
    normalizedPathLiteral.endsWith(extensionLiteral),
  );
};

const collectFlagsMap = (
  commandArgumentsCollection: readonly string[],
): ReadonlyMap<string, readonly string[]> => {
  const mutableFlagsMap = new Map<string, string[]>();
  for (const argumentLiteral of commandArgumentsCollection) {
    if (!argumentLiteral.startsWith('--')) continue;
    const strippedLiteral = argumentLiteral.slice(2);
    const separatorIndexNumeric = strippedLiteral.indexOf('=');
    const keyLiteral =
      separatorIndexNumeric >= 0
        ? strippedLiteral.slice(0, separatorIndexNumeric)
        : strippedLiteral;
    const valueLiteral =
      separatorIndexNumeric >= 0 ? strippedLiteral.slice(separatorIndexNumeric + 1) : 'true';
    const existingCollection = mutableFlagsMap.get(keyLiteral) ?? [];
    existingCollection.push(valueLiteral);
    mutableFlagsMap.set(keyLiteral, existingCollection);
  }
  return mutableFlagsMap;
};

const readSingleFlagLiteral = (
  flagsMap: ReadonlyMap<string, readonly string[]>,
  flagKeyLiteral: string,
): string | undefined => flagsMap.get(flagKeyLiteral)?.[0]?.trim();

const splitSemicolonList = (rawTextLiteral: string): readonly string[] =>
  rawTextLiteral
    .split(';')
    .map((itemLiteral) => itemLiteral.trim())
    .filter(Boolean);

const parseDecisionsCollection = (rawDecisionsCollection: readonly string[]) =>
  rawDecisionsCollection
    .map((entryLiteral) => entryLiteral.split('::'))
    .filter((partsCollection) => partsCollection.length >= 2)
    .map(([decisionLiteral, rationaleLiteral, rejectedLiteral]) => ({
      decisionLiteral: (decisionLiteral ?? '').trim(),
      rationaleLiteral: (rationaleLiteral ?? '').trim(),
      rejectedAlternativesCollection: rejectedLiteral
        ? rejectedLiteral
            .split('|')
            .map((itemLiteral) => itemLiteral.trim())
            .filter(Boolean)
        : [],
    }));

const parseDeltaCollection = (
  rawDeltaCollection: readonly string[],
  gitAffectedPathsCollection: readonly string[],
) => {
  if (rawDeltaCollection.length === 0) {
    return gitAffectedPathsCollection
      .filter((relativePathLiteral) => !isEphemeralNoisePathBoolean(relativePathLiteral))
      .map((relativePathLiteral) => ({
        relativePathLiteral,
        changeActionLiteral: 'MODIFIED' as const,
        summaryLiteral: 'Actualización detectada en el árbol activo durante la sesión.',
      }));
  }

  return rawDeltaCollection
    .map((entryLiteral) => entryLiteral.split('::'))
    .filter((partsCollection) => partsCollection.length >= 3)
    .map(([actionLiteral, relativePathLiteral, summaryLiteral]) => {
      const normalizedActionLiteral = (actionLiteral ?? '').trim().toUpperCase();
      const changeActionLiteral: TApparatusChangeActionLiteral = VALID_CHANGE_ACTION_SET.has(
        normalizedActionLiteral,
      )
        ? (normalizedActionLiteral as TApparatusChangeActionLiteral)
        : 'MODIFIED';
      return {
        relativePathLiteral: (relativePathLiteral ?? '').trim(),
        changeActionLiteral,
        summaryLiteral: (summaryLiteral ?? '').trim(),
      };
    })
    .filter((deltaItem) => !isEphemeralNoisePathBoolean(deltaItem.relativePathLiteral));
};

const resolveGateStatusLiteral = (
  flagsMap: ReadonlyMap<string, readonly string[]>,
  flagKeyLiteral: string,
  defaultStatusLiteral: TVerificationGateStatusLiteral,
): TVerificationGateStatusLiteral => {
  const candidateLiteral = readSingleFlagLiteral(flagsMap, flagKeyLiteral)?.toUpperCase();
  return candidateLiteral && VALID_GATE_STATUS_SET.has(candidateLiteral)
    ? (candidateLiteral as TVerificationGateStatusLiteral)
    : defaultStatusLiteral;
};

const buildVerificationGatesSnapshot = (flagsMap: ReadonlyMap<string, readonly string[]>) => {
  const defaultStatusLiteral: TVerificationGateStatusLiteral = flagsMap.has('all-gates-passed')
    ? 'PASSED'
    : 'NOT_RUN';
  return {
    typecheckStatusLiteral: resolveGateStatusLiteral(
      flagsMap,
      'gate-typecheck',
      defaultStatusLiteral,
    ),
    lintStatusLiteral: resolveGateStatusLiteral(flagsMap, 'gate-lint', defaultStatusLiteral),
    formatCheckStatusLiteral: resolveGateStatusLiteral(
      flagsMap,
      'gate-format',
      defaultStatusLiteral,
    ),
    weaverBuildStatusLiteral: resolveGateStatusLiteral(
      flagsMap,
      'gate-weaver',
      defaultStatusLiteral,
    ),
    unitTestsStatusLiteral: resolveGateStatusLiteral(flagsMap, 'gate-unit', defaultStatusLiteral),
    portalBuildStatusLiteral: resolveGateStatusLiteral(
      flagsMap,
      'gate-portal',
      defaultStatusLiteral,
    ),
    cmsBuildStatusLiteral: resolveGateStatusLiteral(flagsMap, 'gate-cms', defaultStatusLiteral),
  };
};

const resolveTextInputAction = async (
  terminalInterface: readlinePromises.Interface | null,
  providedValueLiteral: string | undefined,
  promptLabelLiteral: string,
): Promise<string> => {
  if (providedValueLiteral && providedValueLiteral.length > 0) return providedValueLiteral;
  if (terminalInterface === null) return '';
  return (await terminalInterface.question(promptLabelLiteral)).trim();
};

const collectListInputAction = async (
  flagsMap: ReadonlyMap<string, readonly string[]>,
  terminalInterface: readlinePromises.Interface | null,
  singleKeyLiteral: string,
  bulkKeyLiteral: string,
  promptLabelLiteral: string,
): Promise<readonly string[]> => {
  const directCollection = flagsMap.get(singleKeyLiteral) ?? [];
  const bulkValueLiteral = readSingleFlagLiteral(flagsMap, bulkKeyLiteral);
  if (directCollection.length > 0 || bulkValueLiteral !== undefined) {
    return [...directCollection, ...(bulkValueLiteral ? splitSemicolonList(bulkValueLiteral) : [])];
  }
  if (terminalInterface === null) return [];
  const answerLiteral = (await terminalInterface.question(promptLabelLiteral)).trim();
  return answerLiteral ? splitSemicolonList(answerLiteral) : [];
};

const buildCandidateJournalEntryAction = async (
  environmentPort: IContextEnvironmentPort,
  flagsMap: ReadonlyMap<string, readonly string[]>,
  terminalInterface: readlinePromises.Interface | null,
  correlationIdentifier: CorrelationIdentifier,
): Promise<unknown> => {
  const gitContextSnapshot = await environmentPort.readGitContextAction();
  if (terminalInterface !== null) {
    console.warn(
      `\n[BITÁCORA VERBOSA]: Rama=${gitContextSnapshot.branchNameLiteral} | ` +
        `Commit=${gitContextSnapshot.commitShaLiteral} | ` +
        `Cambios Git=${gitContextSnapshot.dirtyAndAffectedPathsCollection.length}`,
    );
  }
  const milestonePhaseLiteral = await resolveTextInputAction(
    terminalInterface,
    readSingleFlagLiteral(flagsMap, 'phase'),
    '\nFase o hito (ej. "OLA 0 - Paso 0.D"): ',
  );
  const objectiveLiteral = await resolveTextInputAction(
    terminalInterface,
    readSingleFlagLiteral(flagsMap, 'objective'),
    'Objetivo cumplido (mín. 10 caracteres): ',
  );
  const rawDecisionsCollection = await collectListInputAction(
    flagsMap,
    terminalInterface,
    'decision',
    'decisions',
    'Decisiones ("decisión::razón", ";" para varias, opcional): ',
  );
  const invariantsCollection = await collectListInputAction(
    flagsMap,
    terminalInterface,
    'invariant',
    'invariants',
    'Invariantes anti-regresión (";" para varios, mín. 1): ',
  );
  const rawDeltaCollection = flagsMap.get('delta') ?? [];
  const nextFocusCommandLiteral = await resolveTextInputAction(
    terminalInterface,
    readSingleFlagLiteral(flagsMap, 'next'),
    'Siguiente comando de hidratación (ej. "pnpm context:hydrate"): ',
  );
  const pendingRisksCollection = await collectListInputAction(
    flagsMap,
    terminalInterface,
    'risk',
    'risks',
    'Riesgos o bloqueos pendientes (";" para varios, opcional): ',
  );

  return {
    sessionIdentifier: correlationIdentifier,
    recordedAtTimestampISO: new Date().toISOString(),
    gitCommitShaLiteral: gitContextSnapshot.commitShaLiteral,
    branchNameLiteral: gitContextSnapshot.branchNameLiteral,
    milestonePhaseLiteral,
    objectiveLiteral,
    architecturalDecisionsCollection: parseDecisionsCollection(rawDecisionsCollection),
    invariantsToPreserveCollection: invariantsCollection,
    apparatusDeltaCollection: parseDeltaCollection(
      rawDeltaCollection,
      gitContextSnapshot.dirtyAndAffectedPathsCollection,
    ),
    verificationGatesSnapshot: buildVerificationGatesSnapshot(flagsMap),
    nextFocusCommandLiteral,
    pendingRisksOrBlockersCollection: pendingRisksCollection,
  };
};

/**
 * Valida la entrada contra `VerboseJournalEntrySchema` y persiste la sesión en disco bajo medición SRE.
 *
 * @param environmentPort - Adaptador físico del entorno de trabajo y sistema de archivos.
 * @param candidateEntrySnapshot - Borrador ensamblado a validar contra el contrato de bitácora.
 * @param correlationIdentifier - Identificador UUID v4 de trazabilidad distribuida.
 * @returns {Promise<IVerboseJournalEntry>} Entrada sellada e inmutable registrada en el ledger.
 * @throws {ValidationException} Si el borrador incumple el contrato `VerboseJournalEntrySchema`.
 * @throws {InternalSystemException} Si ocurre un fallo físico al escribir el ledger o Markdown.
 */
const persistJournalEntryWithValidationAction = async (
  environmentPort: IContextEnvironmentPort,
  candidateEntrySnapshot: unknown,
  correlationIdentifier: CorrelationIdentifier,
): Promise<IVerboseJournalEntry> => {
  const validationResult = VerboseJournalEntrySchema.safeParse(candidateEntrySnapshot);
  if (!validationResult.success) {
    const validationException = new ValidationException('VERBOSE_JOURNAL_INPUT_INVALID', {
      validationIssuesCollection: validationResult.error.flatten(),
      correlationIdentifier,
    });
    ReportForensicException(validationException, correlationIdentifier);
    throw validationException;
  }

  return await TraceExecutionTime(
    SCRIPT_MODULE_IDENTIFIER,
    RECORD_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<IVerboseJournalEntry> => {
      try {
        const persistedEntrySnapshot = await AppendVerboseJournalEntry(
          environmentPort.workspaceRootAbsolutePathLiteral,
          environmentPort.fileSystemPort,
          validationResult.data,
        );
        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: SCRIPT_MODULE_IDENTIFIER,
          operationCodeLiteral: COMPLETED_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: 'Sesión registrada en bitácora verbosa y Markdown regenerado.',
          semanticIntentTag: 'VERBOSE_JOURNAL_ENTRY_APPENDED',
          contextMetadataSnapshot: Object.freeze({
            sessionIdentifier: persistedEntrySnapshot.sessionIdentifier,
            milestonePhaseLiteral: persistedEntrySnapshot.milestonePhaseLiteral,
            invariantsCountQuantity: persistedEntrySnapshot.invariantsToPreserveCollection.length,
          }),
        });
        return persistedEntrySnapshot;
      } catch (caughtError: unknown) {
        if (caughtError instanceof GlobalBaseException) throw caughtError;
        const originalErrorLiteral =
          caughtError instanceof Error ? caughtError.message : String(caughtError);
        throw new InternalSystemException('VERBOSE_JOURNAL_PERSISTENCE_FAILURE', {
          originalErrorLiteral,
          correlationIdentifier,
        });
      }
    },
  );
};

/**
 * Orquesta el ciclo completo del comando `pnpm journal:log` y retorna códigos de salida deterministas.
 */
const executeVerboseJournalCommandAction = async (): Promise<void> => {
  const correlationIdentifier = GenerateCorrelationIdentifier();
  const flagsMap = collectFlagsMap(process.argv.slice(2));
  const isInteractiveBoolean =
    !flagsMap.has('non-interactive') && Boolean(standardInputReference.isTTY);
  const terminalInterface = isInteractiveBoolean
    ? readlinePromises.createInterface({
        input: standardInputReference,
        output: standardOutputReference,
      })
    : null;

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'INFO',
    moduleIdentifierLiteral: SCRIPT_MODULE_IDENTIFIER,
    operationCodeLiteral: TRIGGER_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral: 'Iniciando registro en bitácora verbosa de hidratación.',
    semanticIntentTag: 'CLI_VERBOSE_JOURNAL_START',
    contextMetadataSnapshot: Object.freeze({ isInteractiveBoolean }),
  });

  try {
    const environmentPort = CreateNodeContextEnvironmentAdapter();
    const candidateEntrySnapshot = await buildCandidateJournalEntryAction(
      environmentPort,
      flagsMap,
      terminalInterface,
      correlationIdentifier,
    );
    const persistedEntrySnapshot = await persistJournalEntryWithValidationAction(
      environmentPort,
      candidateEntrySnapshot,
      correlationIdentifier,
    );
    console.warn(
      `\n✔ [BITÁCORA ACTUALIZADA]: ${persistedEntrySnapshot.milestonePhaseLiteral} | ` +
        `Sesión=${persistedEntrySnapshot.sessionIdentifier}\n` +
        `  ↳ Ledger: .docs/04-registro-historico/session-ledger.jsonl\n` +
        `  ↳ Bitácora: .docs/04-registro-historico/BITACORA_HIDRATACION.md\n`,
    );
    process.exit(0);
  } catch (caughtExecutionError: unknown) {
    const errorDescriptionLiteral =
      caughtExecutionError instanceof Error
        ? caughtExecutionError.message
        : String(caughtExecutionError);
    const isValidationErrorBoolean = caughtExecutionError instanceof ValidationException;
    void EmitTelemetrySignal({
      occurrenceTimestampISO: new Date().toISOString(),
      severityLevelLiteral: isValidationErrorBoolean ? 'WARNING' : 'CRITICAL',
      moduleIdentifierLiteral: SCRIPT_MODULE_IDENTIFIER,
      operationCodeLiteral: FAILED_OPERATION_CODE,
      correlationIdentifier,
      messageContentLiteral: `Fallo al registrar sesión en bitácora: ${errorDescriptionLiteral}`,
      semanticIntentTag: 'CLI_VERBOSE_JOURNAL_FAULT',
      contextMetadataSnapshot: Object.freeze({ errorDescriptionLiteral }),
    });
    console.error(`\n✖ [VERBOSE_JOURNAL_FAILURE]: ${errorDescriptionLiteral}\n`);
    process.exit(1);
  } finally {
    terminalInterface?.close();
  }
};

void executeCommandLineRunnerAction();

async function executeCommandLineRunnerAction(): Promise<void> {
  await executeVerboseJournalCommandAction();
}
