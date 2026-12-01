/**
 * @file libs/engines/context-snapshot-engine/src/lib/pipeline/BuildNxImpactGraph.ts
 * @section Context Snapshot Engine - Nx Dependency & Blast Radius Resolver (Atom)
 * @description Calcula el conjunto exacto de archivos y workspaces que integran el
 * radio de impacto directo (dependencias salientes y consumidores inversos a 1 salto)
 * a partir de objetivos `--focus`, cambios Git y pruebas espejo en `tests/src/{lib,apps}/`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Mantenibilidad y Precisión).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { IDiscoveredMonorepoFile } from './DiscoverMonorepoFiles';
import {
  BuildReverseDependenciesMap,
  ExpandProjectsByDepth,
  ExtractMirrorTestPrefixesFromFocusPaths,
  type IMirrorTestPrefixes,
  IsFocusTargetMatchBoolean,
  MapWorkspacePathToNxProjectName,
} from './atoms/ImpactGraphHelpers';

/**
 * @interface IImpactExpansionParameters
 * @description Parámetros inmutables requeridos para calcular el radio de impacto en el monorepo.
 */
export interface IImpactExpansionParameters {
  readonly discoveredFilesCollection: readonly IDiscoveredMonorepoFile[];
  readonly focusTargetsCollection: readonly string[];
  readonly gitAffectedPathsCollection: readonly string[];
  readonly isGitAffectedIncludedBoolean: boolean;
  readonly nxDependenciesMap: ReadonlyMap<string, readonly string[]>;
  readonly nxWorkspaceRootsMap?: ReadonlyMap<string, string>;
  readonly dependencyDepthQuantity: number;
}

/**
 * @interface IImpactResolutionResult
 * @description Resultado sellado con rutas de foco completo, workspaces impactados y consumidores.
 */
export interface IImpactResolutionResult {
  readonly fullSourcePathsSet: ReadonlySet<string>;
  readonly impactedWorkspacesSet: ReadonlySet<string>;
  readonly reverseConsumerProjectsSet: ReadonlySet<string>;
}

const isMirrorTestFileMatchBoolean = (
  fileSnapshot: IDiscoveredMonorepoFile,
  mirrorPrefixesSnapshot: IMirrorTestPrefixes,
): boolean => {
  if (fileSnapshot.workspaceIdentifierLiteral !== 'tests') return false;
  const isDirectoryPrefixMatchBoolean =
    mirrorPrefixesSnapshot.mirrorDirectoryPrefixesCollection.some((prefixLiteral) =>
      fileSnapshot.relativePathLiteral.startsWith(prefixLiteral),
    );
  if (isDirectoryPrefixMatchBoolean) return true;
  return mirrorPrefixesSnapshot.specBasenamesCollection.some((specFragmentLiteral) =>
    fileSnapshot.relativePathLiteral.includes(specFragmentLiteral),
  );
};

const collectDirectSeedFilesAndProjects = (
  discoveredFilesCollection: readonly IDiscoveredMonorepoFile[],
  focusTargetsCollection: readonly string[],
  gitAffectedPathsCollection: readonly string[],
  isGitAffectedIncludedBoolean: boolean,
  nxWorkspaceRootsMap?: ReadonlyMap<string, string>,
) => {
  const directMatchPathsSet = new Set<string>();
  const seedProjectsSet = new Set<string>();
  const affectedPathsSet = new Set(gitAffectedPathsCollection);

  for (const fileSnapshot of discoveredFilesCollection) {
    const isFocusMatchBoolean = focusTargetsCollection.some((targetLiteral) =>
      IsFocusTargetMatchBoolean(fileSnapshot, targetLiteral, nxWorkspaceRootsMap),
    );
    const isAffectedMatchBoolean =
      isGitAffectedIncludedBoolean && affectedPathsSet.has(fileSnapshot.relativePathLiteral);

    if (isFocusMatchBoolean || isAffectedMatchBoolean) {
      directMatchPathsSet.add(fileSnapshot.relativePathLiteral);
      seedProjectsSet.add(
        MapWorkspacePathToNxProjectName(
          fileSnapshot.workspaceIdentifierLiteral,
          nxWorkspaceRootsMap,
        ),
      );
    }
  }
  return { directMatchPathsSet, seedProjectsSet };
};

const isExpandedImpactFileBoolean = (
  fileSnapshot: IDiscoveredMonorepoFile,
  outgoingDependenciesSet: ReadonlySet<string>,
  reverseConsumerProjectsSet: ReadonlySet<string>,
  seedProjectsSet: ReadonlySet<string>,
  mirrorPrefixesSnapshot: IMirrorTestPrefixes,
  nxWorkspaceRootsMap?: ReadonlyMap<string, string>,
): boolean => {
  const projectNameLiteral = MapWorkspacePathToNxProjectName(
    fileSnapshot.workspaceIdentifierLiteral,
    nxWorkspaceRootsMap,
  );
  const isOutgoingContractOrBarrelBoolean =
    outgoingDependenciesSet.has(projectNameLiteral) &&
    (fileSnapshot.relativePathLiteral.endsWith('.schema.ts') ||
      fileSnapshot.relativePathLiteral.endsWith('/src/index.ts'));
  const isReverseBarrelBoolean =
    reverseConsumerProjectsSet.has(projectNameLiteral) &&
    !seedProjectsSet.has(projectNameLiteral) &&
    fileSnapshot.relativePathLiteral.endsWith('/src/index.ts');

  return [
    isOutgoingContractOrBarrelBoolean,
    isReverseBarrelBoolean,
    isMirrorTestFileMatchBoolean(fileSnapshot, mirrorPrefixesSnapshot),
  ].some(Boolean);
};

/**
 * Resuelve qué archivos deben incluirse con código completo según foco, cambios Git,
 * dependencias salientes, consumidores inversos directos y pruebas espejo en `tests/`.
 *
 * @param parametersSnapshot - Archivos descubiertos, criterios de foco, estado Git y grafo Nx.
 * @returns {IImpactResolutionResult} Conjuntos sellados de rutas completas, workspaces y consumidores.
 */
export const BuildNxImpactGraph = (
  parametersSnapshot: IImpactExpansionParameters,
): IImpactResolutionResult => {
  const { directMatchPathsSet, seedProjectsSet } = collectDirectSeedFilesAndProjects(
    parametersSnapshot.discoveredFilesCollection,
    parametersSnapshot.focusTargetsCollection,
    parametersSnapshot.gitAffectedPathsCollection,
    parametersSnapshot.isGitAffectedIncludedBoolean,
    parametersSnapshot.nxWorkspaceRootsMap,
  );

  const outgoingDependenciesSet = ExpandProjectsByDepth(
    seedProjectsSet,
    parametersSnapshot.nxDependenciesMap,
    parametersSnapshot.dependencyDepthQuantity,
  );
  const reverseConsumersMap = BuildReverseDependenciesMap(parametersSnapshot.nxDependenciesMap);
  const reverseConsumerProjectsSet = ExpandProjectsByDepth(
    seedProjectsSet,
    reverseConsumersMap,
    Math.min(parametersSnapshot.dependencyDepthQuantity, 1),
  );

  const impactedWorkspacesSet = new Set<string>([
    ...outgoingDependenciesSet,
    ...reverseConsumerProjectsSet,
  ]);
  const fullSourcePathsSet = new Set<string>(directMatchPathsSet);
  const mirrorPrefixesSnapshot = ExtractMirrorTestPrefixesFromFocusPaths(directMatchPathsSet);

  for (const fileSnapshot of parametersSnapshot.discoveredFilesCollection) {
    if (
      isExpandedImpactFileBoolean(
        fileSnapshot,
        outgoingDependenciesSet,
        reverseConsumerProjectsSet,
        seedProjectsSet,
        mirrorPrefixesSnapshot,
        parametersSnapshot.nxWorkspaceRootsMap,
      )
    ) {
      fullSourcePathsSet.add(fileSnapshot.relativePathLiteral);
    }
  }

  return Object.freeze({
    fullSourcePathsSet,
    impactedWorkspacesSet,
    reverseConsumerProjectsSet,
  });
};
