/**
 * @file libs/engines/context-snapshot-engine/src/lib/adapters/atoms/GitAndWorkspaceHelpers.ts
 * @section Context Snapshot Engine - Git Porcelain & Workspace Root Helpers (Atom)
 * @description Funciones auxiliares puras y de ejecución controlada para resolver la
 * raíz física del monorepo, ejecutar comandos Git con timeout SRE y filtrar ruido de caché.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';

import { SNAPSHOT_IGNORED_DIRECTORY_NAMES_SET } from '../../constants/SnapshotIgnoreCatalog';

const executeFileAsync = promisify(execFile);

const EPHEMERAL_NOISE_PREFIXES_COLLECTION: readonly string[] = Object.freeze([
  'cache/jest/',
  '.husky/_/',
]);

const EPHEMERAL_NOISE_EXTENSIONS_COLLECTION: readonly string[] = Object.freeze([
  '.tsbuildinfo',
  '.map',
]);

/**
 * Ejecuta un comando Git acotado por timeout SRE devolviendo cadena vacía ante fallo.
 *
 * @param workspaceRootAbsolutePathLiteral - Raíz absoluta del monorepo.
 * @param argumentsCollection - Lista de argumentos CLI para `git`.
 * @param shouldTrimLeadingWhitespaceBoolean - Controla recorte inicial (false para porcelain).
 * @returns {Promise<string>} Salida estándar normalizada.
 */
export const RunGitCommandSafelyAction = async (
  workspaceRootAbsolutePathLiteral: string,
  argumentsCollection: readonly string[],
  shouldTrimLeadingWhitespaceBoolean = true,
): Promise<string> => {
  try {
    const { stdout } = await executeFileAsync('git', [...argumentsCollection], {
      cwd: workspaceRootAbsolutePathLiteral,
      timeout: 5_000,
    });
    return shouldTrimLeadingWhitespaceBoolean ? stdout.trim() : stdout.replace(/[\r\n]+$/, '');
  } catch {
    return '';
  }
};

/**
 * Determina si una ruta relativa reportada por Git corresponde a caché o emisiones efímeras.
 *
 * @param rawRelativePathLiteral - Ruta relativa cruda obtenida desde Git.
 * @returns {boolean} Verdadero si la ruta debe ignorarse como ruido efímero.
 */
export const IsEphemeralGitNoisePathBoolean = (rawRelativePathLiteral: string): boolean => {
  const normalizedPathLiteral = rawRelativePathLiteral.replace(/\\/g, '/').replace(/^\/+/, '');
  if (normalizedPathLiteral.length === 0) {
    return true;
  }

  const segmentsCollection = normalizedPathLiteral.split('/');
  if (
    segmentsCollection.some((segmentLiteral) =>
      SNAPSHOT_IGNORED_DIRECTORY_NAMES_SET.has(segmentLiteral),
    )
  ) {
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

/**
 * Parsea la salida de `git status --porcelain` preservando el espacio inicial de estado.
 *
 * @param rawStatusOutputLiteral - Salida cruda de `git status --porcelain`.
 * @returns {readonly string[]} Rutas limpias afectadas en formato POSIX.
 */
export const ParseGitStatusPathsCollection = (
  rawStatusOutputLiteral: string,
): readonly string[] => {
  if (!rawStatusOutputLiteral) {
    return [];
  }

  return rawStatusOutputLiteral
    .split(/\r?\n/)
    .filter((lineLiteral) => lineLiteral.length > 3)
    .map((lineLiteral) => lineLiteral.slice(3).trim().replace(/\\/g, '/'))
    .map((pathLiteral) => {
      const renameSeparatorIndexNumeric = pathLiteral.indexOf(' -> ');
      return renameSeparatorIndexNumeric >= 0
        ? pathLiteral.slice(renameSeparatorIndexNumeric + 4)
        : pathLiteral;
    })
    .filter((pathLiteral) => !IsEphemeralGitNoisePathBoolean(pathLiteral));
};

/**
 * Resuelve la raíz del monorepo ascendiendo desde el directorio de trabajo actual.
 *
 * @param startingPathLiteral - Ruta inicial de búsqueda.
 * @returns {string} Ruta absoluta resuelta de la raíz del monorepo.
 */
export const ResolveWorkspaceRootFromCwdLiteral = (startingPathLiteral: string): string => {
  let currentDirectoryLiteral = resolve(startingPathLiteral);

  while (currentDirectoryLiteral.length > 0) {
    const hasWorkspaceMarkerBoolean =
      existsSync(join(currentDirectoryLiteral, 'pnpm-workspace.yaml')) ||
      existsSync(join(currentDirectoryLiteral, 'nx.json'));

    if (hasWorkspaceMarkerBoolean) {
      return currentDirectoryLiteral;
    }

    const parentDirectoryLiteral = resolve(currentDirectoryLiteral, '..');
    if (parentDirectoryLiteral === currentDirectoryLiteral) {
      return resolve(startingPathLiteral);
    }
    currentDirectoryLiteral = parentDirectoryLiteral;
  }

  return resolve(startingPathLiteral);
};
