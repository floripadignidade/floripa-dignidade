# UPDATE 2026-11-24 — Reconciliación Fase 6.1 (`libs/engines/context-snapshot-engine`)

- **Contexto:** Auditoría y alineación de
  `.docs-projects/libs/engines/context-snapshot-engine/CONTEXT-context-snapshot-engine.md` contra
  los `20` archivos reales del paquete y su suite espejo en `tests/` (Fase 6.1 de `TODO-DOCS.md`).
- **Cambios consolidados:**
  - Reparado el formato Markdown colapsado desde la Sección `4.2` a la `8` y estandarizadas las `8`
    secciones canónicas con estados `[IMPLEMENTADO]`, `[PARCIAL]` y `[PROYECTADO]`.
  - Documentadas las correcciones ya aplicadas en código durante la Fase `5.3.2`: preservación de
    espacios iniciales en `git status --porcelain` y filtrado de caché en
    `NodeContextEnvironmentAdapter.ts`, parseo tolerante a líneas JSONL corruptas y rutas
    `.docs/04-registro-historico/` en `VerboseJournalManager.ts`, y exclusión de cuarentena/legado
    en `SnapshotIgnoreCatalog.ts`.
  - Registrada la deuda viva real: `10` archivos `> 150` líneas en `src/`, dependencia
    `@floripa-dignidade/contracts` sin uso en `package.json`, mapeo heurístico y cobertura
    `libs/`-only para espejo en `BuildNxImpactGraph.ts`, limitaciones AST/formato `TEXT`,
    `README.md` desactualizado y residuos en `tsconfig.json`/`project.json`.
  - Actualizada la Sección `8` al protocolo vigente `FD-GRANULAR-SNAPSHOT-PROTOCOL-02`.
