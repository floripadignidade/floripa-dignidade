/**
 * @file tests/src/lib/engines/context-snapshot-engine/BuildGranularContextSnapshot.spec.ts
 * @section Quality Assurance - Context Snapshot Engine Mirror Specification
 * @description Valida en memoria el pipeline de 4 capas de `BuildGranularContextSnapshot`:
 * hidratación desde bitácora verbosa (tolerante a líneas JSONL corruptas), esqueleto AST con
 * elisión de cuerpos (`ArrowFunction`, `FunctionExpression`, múltiples declaradores),
 * redacción preventiva de secretos (ISO/IEC 27001 / LGPD), exclusión de legado en cuarentena,
 * preview de `.docs-projects/`, formato `TEXT` plano, mapa `projectGraph.nodes` + espejo `tests/src/apps/`,
 * modo `AI_HEALING_MINIMAL` en JSON, degradación por presupuesto y rechazo `ValidationException`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Mirror Testing & SOLID DIP).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { webcrypto } from 'node:crypto';
import { relative, resolve } from 'node:path';

import {
  BuildGranularContextSnapshot,
  type IContextEnvironmentPort,
  type IDirectoryEntrySnapshot,
} from '@floripa-dignidade/context-snapshot-engine';
import { ValidationException } from '@floripa-dignidade/exceptions';

interface IVirtualEnvironmentOptions {
  readonly filesRecord: Readonly<Record<string, string>>;
  readonly dirtyAndAffectedPathsCollection?: readonly string[];
  readonly nxDependenciesEntries?: readonly (readonly [string, readonly string[]])[];
  readonly nxWorkspaceRootsEntries?: readonly (readonly [string, string])[];
}

const normalizePosixPathLiteral = (rawPathLiteral: string): string =>
  rawPathLiteral.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');

const createInMemoryEnvironmentPort = (
  optionsSnapshot: IVirtualEnvironmentOptions,
): IContextEnvironmentPort => {
  const workspaceRootAbsolutePathLiteral = resolve(process.cwd(), '__virtual_monorepo__');
  const normalizedFilesMap = new Map<string, string>(
    Object.entries(optionsSnapshot.filesRecord).map(([pathLiteral, contentLiteral]) => [
      normalizePosixPathLiteral(pathLiteral),
      contentLiteral,
    ]),
  );

  const resolveRelativeKeyLiteral = (targetAbsolutePathLiteral: string): string =>
    normalizePosixPathLiteral(
      relative(workspaceRootAbsolutePathLiteral, targetAbsolutePathLiteral),
    );

  return Object.freeze({
    workspaceRootAbsolutePathLiteral,
    fileSystemPort: Object.freeze({
      readDirectoryEntriesAction: async (
        directoryAbsolutePathLiteral: string,
      ): Promise<readonly IDirectoryEntrySnapshot[]> => {
        const relativeDirectoryLiteral = resolveRelativeKeyLiteral(directoryAbsolutePathLiteral);
        const prefixLiteral = relativeDirectoryLiteral ? `${relativeDirectoryLiteral}/` : '';
        const seenDirectoriesSet = new Set<string>();
        const entriesCollection: IDirectoryEntrySnapshot[] = [];

        for (const fileKeyLiteral of normalizedFilesMap.keys()) {
          if (!fileKeyLiteral.startsWith(prefixLiteral)) continue;
          const remainderLiteral = fileKeyLiteral.slice(prefixLiteral.length);
          const slashIndexNumeric = remainderLiteral.indexOf('/');
          if (slashIndexNumeric === -1 && remainderLiteral.length > 0) {
            entriesCollection.push({
              entryNameLiteral: remainderLiteral,
              isDirectoryBoolean: false,
              isFileBoolean: true,
            });
          } else if (slashIndexNumeric > 0) {
            const childDirectoryLiteral = remainderLiteral.slice(0, slashIndexNumeric);
            if (!seenDirectoriesSet.has(childDirectoryLiteral)) {
              seenDirectoriesSet.add(childDirectoryLiteral);
              entriesCollection.push({
                entryNameLiteral: childDirectoryLiteral,
                isDirectoryBoolean: true,
                isFileBoolean: false,
              });
            }
          }
        }
        return Object.freeze(entriesCollection);
      },
      readUtf8FileAction: async (fileAbsolutePathLiteral: string): Promise<string> => {
        const relativeKeyLiteral = resolveRelativeKeyLiteral(fileAbsolutePathLiteral);
        const fileContentLiteral = normalizedFilesMap.get(relativeKeyLiteral);
        if (fileContentLiteral === undefined) {
          throw new Error(`ENOENT: virtual file not found [${relativeKeyLiteral}]`);
        }
        return fileContentLiteral;
      },
      writeUtf8FileAction: async (): Promise<void> => undefined,
      ensureDirectoryAction: async (): Promise<void> => undefined,
      doesPathExistAction: (targetAbsolutePathLiteral: string): boolean =>
        normalizedFilesMap.has(resolveRelativeKeyLiteral(targetAbsolutePathLiteral)),
    }),
    readGitContextAction: async () =>
      Object.freeze({
        branchNameLiteral: 'feat/context-engine',
        commitShaLiteral: 'abc1234',
        dirtyAndAffectedPathsCollection: Object.freeze([
          ...(optionsSnapshot.dirtyAndAffectedPathsCollection ?? []),
        ]),
      }),
    readNxDependenciesMapAction: async () =>
      new Map<string, readonly string[]>(optionsSnapshot.nxDependenciesEntries ?? []),
    ...(optionsSnapshot.nxWorkspaceRootsEntries !== undefined && {
      readNxWorkspaceRootsMapAction: async () =>
        new Map<string, string>(optionsSnapshot.nxWorkspaceRootsEntries),
    }),
  });
};

const SAMPLE_JOURNAL_ENTRY_JSONL_LINE = JSON.stringify({
  sessionIdentifier: '11111111-1111-4111-8111-111111111111',
  recordedAtTimestampISO: '2026-11-18T12:00:00.000Z',
  gitCommitShaLiteral: 'abc1234',
  branchNameLiteral: 'feat/context-engine',
  milestonePhaseLiteral: 'OLA 0 - Paso 0.D',
  objectiveLiteral: 'Habilitar bitácora verbosa e hidratación en cuatro capas',
  architecturalDecisionsCollection: [
    {
      decisionLiteral: 'Inyección de puertos I/O en IContextEnvironmentPort',
      rationaleLiteral: 'Permite pruebas unitarias deterministas en memoria',
      rejectedAlternativesCollection: [],
    },
  ],
  invariantsToPreserveCollection: ['Preservar noEmit: true y prohibición de baseUrl en libs/'],
  apparatusDeltaCollection: [
    {
      relativePathLiteral: 'scripts/src/record-verbose-journal.ts',
      changeActionLiteral: 'CREATED',
      summaryLiteral: 'Disparador CLI de bitácora verbosa',
    },
  ],
  verificationGatesSnapshot: {
    typecheckStatusLiteral: 'PASSED',
    lintStatusLiteral: 'PASSED',
    formatCheckStatusLiteral: 'PASSED',
    weaverBuildStatusLiteral: 'PASSED',
    unitTestsStatusLiteral: 'PASSED',
    portalBuildStatusLiteral: 'PASSED',
    cmsBuildStatusLiteral: 'PASSED',
  },
  nextFocusCommandLiteral: 'pnpm context:hydrate',
  pendingRisksOrBlockersCollection: [],
});

describe('BuildGranularContextSnapshot', () => {
  beforeAll(() => {
    if (typeof globalThis.crypto?.randomUUID !== 'function') {
      Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
    }
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterAll(() => {
    jest.restoreAllMocks();
  });

  it('debe ensamblar las 4 capas, hidratar bitácora tolerando líneas corruptas y elidir cuerpos AST', async () => {
    const environmentPort = createInMemoryEnvironmentPort({
      filesRecord: {
        '.docs/04-registro-historico/session-ledger.jsonl': `${SAMPLE_JOURNAL_ENTRY_JSONL_LINE}\n{corrupted_jsonl_line`,
        'reports/conformance/workspace-conformance-audit-report.json': JSON.stringify({
          isMonorepoFullyAlignedBoolean: true,
          totalWorkspacesAuditedQuantity: 33,
        }),
        'libs/contracts/src/index.ts': 'export const CONTRACT_VERSION = "1.0.0";\n',
        'libs/core/telemetry/src/lib/ComputeSignal.ts': [
          'export interface ISignalInput { readonly labelLiteral: string; }',
          'export const ComputeSignal = (inputSnapshot: ISignalInput): string => {',
          '  const prefixLiteral = "SIG";',
          '  const suffixLiteral = inputSnapshot.labelLiteral.trim();',
          '  return `${prefixLiteral}:${suffixLiteral}`;',
          '};',
        ].join('\n'),
        'apps/floripa-dignidade/src/app/[locale]/transparencia/page.tsx':
          'export default function Page() { return "Transparencia"; }\n',
        'database/00_schema.sql':
          'CREATE TABLE public.example_ledger (id UUID PRIMARY KEY);\nSELECT 1;\n',
      },
      nxDependenciesEntries: [
        ['@floripa-dignidade/floripa-dignidade', ['@floripa-dignidade/contracts']],
      ],
    });

    const artifactSnapshot = await BuildGranularContextSnapshot(
      {
        snapshotModeLiteral: 'HYDRATION_BOOTSTRAP',
        focusTargetsCollection: ['apps/floripa-dignidade/src/app/[locale]/transparencia'],
      },
      environmentPort,
    );

    expect(artifactSnapshot.gitBranchLiteral).toBe('feat/context-engine');
    expect(artifactSnapshot.includedFullSourcePathsCollection).toContain(
      'apps/floripa-dignidade/src/app/[locale]/transparencia/page.tsx',
    );
    expect(artifactSnapshot.includedFullSourcePathsCollection).toContain(
      'libs/contracts/src/index.ts',
    );
    expect(artifactSnapshot.includedSkeletonPathsCollection).toContain(
      'libs/core/telemetry/src/lib/ComputeSignal.ts',
    );
    expect(artifactSnapshot.renderedTextPayloadLiteral).toContain('OLA 0 - Paso 0.D');
    expect(artifactSnapshot.renderedTextPayloadLiteral).toContain('/* [BODY_ELIDED:');
    expect(artifactSnapshot.renderedTextPayloadLiteral).toContain(
      'CREATE TABLE public.example_ledger',
    );
  });

  it('debe redactar secretos sensibles e ignorar .env, diccionarios compilados y legado en cuarentena', async () => {
    const rawGoogleKeySecret = 'AIzaSyFakeKeyValue1234567890abcd';
    const rawHuggingFaceSecret = 'hf_FakeTokenValue1234567890abcd';
    const rawPostgresUriSecret = 'postgresql://postgres:secretPass99@db.example.com:5432/postgres';

    const environmentPort = createInMemoryEnvironmentPort({
      filesRecord: {
        '.env': 'PAYLOAD_SECRET=super-secret-env-value',
        '.docs/99-archivo-legado-para-purga/obsoleto.md': '# Obsoleto',
        '_docs/old-readme.md': '# Legacy',
        'apps/floripa-dignidade/src/app/i18n/dictionaries/pt-BR.json': '{"ignored":true}',
        'libs/modules/identity/src/lib/SampleCredentials.ts': [
          `export const SAMPLE_GOOGLE = "${rawGoogleKeySecret}";`,
          `export const SAMPLE_HF = "${rawHuggingFaceSecret}";`,
          `export const SAMPLE_PG = "${rawPostgresUriSecret}";`,
        ].join('\n'),
      },
    });

    const artifactSnapshot = await BuildGranularContextSnapshot(
      {
        snapshotModeLiteral: 'SURGICAL_FOCUS',
        focusTargetsCollection: ['libs/modules/identity/src/lib/SampleCredentials.ts'],
      },
      environmentPort,
    );

    expect(artifactSnapshot.tokenBudgetSummary.redactedSecretsCountQuantity).toBeGreaterThanOrEqual(
      3,
    );
    expect(artifactSnapshot.renderedTextPayloadLiteral).toContain('[REDACTED_GOOGLE_API_KEY]');
    expect(artifactSnapshot.renderedTextPayloadLiteral).toContain('[REDACTED_HUGGING_FACE_TOKEN]');
    expect(artifactSnapshot.renderedTextPayloadLiteral).toContain(
      'postgresql://[REDACTED_CREDENTIALS]@[HOST]',
    );
    expect(artifactSnapshot.renderedTextPayloadLiteral).not.toContain(rawGoogleKeySecret);
    expect(artifactSnapshot.renderedTextPayloadLiteral).not.toContain(rawHuggingFaceSecret);
    expect(artifactSnapshot.renderedTextPayloadLiteral).not.toContain('secretPass99');
    expect(artifactSnapshot.includedFullSourcePathsCollection).not.toContain('.env');
    expect(artifactSnapshot.includedSkeletonPathsCollection).not.toContain(
      'apps/floripa-dignidade/src/app/i18n/dictionaries/pt-BR.json',
    );
    expect(artifactSnapshot.includedSkeletonPathsCollection).not.toContain(
      '.docs/99-archivo-legado-para-purga/obsoleto.md',
    );
    expect(artifactSnapshot.includedSkeletonPathsCollection).not.toContain('_docs/old-readme.md');
  });

  it('debe operar en AI_HEALING_MINIMAL con JSON, consumidores inversos y tests espejo', async () => {
    const environmentPort = createInMemoryEnvironmentPort({
      filesRecord: {
        'libs/core/exceptions/src/index.ts': 'export class GlobalBaseException extends Error {}\n',
        'libs/modules/newsletter/src/index.ts':
          'export const subscribeAction = (): boolean => true;\n',
        'tests/src/lib/core/exceptions/GlobalBaseException.spec.ts':
          'describe("GlobalBaseException", () => { it("ok", () => expect(true).toBe(true)); });\n',
        'libs/engines/impact-analytics-engine/src/index.ts': 'export const UNRELATED = 1;\n',
      },
      nxDependenciesEntries: [['@floripa-dignidade/newsletter', ['@floripa-dignidade/exceptions']]],
    });

    const artifactSnapshot = await BuildGranularContextSnapshot(
      {
        snapshotModeLiteral: 'AI_HEALING_MINIMAL',
        outputFormatLiteral: 'JSON',
        focusTargetsCollection: ['libs/core/exceptions'],
        dependencyDepthQuantity: 1,
        isGitAffectedIncludedBoolean: false,
      },
      environmentPort,
    );

    expect(artifactSnapshot.tokenBudgetSummary.maximumTokenBudgetQuantity).toBe(16_000);
    expect(artifactSnapshot.includedSkeletonPathsCollection).toHaveLength(0);
    expect(artifactSnapshot.includedFullSourcePathsCollection).toEqual(
      expect.arrayContaining([
        'libs/core/exceptions/src/index.ts',
        'libs/modules/newsletter/src/index.ts',
        'tests/src/lib/core/exceptions/GlobalBaseException.spec.ts',
      ]),
    );
    const parsedJsonOutput = JSON.parse(artifactSnapshot.renderedTextPayloadLiteral) as {
      readonly snapshotModeLiteral: string;
    };
    expect(parsedJsonOutput.snapshotModeLiteral).toBe('AI_HEALING_MINIMAL');
  });

  it('debe degradar a esqueleto AST un archivo en foco que desborde el presupuesto', async () => {
    const oversizedBodyLines = Array.from(
      { length: 1_200 },
      (_, lineIndexNumeric) => `  const step${lineIndexNumeric} = ${lineIndexNumeric};`,
    ).join('\n');

    const environmentPort = createInMemoryEnvironmentPort({
      filesRecord: {
        'libs/modules/identity/src/lib/HeavyApparatus.ts': [
          'export const HeavyApparatus = (): number => {',
          oversizedBodyLines,
          '  return 1;',
          '};',
        ].join('\n'),
      },
    });

    const artifactSnapshot = await BuildGranularContextSnapshot(
      {
        snapshotModeLiteral: 'SURGICAL_FOCUS',
        focusTargetsCollection: ['libs/modules/identity/src/lib/HeavyApparatus.ts'],
        maximumTokenBudgetQuantity: 4_000,
        isDocumentationIncludedBoolean: false,
      },
      environmentPort,
    );

    expect(artifactSnapshot.includedFullSourcePathsCollection).not.toContain(
      'libs/modules/identity/src/lib/HeavyApparatus.ts',
    );
    expect(artifactSnapshot.includedSkeletonPathsCollection).toContain(
      'libs/modules/identity/src/lib/HeavyApparatus.ts',
    );
    expect(artifactSnapshot.renderedTextPayloadLiteral).toContain('/* [BODY_ELIDED:');
  });

  it('debe elidir FunctionExpression, preservar múltiples declaradores, ampliar preview .docs-projects/ y emitir formato TEXT', async () => {
    const conceptualLines = Array.from(
      { length: 35 },
      (_, lineIndexNumeric) => `Linea conceptual ${lineIndexNumeric + 1}`,
    ).join('\n');

    const environmentPort = createInMemoryEnvironmentPort({
      filesRecord: {
        '.docs-projects/libs/sample/CONTEXT-sample.md': conceptualLines,
        'reports/custom-null-report.json': 'null',
        'libs/core/telemetry/src/lib/MultiDeclarations.ts': [
          'export const FIRST_TOKEN_LIMIT = 10, SECOND_HELPER_FN = function (valueNumeric: number): number {',
          '  const doubledNumeric = valueNumeric * 2;',
          '  return doubledNumeric;',
          '};',
        ].join('\n'),
      },
    });

    const artifactSnapshot = await BuildGranularContextSnapshot(
      {
        snapshotModeLiteral: 'SKELETON_ONLY',
        outputFormatLiteral: 'TEXT',
      },
      environmentPort,
    );

    const multiSkeletonEntry = artifactSnapshot.skeletonEntriesCollection.find(
      (entrySnapshot) =>
        entrySnapshot.relativePathLiteral === 'libs/core/telemetry/src/lib/MultiDeclarations.ts',
    );

    expect(
      multiSkeletonEntry?.exportedSymbolsCollection.map((item) => item.symbolNameLiteral),
    ).toEqual(['FIRST_TOKEN_LIMIT', 'SECOND_HELPER_FN']);
    expect(multiSkeletonEntry?.skeletonCodeLiteral).toContain('/* [BODY_ELIDED:');
    expect(artifactSnapshot.renderedTextPayloadLiteral).toContain('Linea conceptual 30');
    expect(artifactSnapshot.renderedTextPayloadLiteral).toContain('[TRUNCATED: 5 remaining lines]');
    expect(artifactSnapshot.renderedTextPayloadLiteral).toContain('[NON_OBJECT_JSON_REPORT]');
    expect(artifactSnapshot.renderedTextPayloadLiteral).toContain(
      'CAPA 0 - CAPSULA DE HIDRATACION, BITACORA Y SALUD',
    );
    expect(artifactSnapshot.renderedTextPayloadLiteral).not.toContain(
      '# HYDRATION & GRANULAR CONTEXT SNAPSHOT',
    );
  });

  it('debe resolver nxWorkspaceRootsMap dinámico y descubrir pruebas espejo bajo tests/src/apps/', async () => {
    const environmentPort = createInMemoryEnvironmentPort({
      filesRecord: {
        'apps/floripa-dignidade/src/app/api/telemetry/ingest/route.ts':
          'export const POST = async () => new Response(null, { status: 202 });\n',
        'tests/src/apps/floripa-dignidade/api/telemetry/ExtractTelemetryIngestBatch.spec.ts':
          'describe("ExtractTelemetryIngestBatch", () => { it("ok", () => expect(true).toBe(true)); });\n',
      },
      nxWorkspaceRootsEntries: [['apps/floripa-dignidade', '@floripa-dignidade/custom-portal']],
    });

    const artifactSnapshot = await BuildGranularContextSnapshot(
      {
        snapshotModeLiteral: 'AI_HEALING_MINIMAL',
        focusTargetsCollection: ['@floripa-dignidade/custom-portal'],
        isGitAffectedIncludedBoolean: false,
      },
      environmentPort,
    );

    expect(artifactSnapshot.includedFullSourcePathsCollection).toEqual(
      expect.arrayContaining([
        'apps/floripa-dignidade/src/app/api/telemetry/ingest/route.ts',
        'tests/src/apps/floripa-dignidade/api/telemetry/ExtractTelemetryIngestBatch.spec.ts',
      ]),
    );
  });

  it('debe rechazar solicitudes con presupuesto fuera de contrato mediante ValidationException', async () => {
    const environmentPort = createInMemoryEnvironmentPort({ filesRecord: {} });

    await expect(
      BuildGranularContextSnapshot({ maximumTokenBudgetQuantity: 100 }, environmentPort),
    ).rejects.toThrow(ValidationException);
  });
});
