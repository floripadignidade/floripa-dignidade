# UPDATE 2026-11-24 — Reconciliación Fase 6.1 (`libs/tools`)

- **Contexto:** Auditoría y reconstrucción de `.docs-projects/libs/tools/CONTEXT-tools.md` contra
  los `89` archivos físicos verificados en los sub-snapshots `11A` (`51`) y `11B` (`38`) (Fase 6.1
  de `TODO-DOCS.md`).
- **Cambios consolidados:**
  - Reparado el formato Markdown colapsado en las secciones `1` a `8`, estandarizando la ficha bajo
    las `8` secciones canónicas con conteos reales de líneas por aparato y estados `[IMPLEMENTADO]`,
    `[PARCIAL]` y `[PROYECTADO]`.
  - Confirmada la paridad real de `project_financial_ledger` entre
    `SupabaseExpectedResourcesCatalog.ts`, `database/02_` y `financial-ingestion-engine`, así como
    el uso efectivo de las `9/9` dependencias declaradas en `package.json`.
  - Documentados los desalineamientos verificados en código: colisión de `providerIdentifier` Gemini
    (`[P0]`), omisión de `citizen_users_sessions`/`payload_kv` e `isRlsRequiredBoolean: false` en
    tablas CMS en `SupabaseExpectedResourcesCatalog.ts`, `rejectUnauthorized: false` en socket
    Postgres, doble `ReportForensicException` en los `4` orquestadores Supabase, código muerto
    `build-auditor/i18n/*`, `36` archivos `> 150` líneas, falta de `README.md` / target `test` y
    deuda léxica (`TOOLS_BUNKER_VERSION`, `targetBunkerIdentifier`, `Zenith`).
  - Actualizada la Sección `8` al protocolo vigente `FD-GRANULAR-SNAPSHOT-PROTOCOL-02`
    (`_granular-snapshoots`).
