/**
 * @file libs/engines/context-snapshot-engine/src/lib/ports/ContextEnvironmentPort.ts
 * @section Context Snapshot Engine - Hexagonal Environment Ports (DIP)
 * @description Define los contratos de entrada/salida (Puertos) para aislar la lógica
 * pura del pipeline respecto al sistema de archivos, Git y el grafo de Nx, permitiendo
 * pruebas unitarias deterministas en memoria sin tocar disco.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & SOLID DIP).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

export interface IDirectoryEntrySnapshot {
  readonly entryNameLiteral: string;
  readonly isDirectoryBoolean: boolean;
  readonly isFileBoolean: boolean;
}

export interface IContextFileSystemPort {
  readonly readDirectoryEntriesAction: (
    directoryAbsolutePathLiteral: string,
  ) => Promise<readonly IDirectoryEntrySnapshot[]>;
  readonly readUtf8FileAction: (fileAbsolutePathLiteral: string) => Promise<string>;
  readonly writeUtf8FileAction: (
    fileAbsolutePathLiteral: string,
    contentLiteral: string,
  ) => Promise<void>;
  readonly ensureDirectoryAction: (directoryAbsolutePathLiteral: string) => Promise<void>;
  readonly doesPathExistAction: (targetAbsolutePathLiteral: string) => boolean;
}

export interface IGitContextSnapshot {
  readonly branchNameLiteral: string;
  readonly commitShaLiteral: string;
  readonly dirtyAndAffectedPathsCollection: readonly string[];
}

export interface IContextEnvironmentPort {
  readonly workspaceRootAbsolutePathLiteral: string;
  readonly fileSystemPort: IContextFileSystemPort;
  readonly readGitContextAction: () => Promise<IGitContextSnapshot>;
  readonly readNxDependenciesMapAction: () => Promise<ReadonlyMap<string, readonly string[]>>;
  readonly readNxWorkspaceRootsMapAction?: () => Promise<ReadonlyMap<string, string>>;
}
