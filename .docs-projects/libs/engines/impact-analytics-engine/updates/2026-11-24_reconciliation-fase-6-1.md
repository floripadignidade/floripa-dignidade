# UPDATE 2026-11-24 — Reconciliación Fase 6.1 (`libs/engines/impact-analytics-engine`)

- **Contexto:** Auditoría y reparación de
  `.docs-projects/libs/engines/impact-analytics-engine/CONTEXT-impact-analytics-engine.md` contra
  los `36` archivos reales del workspace (Fase 6.1 de `TODO-DOCS.md`).
- **Cambios consolidados:**
  - Reparado el formato Markdown roto en las secciones `4.2` a `8` y estandarizada la ficha bajo las
    `8` secciones canónicas con conteo exacto de líneas y estados (`[IMPLEMENTADO]`, `[PARCIAL]`,
    `[PROYECTADO]`).
  - Confirmado en código real el bug matemático invertido en `AggregateTerritorialSentiment.ts`
    (`1 - |score - 0.5| * 2` vs `CalculateCommunityConsensus.ts`), los exports omitidos en
    `src/index.ts`, la divergencia de umbrales (`100k/0.3` vs `150k/0.35`) y la desconexión IBGE vs
    nombre en `IdentifyTerritorialAprovalScore.ts`.
  - Documentados hallazgos adicionales: doble invocación de `ReportForensicException`, doble
    validación de `PopularAcceptanceIndicatorSchema`, `6` archivos `> 150` líneas, subobjetos sin
    `.readonly()`, `i18n/` en `LEGACY_FLAT_FILE`, emisión de claves crudas `'IMPACT_ANALYTICS.*'` en
    telemetría y deuda léxica (`BAYES_ZENITH_V1.3_FLORIPA`, `MULTIDIMENSIONAL_SWARM_V1`, `README.md`
    desfasado).
  - Actualizada la Sección `8` al protocolo `FD-GRANULAR-SNAPSHOT-PROTOCOL-02`.
