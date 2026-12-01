# UPDATE 2026-11-24 — Reconciliación Fase 6.1 (`libs/engines/financial-ingestion-engine`)

- **Contexto:** Reconciliación completa de
  `.docs-projects/libs/engines/financial-ingestion-engine/CONTEXT-financial-ingestion-engine.md`
  contra los `21` archivos reales del workspace y `scripts/src/ingest-financial-budget.ts` (Fase 6.1
  de `TODO-DOCS.md`).
- **Cambios consolidados:**
  - Corregido el desalineamiento total de la ficha previa (`2026-11-20`): eliminadas referencias
    ficticias a `ParsePublicExpenditureWorkbook`, `PersistPublicExpenditureRecords` y
    `public_expenditure_ledgers`, documentando el flujo real XLSX $\rightarrow$
    `public.project_financial_ledger` (`database/02_`).
  - Estandarizada la ficha bajo las `8` secciones canónicas con árbol lógico completo y estado real
    (`[IMPLEMENTADO]`, `[PARCIAL]`, `[PROYECTADO]`).
  - Documentados los hallazgos reales en código: ausencia de `?on_conflict=` en el `POST` de
    `TransmitFinancialBatch`, defaults hardcoded de organización/proyecto en
    `ProjectFinancialRecordSchema`, duplicación de telemetría/errores entre orquestador y
    transmisor, uso de `ValidateEnvironmentAduana` (`@deprecated`), asimetría de versión (`1.0.0` vs
    `1.2.0`) y comando desactualizado en `README.md`.
  - Actualizada la Sección 8 al protocolo `FD-GRANULAR-SNAPSHOT-PROTOCOL-02`.
