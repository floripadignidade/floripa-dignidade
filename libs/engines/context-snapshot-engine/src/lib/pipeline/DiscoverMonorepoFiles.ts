/**
 * @file libs/engines/context-snapshot-engine/src/lib/pipeline/DiscoverMonorepoFiles.ts
 * @section Context Snapshot Engine - Deterministic File Discovery (Atom)
 * @description Recorre el monorepo excluyendo cachés (`.cache/`), emisiones compiladas,
 * binarios y duplicados (`i18n/dictionaries/*.json`), clasificando cada archivo válido
 * por dominio de procesamiento y workspace propietario.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Mantenibilidad y Eficiencia).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { extname, join, relative } from 'node:path';

import {
  SNAPSHOT_ALLOWED_SOURCE_EXTENSIONS_SET,
  SNAPSHOT_IGNORED_DIRECTORY_NAMES_SET,
  SNAPSHOT_IGNORED_EXACT_RELATIVE_PATHS_SET,
  SNAPSHOT_IGNORED_EXTENSIONS_COLLECTION,
  SNAPSHOT_IGNORED_FILENAMES_SET,
  SNAPSHOT_IGNORED_RELATIVE_PREFIXES_COLLECTION,
} from '../constants/SnapshotIgnoreCatalog';
import type { IContextFileSystemPort } from '../ports/ContextEnvironmentPort';

export type TDiscoveredArtifactKind =
  | 'TS_SOURCE'
  | 'SQL_DDL'
  | 'I18N_JSON'
  | 'REPORT_JSON'
  | 'DOC_MARKDOWN'
  | 'CONFIG_OR_OTHER';

export interface IDiscoveredMonorepoFile {
  readonly relativePathLiteral: string;
  readonly absolutePathLiteral: string;
  readonly workspaceIdentifierLiteral: string;
  readonly artifactKindLiteral: TDiscoveredArtifactKind;
}

const LIBS_GROUPED_CATEGORY_SET: ReadonlySet<string> = new Set([
  'core',
  'engines',
  'modules',
  'shared',
]);

const LIBS_NESTED_SUBGROUP_SET: ReadonlySet<string> = new Set([
  'core/communication-providers',
  'modules/whatsapp',
]);

const hasIgnoredRelativePrefixBoolean = (relativePathLiteral: string): boolean =>
  SNAPSHOT_IGNORED_RELATIVE_PREFIXES_COLLECTION.some(
    (prefixLiteral) =>
      relativePathLiteral === prefixLiteral || relativePathLiteral.startsWith(`${prefixLiteral}/`),
  );

const isIgnoredFileArtifactBoolean = (baseNameLiteral: string): boolean => {
  if (SNAPSHOT_IGNORED_FILENAMES_SET.has(baseNameLiteral)) return true;
  const lowerNameLiteral = baseNameLiteral.toLowerCase();
  return SNAPSHOT_IGNORED_EXTENSIONS_COLLECTION.some((extensionLiteral) =>
    lowerNameLiteral.endsWith(extensionLiteral),
  );
};

const isIgnoredRelativePathBoolean = (
  relativePathLiteral: string,
  baseNameLiteral: string,
  isDirectoryBoolean: boolean,
): boolean => {
  const isEnvSecretFileBoolean =
    baseNameLiteral.startsWith('.env') && baseNameLiteral !== '.env.example';
  const isIgnoredDirectoryBoolean =
    isDirectoryBoolean && SNAPSHOT_IGNORED_DIRECTORY_NAMES_SET.has(baseNameLiteral);

  return [
    isIgnoredDirectoryBoolean,
    isEnvSecretFileBoolean,
    SNAPSHOT_IGNORED_EXACT_RELATIVE_PATHS_SET.has(relativePathLiteral),
    hasIgnoredRelativePrefixBoolean(relativePathLiteral),
    !isDirectoryBoolean && isIgnoredFileArtifactBoolean(baseNameLiteral),
  ].some(Boolean);
};

const classifyJsonArtifactKind = (lowerPathLiteral: string): TDiscoveredArtifactKind => {
  if (lowerPathLiteral.includes('/i18n/')) return 'I18N_JSON';
  if (lowerPathLiteral.startsWith('reports/')) return 'REPORT_JSON';
  return 'CONFIG_OR_OTHER';
};

const classifyArtifactKind = (relativePathLiteral: string): TDiscoveredArtifactKind => {
  const lowerPathLiteral = relativePathLiteral.toLowerCase();
  const extensionLiteral = extname(lowerPathLiteral);

  if (extensionLiteral === '.ts' || extensionLiteral === '.tsx') return 'TS_SOURCE';
  if (extensionLiteral === '.sql') return 'SQL_DDL';
  if (extensionLiteral === '.json') return classifyJsonArtifactKind(lowerPathLiteral);
  if (extensionLiteral === '.md') return 'DOC_MARKDOWN';
  return 'CONFIG_OR_OTHER';
};

const resolveLibsWorkspaceIdentifierLiteral = (segmentsCollection: readonly string[]): string => {
  const categorySegmentLiteral = segmentsCollection[1];
  if (!categorySegmentLiteral) return 'root';

  const thirdSegmentLiteral = segmentsCollection[2];
  if (!thirdSegmentLiteral) return `libs/${categorySegmentLiteral}`;

  const nestedSubgroupLiteral = `${categorySegmentLiteral}/${thirdSegmentLiteral}`;
  if (LIBS_NESTED_SUBGROUP_SET.has(nestedSubgroupLiteral)) {
    return `libs/${nestedSubgroupLiteral}/${segmentsCollection[3] ?? 'unknown'}`;
  }
  if (LIBS_GROUPED_CATEGORY_SET.has(categorySegmentLiteral)) {
    return `libs/${categorySegmentLiteral}/${thirdSegmentLiteral}`;
  }
  return `libs/${categorySegmentLiteral}`;
};

const resolveWorkspaceIdentifierLiteral = (relativePathLiteral: string): string => {
  const segmentsCollection = relativePathLiteral.split('/');
  const rootSegmentLiteral = segmentsCollection[0];

  if (rootSegmentLiteral === 'apps' && segmentsCollection[1]) {
    return `apps/${segmentsCollection[1]}`;
  }
  if (rootSegmentLiteral === 'libs') {
    return resolveLibsWorkspaceIdentifierLiteral(segmentsCollection);
  }
  if (rootSegmentLiteral === 'scripts' || rootSegmentLiteral === 'tests') {
    return rootSegmentLiteral;
  }
  return 'root';
};

const isEligibleSourceFileBoolean = (fileNameLiteral: string): boolean => {
  if (fileNameLiteral === 'Dockerfile') return true;
  return SNAPSHOT_ALLOWED_SOURCE_EXTENSIONS_SET.has(extname(fileNameLiteral).toLowerCase());
};

/**
 * Descubre y clasifica deterministamente los archivos relevantes del monorepo.
 *
 * @param workspaceRootAbsolutePathLiteral - Raíz absoluta del repositorio.
 * @param fileSystemPort - Puerto de acceso al sistema de archivos.
 * @returns {Promise<readonly IDiscoveredMonorepoFile[]>} Colección ordenada e inmutable.
 */
export const DiscoverMonorepoFiles = async (
  workspaceRootAbsolutePathLiteral: string,
  fileSystemPort: IContextFileSystemPort,
): Promise<readonly IDiscoveredMonorepoFile[]> => {
  const discoveredFilesCollection: IDiscoveredMonorepoFile[] = [];

  const traverseDirectoryAction = async (currentDirectoryLiteral: string): Promise<void> => {
    const entriesCollection =
      await fileSystemPort.readDirectoryEntriesAction(currentDirectoryLiteral);
    const sortedEntriesCollection = [...entriesCollection].sort((firstEntry, secondEntry) =>
      firstEntry.entryNameLiteral.localeCompare(secondEntry.entryNameLiteral),
    );

    for (const entrySnapshot of sortedEntriesCollection) {
      const entryAbsolutePathLiteral = join(
        currentDirectoryLiteral,
        entrySnapshot.entryNameLiteral,
      );
      const entryRelativePathLiteral = relative(
        workspaceRootAbsolutePathLiteral,
        entryAbsolutePathLiteral,
      ).replace(/\\/g, '/');

      if (
        isIgnoredRelativePathBoolean(
          entryRelativePathLiteral,
          entrySnapshot.entryNameLiteral,
          entrySnapshot.isDirectoryBoolean,
        )
      ) {
        continue;
      }

      if (entrySnapshot.isDirectoryBoolean) {
        await traverseDirectoryAction(entryAbsolutePathLiteral);
      } else if (
        entrySnapshot.isFileBoolean &&
        isEligibleSourceFileBoolean(entrySnapshot.entryNameLiteral)
      ) {
        discoveredFilesCollection.push(
          Object.freeze({
            relativePathLiteral: entryRelativePathLiteral,
            absolutePathLiteral: entryAbsolutePathLiteral,
            workspaceIdentifierLiteral: resolveWorkspaceIdentifierLiteral(entryRelativePathLiteral),
            artifactKindLiteral: classifyArtifactKind(entryRelativePathLiteral),
          }),
        );
      }
    }
  };

  await traverseDirectoryAction(workspaceRootAbsolutePathLiteral);

  return Object.freeze(
    discoveredFilesCollection.sort((firstFile, secondFile) =>
      firstFile.relativePathLiteral.localeCompare(secondFile.relativePathLiteral),
    ),
  );
};
