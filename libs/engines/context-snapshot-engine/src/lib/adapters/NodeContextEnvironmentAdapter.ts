/**
 * @file libs/engines/context-snapshot-engine/src/lib/adapters/NodeContextEnvironmentAdapter.ts
 * @section Context Snapshot Engine - Node.js & Nx Devkit Environment Adapter
 * @description Implementación física de `IContextEnvironmentPort` sobre Node.js (`node:fs`,
 * `node:child_process`) y `@nx/devkit` (`createProjectGraphAsync`), exponiendo aristas de
 * dependencia y mapa real de raíces de proyecto (`projectGraph.nodes`) con caché por instancia.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Hexagonal Adapters).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { existsSync, promises as filesystemPromises } from 'node:fs';
import { resolve } from 'node:path';

import { createProjectGraphAsync } from '@nx/devkit';

import type {
  IContextEnvironmentPort,
  IDirectoryEntrySnapshot,
  IGitContextSnapshot,
} from '../ports/ContextEnvironmentPort';
import {
  IsEphemeralGitNoisePathBoolean,
  ParseGitStatusPathsCollection,
  ResolveWorkspaceRootFromCwdLiteral,
  RunGitCommandSafelyAction,
} from './atoms/GitAndWorkspaceHelpers';

const createFileSystemPortSnapshot = () =>
  Object.freeze({
    readDirectoryEntriesAction: async (
      directoryAbsolutePathLiteral: string,
    ): Promise<readonly IDirectoryEntrySnapshot[]> => {
      const rawEntries = await filesystemPromises.readdir(directoryAbsolutePathLiteral, {
        withFileTypes: true,
      });
      return rawEntries.map((entrySnapshot) =>
        Object.freeze({
          entryNameLiteral: entrySnapshot.name,
          isDirectoryBoolean: entrySnapshot.isDirectory(),
          isFileBoolean: entrySnapshot.isFile(),
        }),
      );
    },
    readUtf8FileAction: (fileAbsolutePathLiteral: string) =>
      filesystemPromises.readFile(fileAbsolutePathLiteral, 'utf-8'),
    writeUtf8FileAction: (fileAbsolutePathLiteral: string, contentLiteral: string) =>
      filesystemPromises.writeFile(fileAbsolutePathLiteral, contentLiteral, 'utf-8'),
    ensureDirectoryAction: async (directoryAbsolutePathLiteral: string) => {
      await filesystemPromises.mkdir(directoryAbsolutePathLiteral, { recursive: true });
    },
    doesPathExistAction: (targetAbsolutePathLiteral: string) =>
      existsSync(targetAbsolutePathLiteral),
  });

/**
 * Construye el adaptador físico Node.js / Nx para el motor de contexto granular.
 *
 * @param customWorkspaceRootLiteral - Ruta raíz opcional del monorepo.
 * @returns {IContextEnvironmentPort} Adaptador listo para inyección en el orquestador.
 */
export const CreateNodeContextEnvironmentAdapter = (
  customWorkspaceRootLiteral?: string,
): IContextEnvironmentPort => {
  const workspaceRootAbsolutePathLiteral = customWorkspaceRootLiteral
    ? resolve(customWorkspaceRootLiteral)
    : ResolveWorkspaceRootFromCwdLiteral(process.cwd());

  let cachedProjectGraphPromise: ReturnType<typeof createProjectGraphAsync> | null = null;
  const loadProjectGraphOnceAction = () => {
    if (cachedProjectGraphPromise === null) {
      cachedProjectGraphPromise = createProjectGraphAsync({ exitOnError: false });
    }
    return cachedProjectGraphPromise;
  };

  return Object.freeze({
    workspaceRootAbsolutePathLiteral,
    fileSystemPort: createFileSystemPortSnapshot(),

    readGitContextAction: async (): Promise<IGitContextSnapshot> => {
      const [branchOutputLiteral, commitOutputLiteral, statusOutputLiteral, diffMainOutputLiteral] =
        await Promise.all([
          RunGitCommandSafelyAction(workspaceRootAbsolutePathLiteral, [
            'rev-parse',
            '--abbrev-ref',
            'HEAD',
          ]),
          RunGitCommandSafelyAction(workspaceRootAbsolutePathLiteral, [
            'rev-parse',
            '--short',
            'HEAD',
          ]),
          RunGitCommandSafelyAction(
            workspaceRootAbsolutePathLiteral,
            ['status', '--porcelain'],
            false,
          ),
          RunGitCommandSafelyAction(workspaceRootAbsolutePathLiteral, [
            'diff',
            '--name-only',
            'main...HEAD',
          ]),
        ]);

      const dirtyPathsCollection = ParseGitStatusPathsCollection(statusOutputLiteral);
      const branchDiffPathsCollection = diffMainOutputLiteral
        .split(/\r?\n/)
        .map((lineLiteral) => lineLiteral.trim().replace(/\\/g, '/'))
        .filter((lineLiteral) => !IsEphemeralGitNoisePathBoolean(lineLiteral));

      const combinedUniquePaths = Array.from(
        new Set([...dirtyPathsCollection, ...branchDiffPathsCollection]),
      ).sort();

      return Object.freeze({
        branchNameLiteral: branchOutputLiteral || 'UNKNOWN_BRANCH',
        commitShaLiteral: commitOutputLiteral || '0000000',
        dirtyAndAffectedPathsCollection: Object.freeze(combinedUniquePaths),
      });
    },

    readNxDependenciesMapAction: async (): Promise<ReadonlyMap<string, readonly string[]>> => {
      const dependencyMap = new Map<string, readonly string[]>();

      try {
        const projectGraph = await loadProjectGraphOnceAction();
        for (const [projectNameLiteral, targetsCollection] of Object.entries(
          projectGraph.dependencies,
        )) {
          const internalTargets = targetsCollection
            .map((dependencyEdge) => dependencyEdge.target)
            .filter((targetNameLiteral) => !targetNameLiteral.startsWith('npm:'))
            .sort();
          dependencyMap.set(projectNameLiteral, Object.freeze(internalTargets));
        }
      } catch {
        return dependencyMap;
      }

      return dependencyMap;
    },

    readNxWorkspaceRootsMapAction: async (): Promise<ReadonlyMap<string, string>> => {
      const workspaceRootsMap = new Map<string, string>();

      try {
        const projectGraph = await loadProjectGraphOnceAction();
        for (const [projectNameLiteral, nodeSnapshot] of Object.entries(projectGraph.nodes)) {
          const normalizedRootLiteral = nodeSnapshot.data?.root
            ?.trim()
            .replace(/\\/g, '/')
            .replace(/^\/+|\/+$/g, '');
          if (normalizedRootLiteral) {
            workspaceRootsMap.set(normalizedRootLiteral, projectNameLiteral);
          }
        }
      } catch {
        return workspaceRootsMap;
      }

      return workspaceRootsMap;
    },
  });
};
