# UPDATE 2026-11-30 10:30 — Ola 4.8 (`libs/engines/context-snapshot-engine`): Cierre Integral (Cierre 8/8 de `libs/engines/`)

- **Contexto:** Nivelación ultra holística de `@floripa-dignidade/context-snapshot-engine` junto a
  `eslint.config.mjs`, `workspace-conformance`, `scripts/` y `tests/`, cerrando la **Ola 4
  (`8/8`)**.
- **Cambios consolidados:**
  - `ContextSnapshot.schema.ts`: purga léxica (`Sovereign`/`Aduana`), `.default([]).readonly()` en
    `focusTargetsCollection` y `.describe()` completos.
  - `ContextEnvironmentPort.ts`, `NodeContextEnvironmentAdapter.ts` y
    `adapters/atoms/GitAndWorkspaceHelpers.ts`: caché único de `createProjectGraphAsync`, mapa
    dinámico `readNxWorkspaceRootsMapAction` (`projectGraph.nodes`) y atomización `<= 150` líneas.
  - `BuildNxImpactGraph.ts` y `pipeline/atoms/ImpactGraphHelpers.ts`: consumo de
    `nxWorkspaceRootsMap` con fallback estático, descubrimiento de pruebas espejo bajo
    `tests/src/apps/...` y atomización `<= 150` líneas.
  - `ExtractTypeScriptAstSkeleton.ts` y `pipeline/atoms/ExtractAstStatementSkeletons.ts`: soporte
    para múltiples declaradores por `VariableStatement`, elisión de `FunctionExpression` y
    atomización `<= 150` líneas.
  - `SummarizeAuxiliaryArtifacts.ts` y `RenderContextSnapshotOutput.ts`: preview de `30` líneas para
    `.docs-projects/`, guardia `isPlainJsonRecordGuard` sin casteos y salida diferenciada en formato
    `'TEXT'` plano.
  - `BuildGranularContextSnapshot.ts` y `pipeline/AssembleSnapshotPayload.ts`: propagación de
    `nxWorkspaceRootsMap`, contención de reporte único en `GlobalBaseException` y reducción `<= 150`
    líneas.
  - `package.json` (retirado `@floripa-dignidade/contracts`), `project.json` (`--noEmit`),
    `tsconfig.json` / `tsconfig.lib.json` (_Source-First_ puro), `README.md` (`OEDP-V18.1` sin
    bloque roto ni metáforas), `BuildGranularContextSnapshot.spec.ts` (`7` casos) y
    `CONTEXT-context-snapshot-engine.md`: nivelados al `100%`.
- **Siguiente paso:** Sincronizar `.docs/TODO-DOCS.md` (`OLA 4: 8/8`) e iniciar **Ola 5.1
  (`@floripa-dignidade/identity`)**.
