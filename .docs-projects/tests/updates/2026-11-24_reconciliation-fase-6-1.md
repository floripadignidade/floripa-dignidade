# UPDATE 2026-11-24 — Reconciliación Fase 6.1 (`tests`)

- **Contexto:** Auditoría y reparación de `.docs-projects/tests/CONTEXT-tests.md` frente a los `13`
  archivos reales del workspace `tests/` (`@floripa-dignidade/qa-mirror`) (Fase 6.1 de
  `TODO-DOCS.md`). Con este cierre se completa el **`100%` (`34 / 34`)** de los bloques del
  monorepo.
- **Cambios consolidados:**
  - Reparado el formato Markdown colapsado en las secciones `1` a `8`, estandarizando la ficha bajo
    las `8` secciones canónicas con conteo exacto de líneas y casos (`6` suites / `34` casos
    `it()`).
  - Verificada físicamente la nivelación de Fase `5.3.2-D` en `BuildGranularContextSnapshot.spec.ts`
    (lectura desde `.docs/04-registro-historico/session-ledger.jsonl` y pruebas de exclusión de
    `.docs/99-archivo-legado-para-purga/` y `_docs/`).
  - Confirmados los desalineamientos activos: ausencia de `tests/src/index.ts`, umbral global
    `80%` + desfase `coverageDirectory`, `4` dependencias omitidas en `tests/package.json`, override
    `@nx/enforce-module-boundaries` en `ExtractTelemetryIngestBatch.spec.ts`, `tsconfig.spec.json`
    ignorado por `typecheck`, CommonJS en `jest.config.ts` y bloque Markdown sin cerrar +
    terminología heredada en `tests/README.md`.
  - Actualizada la Sección `8` al protocolo vigente `FD-GRANULAR-SNAPSHOT-PROTOCOL-02`.
