# UPDATE 2026-11-24 — Reconciliación Fase 6.1 (`libs/modules/reputation-engine`)

- **Contexto:** Auditoría y reconciliación de
  `.docs-projects/libs/modules/reputation-engine/CONTEXT-reputation-engine.md` contra los `22`
  archivos reales del módulo, `BrainOrchestrator.ts` y
  `database/02_ecosystem_operational_ledgers.sql` (Fase 6.1 de `TODO-DOCS.md`).
- **Cambios consolidados:**
  - Reparado el formato Markdown roto en las secciones `4.2` a `8` y estandarizada la ficha bajo las
    `8` secciones canónicas con estados `[IMPLEMENTADO]`, `[PARCIAL]` y `[PROYECTADO]`.
  - Rectificada la errata factual de `2026-11-20`: confirmado que `citizen_reputation_ledgers` **no
    existe** aún en `database/00_..03_` (proyectada para `04_*.sql`).
  - Confirmado contra `BrainOrchestrator.ts` el bug `[P0]` de lectura de
    `metadata['veracityAuditOutput']` (siempre `undefined`), documentado el triple/doble reporte de
    `ReportForensicException`, la rama muerta en `ExecuteVeracityAuditStep.ts`, `166` líneas en
    `AnalyzeEvaluationVeracity.ts`, `export *` y omisiones en `src/index.ts`, claves crudas
    `'REPUTATION.LOGS.*'` sobre silo `i18n/` plano y deuda léxica en
    `README.md`/esquemas/`tsconfig.json`/`project.json`.
  - Actualizada la Sección `8` al protocolo vigente `FD-GRANULAR-SNAPSHOT-PROTOCOL-02`.
