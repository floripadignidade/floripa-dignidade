# UPDATE 2026-11-24 — Reconciliación Fase 6.1 (`scripts`)

- **Contexto:** Auditoría y reparación de `.docs-projects/scripts/CONTEXT-scripts.md` contra los
  `17` archivos reales del workspace `scripts/` (Fase 6.1 de `TODO-DOCS.md`).
- **Cambios consolidados:**
  - Reparado el formato Markdown colapsado en las secciones `1` a `8`, estandarizando la ficha bajo
    las `8` secciones canónicas con conteos reales de líneas y estados `[IMPLEMENTADO]` /
    `[PARCIAL]`.
  - Confirmado físicamente en `scripts/src/record-verbose-journal.ts` (`455` líneas) el cierre del
    ítem `5.3.2-E` de `TODO-DOCS.md` (rutas `.docs/04-registro-historico/` y filtrado
    `EPHEMERAL_NOISE_*`).
  - Documentados todos los desalineamientos verificados en código: `zod` faltante en
    `scripts/package.json`, `"exports"` ejecutable con `"sideEffects": false`, `7` scripts `> 150`
    líneas (hasta `455`), duplicación ANSI en `6` runners, asimetrías en `audit-exceptions.ts` /
    `ingest-financial-budget.ts`, `process.cwd()` en modo CI de purga/conformidad, herencia en
    `tsconfig.lib.json` y deuda en `README.md` / `[ZENITH SENTRY]`.
  - Actualizada la Sección `8` al protocolo vigente `FD-GRANULAR-SNAPSHOT-PROTOCOL-02`.
