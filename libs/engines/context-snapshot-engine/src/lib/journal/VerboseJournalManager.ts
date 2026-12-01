/**
 * @file libs/engines/context-snapshot-engine/src/lib/journal/VerboseJournalManager.ts
 * @section Context Snapshot Engine - Verbose Session Journal & Hydration Capsule (Atom)
 * @description Gestiona el ledger append-only `.docs/04-registro-historico/session-ledger.jsonl`
 * validado por `VerboseJournalEntrySchema`, regenera `.docs/04-registro-historico/BITACORA_HIDRATACION.md`
 * y produce la Cápsula de Hidratación (Capa 0) para dar continuidad total entre hilos de IA.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ISO/IEC 42010).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { join } from 'node:path';

import { ValidationException } from '@floripa-dignidade/exceptions';

import { RedactSensitiveSecrets } from '../pipeline/RedactSensitiveSecrets';
import type { IContextFileSystemPort } from '../ports/ContextEnvironmentPort';
import {
  type IVerboseJournalEntry,
  VerboseJournalEntrySchema,
} from '../schemas/ContextSnapshot.schema';

const JOURNAL_DIRECTORY_RELATIVE_PATH_LITERAL = '.docs/04-registro-historico';
const JOURNAL_LEDGER_RELATIVE_PATH_LITERAL = '.docs/04-registro-historico/session-ledger.jsonl';
const JOURNAL_MARKDOWN_RELATIVE_PATH_LITERAL =
  '.docs/04-registro-historico/BITACORA_HIDRATACION.md';

const parseJsonLineSafelyAction = (trimmedLineLiteral: string): unknown => {
  try {
    return JSON.parse(trimmedLineLiteral) as unknown;
  } catch {
    return undefined;
  }
};

const formatEntrySectionLiteral = (entrySnapshot: IVerboseJournalEntry): string => {
  const decisionsTextLiteral = entrySnapshot.architecturalDecisionsCollection
    .map(
      (decisionSnapshot) =>
        `- **Decisión:** ${decisionSnapshot.decisionLiteral}\n  - *Razón:* ${decisionSnapshot.rationaleLiteral}`,
    )
    .join('\n');

  const invariantsTextLiteral = entrySnapshot.invariantsToPreserveCollection
    .map((invariantLiteral) => `- [INVARIANT] ${invariantLiteral}`)
    .join('\n');

  const deltaTextLiteral = entrySnapshot.apparatusDeltaCollection
    .map(
      (deltaSnapshot) =>
        `- \`${deltaSnapshot.changeActionLiteral}\` \`${deltaSnapshot.relativePathLiteral}\`: ${deltaSnapshot.summaryLiteral}`,
    )
    .join('\n');

  const gatesEntriesLiteral = Object.entries(entrySnapshot.verificationGatesSnapshot)
    .map(
      ([gateKeyLiteral, gateStatusLiteral]) => `- \`${gateKeyLiteral}\`: \`${gateStatusLiteral}\``,
    )
    .join('\n');

  return [
    `## [${entrySnapshot.recordedAtTimestampISO}] ${entrySnapshot.milestonePhaseLiteral} (\`${entrySnapshot.gitCommitShaLiteral}\`)`,
    `- **Identificador de Sesión:** \`${entrySnapshot.sessionIdentifier}\``,
    `- **Objetivo:** ${entrySnapshot.objectiveLiteral}`,
    `- **Rama:** \`${entrySnapshot.branchNameLiteral}\``,
    '### Decisiones y Razonamiento',
    decisionsTextLiteral || '- Ninguna registrada.',
    '### Invariantes Anti-Regresión (Prohibido Romper)',
    invariantsTextLiteral,
    '### Aparatos Tocados',
    deltaTextLiteral || '- Ninguno.',
    '### Compuertas de Verificación Registradas',
    gatesEntriesLiteral,
    `- **Siguiente Comando de Hidratación:** \`${entrySnapshot.nextFocusCommandLiteral}\``,
  ].join('\n');
};

/**
 * Lee y valida las entradas registradas en el ledger de sesiones sin colapsar ante líneas corruptas.
 *
 * @param workspaceRootAbsolutePathLiteral - Raíz absoluta del monorepo.
 * @param fileSystemPort - Puerto de acceso al sistema de archivos.
 * @returns {Promise<readonly IVerboseJournalEntry[]>} Colección inmutable de entradas válidas.
 */
export const ReadVerboseJournalEntries = async (
  workspaceRootAbsolutePathLiteral: string,
  fileSystemPort: IContextFileSystemPort,
): Promise<readonly IVerboseJournalEntry[]> => {
  const ledgerAbsolutePathLiteral = join(
    workspaceRootAbsolutePathLiteral,
    JOURNAL_LEDGER_RELATIVE_PATH_LITERAL,
  );

  if (!fileSystemPort.doesPathExistAction(ledgerAbsolutePathLiteral)) {
    return Object.freeze([]);
  }

  const rawContentLiteral = await fileSystemPort.readUtf8FileAction(ledgerAbsolutePathLiteral);
  const parsedEntriesCollection: IVerboseJournalEntry[] = [];

  for (const rawLineLiteral of rawContentLiteral.split(/\r?\n/)) {
    const trimmedLineLiteral = rawLineLiteral.trim();
    if (trimmedLineLiteral.length === 0) {
      continue;
    }

    const parsedJson = parseJsonLineSafelyAction(trimmedLineLiteral);
    if (parsedJson === undefined) {
      continue;
    }

    const validationResult = VerboseJournalEntrySchema.safeParse(parsedJson);
    if (validationResult.success) {
      parsedEntriesCollection.push(validationResult.data);
    }
  }

  return Object.freeze(parsedEntriesCollection);
};

/**
 * Renderiza la vista Markdown legible para humanos e IA a partir del ledger validado.
 *
 * @param entriesCollection - Entradas cronológicas validadas de sesiones previas.
 * @returns {string} Contenido Markdown sincronizado para `BITACORA_HIDRATACION.md`.
 */
export const RenderVerboseJournalMarkdown = (
  entriesCollection: readonly IVerboseJournalEntry[],
): string => {
  if (entriesCollection.length === 0) {
    return `# Bitácora Verbosa de Hidratación\n\n_Sin sesiones registradas aún en \`${JOURNAL_LEDGER_RELATIVE_PATH_LITERAL}\`._\n`;
  }

  const reversedEntriesCollection = [...entriesCollection].reverse();
  const sectionsCollection = reversedEntriesCollection.map(formatEntrySectionLiteral);

  return `# Bitácora Verbosa de Hidratación (Generada Automáticamente)\n\n${sectionsCollection.join('\n\n---\n\n')}\n`;
};

/**
 * Anexa una entrada validada al ledger append-only y regenera el Markdown de Bitácora.
 *
 * @param workspaceRootAbsolutePathLiteral - Raíz absoluta del monorepo.
 * @param fileSystemPort - Puerto de acceso al sistema de archivos.
 * @param rawEntrySnapshot - Entrada candidata validada por `VerboseJournalEntrySchema`.
 * @returns {Promise<IVerboseJournalEntry>} Entrada sellada, redactada e inmutable.
 * @throws {ValidationException} Si la entrada incumple el contrato `VerboseJournalEntrySchema`.
 */
export const AppendVerboseJournalEntry = async (
  workspaceRootAbsolutePathLiteral: string,
  fileSystemPort: IContextFileSystemPort,
  rawEntrySnapshot: unknown,
): Promise<IVerboseJournalEntry> => {
  const validationResult = VerboseJournalEntrySchema.safeParse(rawEntrySnapshot);
  if (!validationResult.success) {
    throw new ValidationException('VERBOSE_JOURNAL_ENTRY_CONTRACT_INVALID', {
      validationIssuesCollection: validationResult.error.flatten(),
    });
  }

  const redactedSerializedLineLiteral = RedactSensitiveSecrets(
    JSON.stringify(validationResult.data),
  ).sanitizedContentLiteral;
  const validatedSafeEntry = VerboseJournalEntrySchema.parse(
    JSON.parse(redactedSerializedLineLiteral) as unknown,
  );

  const existingEntriesCollection = await ReadVerboseJournalEntries(
    workspaceRootAbsolutePathLiteral,
    fileSystemPort,
  );
  const updatedEntriesCollection = [...existingEntriesCollection, validatedSafeEntry];

  await fileSystemPort.ensureDirectoryAction(
    join(workspaceRootAbsolutePathLiteral, JOURNAL_DIRECTORY_RELATIVE_PATH_LITERAL),
  );

  const ledgerAbsolutePathLiteral = join(
    workspaceRootAbsolutePathLiteral,
    JOURNAL_LEDGER_RELATIVE_PATH_LITERAL,
  );
  const serializedLedgerLiteral = updatedEntriesCollection
    .map((entrySnapshot) => JSON.stringify(entrySnapshot))
    .join('\n')
    .concat('\n');

  await fileSystemPort.writeUtf8FileAction(ledgerAbsolutePathLiteral, serializedLedgerLiteral);

  const markdownAbsolutePathLiteral = join(
    workspaceRootAbsolutePathLiteral,
    JOURNAL_MARKDOWN_RELATIVE_PATH_LITERAL,
  );
  await fileSystemPort.writeUtf8FileAction(
    markdownAbsolutePathLiteral,
    RenderVerboseJournalMarkdown(updatedEntriesCollection),
  );

  return Object.freeze(validatedSafeEntry);
};
