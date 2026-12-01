/**
 * @file libs/engines/context-snapshot-engine/src/lib/pipeline/atoms/ImpactGraphHelpers.ts
 * @section Context Snapshot Engine - Nx Project Mapping & Mirror Test Helpers (Atom)
 * @description Resuelve identificadores Nx desde el mapa dinámico `projectGraph.nodes`
 * (con respaldo heurístico determinista), calcula aristas inversas y descubre pruebas
 * espejo tanto en `tests/src/lib/...` como en `tests/src/apps/...`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Mantenibilidad y Precisión).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { IDiscoveredMonorepoFile } from '../DiscoverMonorepoFiles';

export interface IMirrorTestPrefixes {
  readonly mirrorDirectoryPrefixesCollection: readonly string[];
  readonly specBasenamesCollection: readonly string[];
}

const EXACT_WORKSPACE_TO_NX_PROJECT_MAPPING: Readonly<Record<string, string>> = Object.freeze({
  root: '@floripa-dignidade/source',
  'libs/contracts': '@floripa-dignidade/contracts',
  'libs/tools': '@floripa-dignidade/tools',
  scripts: '@floripa-dignidade/scripts',
  tests: '@floripa-dignidade/qa-mirror',
});

const SEGMENT_OVERRIDE_TO_NX_PROJECT_MAPPING: Readonly<Record<string, string>> = Object.freeze({
  'health-analysis': '@floripa-dignidade/health-analysis-engine',
  resend: '@floripa-dignidade/resend-provider',
  'communication-service': '@floripa-dignidade/whatsapp-communication-service',
  'design-system': '@floripa-dignidade/shared-design-system',
  'state-store': '@floripa-dignidade/shared-state-store',
  'ui-contracts': '@floripa-dignidade/shared-ui-contracts',
  'ui-foundry': '@floripa-dignidade/shared-ui-foundry',
  utility: '@floripa-dignidade/shared-utility',
});

/**
 * Resuelve el nombre oficial de proyecto Nx priorizando `projectGraph.nodes` sobre el mapa estático.
 */
export const MapWorkspacePathToNxProjectName = (
  workspaceIdentifierLiteral: string,
  nxWorkspaceRootsMap?: ReadonlyMap<string, string>,
): string => {
  const dynamicProjectNameLiteral = nxWorkspaceRootsMap?.get(workspaceIdentifierLiteral);
  if (dynamicProjectNameLiteral !== undefined) return dynamicProjectNameLiteral;

  const exactMappedNameLiteral = EXACT_WORKSPACE_TO_NX_PROJECT_MAPPING[workspaceIdentifierLiteral];
  if (exactMappedNameLiteral !== undefined) return exactMappedNameLiteral;

  const lastSegmentLiteral = workspaceIdentifierLiteral.split('/').pop() ?? '';
  return (
    SEGMENT_OVERRIDE_TO_NX_PROJECT_MAPPING[lastSegmentLiteral] ??
    `@floripa-dignidade/${lastSegmentLiteral}`
  );
};

/**
 * Evalúa si un archivo descubierto coincide con un objetivo `--focus` por ruta, ruta Next o proyecto Nx.
 */
export const IsFocusTargetMatchBoolean = (
  fileSnapshot: IDiscoveredMonorepoFile,
  rawFocusTargetLiteral: string,
  nxWorkspaceRootsMap?: ReadonlyMap<string, string>,
): boolean => {
  const cleanTargetLiteral = rawFocusTargetLiteral
    .trim()
    .replace(/\\/g, '/')
    .replace(/^\/+|\/+$/g, '');
  if (cleanTargetLiteral.length === 0) return false;

  const nxProjectNameLiteral = MapWorkspacePathToNxProjectName(
    fileSnapshot.workspaceIdentifierLiteral,
    nxWorkspaceRootsMap,
  );
  const shortProjectNameLiteral = nxProjectNameLiteral.replace('@floripa-dignidade/', '');
  const localizedPortalRoutePrefixLiteral = `apps/floripa-dignidade/src/app/[locale]/${cleanTargetLiteral}`;

  return [
    fileSnapshot.relativePathLiteral === cleanTargetLiteral,
    fileSnapshot.relativePathLiteral.startsWith(`${cleanTargetLiteral}/`),
    fileSnapshot.relativePathLiteral.startsWith(`${localizedPortalRoutePrefixLiteral}/`),
    fileSnapshot.relativePathLiteral === localizedPortalRoutePrefixLiteral,
    fileSnapshot.workspaceIdentifierLiteral === cleanTargetLiteral,
    nxProjectNameLiteral === cleanTargetLiteral,
    shortProjectNameLiteral === cleanTargetLiteral,
  ].some(Boolean);
};

/**
 * Construye el grafo de consumidores inversos a partir del mapa de dependencias salientes de Nx.
 */
export const BuildReverseDependenciesMap = (
  nxDependenciesMap: ReadonlyMap<string, readonly string[]>,
): ReadonlyMap<string, readonly string[]> => {
  const reverseAdjacencyMap = new Map<string, Set<string>>();
  for (const [
    consumerProjectLiteral,
    targetDependenciesCollection,
  ] of nxDependenciesMap.entries()) {
    for (const targetProjectLiteral of targetDependenciesCollection) {
      const existingConsumersSet = reverseAdjacencyMap.get(targetProjectLiteral) ?? new Set();
      existingConsumersSet.add(consumerProjectLiteral);
      reverseAdjacencyMap.set(targetProjectLiteral, existingConsumersSet);
    }
  }

  const frozenReverseMap = new Map<string, readonly string[]>();
  for (const [targetProjectLiteral, consumersSet] of reverseAdjacencyMap.entries()) {
    frozenReverseMap.set(targetProjectLiteral, Object.freeze(Array.from(consumersSet).sort()));
  }
  return frozenReverseMap;
};

/**
 * Expande proyectos semilla por búsqueda en anchura hasta `maximumDepthQuantity` saltos.
 */
export const ExpandProjectsByDepth = (
  seedProjectsSet: ReadonlySet<string>,
  adjacencyMap: ReadonlyMap<string, readonly string[]>,
  maximumDepthQuantity: number,
): ReadonlySet<string> => {
  const expandedProjectsSet = new Set<string>(seedProjectsSet);
  let frontierCollection = Array.from(seedProjectsSet);

  for (
    let depthIndexNumeric = 0;
    depthIndexNumeric < maximumDepthQuantity;
    depthIndexNumeric += 1
  ) {
    const nextFrontierCollection: string[] = [];
    for (const currentProjectLiteral of frontierCollection) {
      for (const adjacentProjectLiteral of adjacencyMap.get(currentProjectLiteral) ?? []) {
        if (!expandedProjectsSet.has(adjacentProjectLiteral)) {
          expandedProjectsSet.add(adjacentProjectLiteral);
          nextFrontierCollection.push(adjacentProjectLiteral);
        }
      }
    }
    frontierCollection = nextFrontierCollection;
  }
  return expandedProjectsSet;
};

/**
 * Deriva prefijos de pruebas espejo bajo `tests/src/lib/` y `tests/src/apps/` más nombres `.spec.`.
 */
export const ExtractMirrorTestPrefixesFromFocusPaths = (
  directMatchPathsSet: ReadonlySet<string>,
): IMirrorTestPrefixes => {
  const directoryPrefixesSet = new Set<string>();
  const specBasenamesSet = new Set<string>();

  for (const focusPathLiteral of directMatchPathsSet) {
    if (focusPathLiteral.startsWith('libs/')) {
      const librarySubpathLiteral = focusPathLiteral.slice('libs/'.length).split('/src/')[0];
      if (librarySubpathLiteral) {
        directoryPrefixesSet.add(`tests/src/lib/${librarySubpathLiteral}/`);
      }
    } else if (focusPathLiteral.startsWith('apps/')) {
      const applicationSubpathLiteral = focusPathLiteral.slice('apps/'.length).split('/src/')[0];
      if (applicationSubpathLiteral) {
        directoryPrefixesSet.add(`tests/src/apps/${applicationSubpathLiteral}/`);
      }
    }

    const baseFileLiteral = focusPathLiteral
      .split('/')
      .pop()
      ?.replace(/\.(?:ts|tsx)$/, '');
    if (baseFileLiteral && baseFileLiteral !== 'index') {
      specBasenamesSet.add(`${baseFileLiteral}.spec.`);
    }
  }

  return {
    mirrorDirectoryPrefixesCollection: Object.freeze(Array.from(directoryPrefixesSet)),
    specBasenamesCollection: Object.freeze(Array.from(specBasenamesSet)),
  };
};
