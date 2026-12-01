# UPDATE 2026-11-24 — Reconciliación Fase 6.1 (`libs/modules/territorial-engine`)

- **Contexto:** Auditoría y reconciliación de
  `.docs-projects/libs/modules/territorial-engine/CONTEXT-territorial-engine.md` contra los `20`
  archivos reales del módulo y `database/02_ecosystem_operational_ledgers.sql` (Fase 6.1 de
  `TODO-DOCS.md`).
- **Cambios consolidados:**
  - Reparado el formato Markdown roto en las secciones `4.2` a `8` y estandarizada la ficha bajo las
    `8` secciones canónicas con estados `[IMPLEMENTADO]`, `[PARCIAL]` y `[PROYECTADO]`.
  - Rectificada la falsa alarma SQL de `2026-11-20`: verificado que `public.territorial_master_data`
    **sí existe** en `database/02_ecosystem_operational_ledgers.sql` con paridad exacta `1:1` de las
    `5` columnas de `MapTerritoryToCloudLedger.ts`.
  - Documentados hallazgos verificados en código real: re-envoltura y doble
    `ReportForensicException` en `SyncFlorianopolisTerritorialData.ts`, duplicación del Branded Type
    `TerritorialTechnicalIdentifierSchema` frente a `@floripa-dignidade/contracts`, asimetría de
    longitudes `VARCHAR(32)`/`VARCHAR(160)` frente a SQL, edge case en `SanitizeTerritoryName.ts`,
    `4` archivos `> 150` líneas, `i18n/` plano desconectado, stub vacío `libs/engines/territorial/`,
    falta de `README.md` y deuda léxica (`lastSovereignSyncTimestampISO`,
    `ValidateEnvironmentAduana`, `Zenith`, `Búnker`, `Enjambre`).
  - Actualizada la Sección `8` al protocolo vigente `FD-GRANULAR-SNAPSHOT-PROTOCOL-02`.
