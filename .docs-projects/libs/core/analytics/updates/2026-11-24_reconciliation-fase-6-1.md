# UPDATE 2026-11-24 — Reconciliación Fase 6.1 (`libs/core/analytics`)

- **Contexto:** Auditoría y reparación de `.docs-projects/libs/core/analytics/CONTEXT-analytics.md`
  contra los `15` archivos reales de `libs/core/analytics/` y la topología vigente del repositorio
  (Fase 6.1 de `TODO-DOCS.md`).
- **Cambios consolidados:**
  - Reparado el formato Markdown roto en las secciones `4.2` a `8` y estandarizada la estructura
    exacta de `8` secciones canónicas.
  - Rectificado el estado de `/api/analytics/events`: ya existe en
    `apps/floripa-dignidade/src/app/api/analytics/events/` (verificado en árbol vivo).
  - Documentados hallazgos adicionales en código: uso de `export *` en `src/index.ts`, casteo
    `as OperationCode` en `EmitAnalyticsSignal.ts` y deuda léxica (`Neural Sentinel`, `soberano`,
    `Bunker Core`, `Zenith`, `OEDP-V11/14/17`).
  - Actualizada la Sección `8` al protocolo `FD-GRANULAR-SNAPSHOT-PROTOCOL-02`
    (`_granular-snapshoots`).
