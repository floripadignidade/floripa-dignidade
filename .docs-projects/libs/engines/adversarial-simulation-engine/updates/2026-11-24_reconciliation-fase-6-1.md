# UPDATE 2026-11-24 — Reconciliación Fase 6.1 (`libs/engines/adversarial-simulation-engine`)

- **Contexto:** Auditoría y reparación de
  `.docs-projects/libs/engines/adversarial-simulation-engine/CONTEXT-adversarial-simulation-engine.md`
  contra los `23` archivos reales del workspace (Fase 6.1 de `TODO-DOCS.md`).
- **Cambios consolidados:**
  - Reparado el formato Markdown roto en las secciones `4.2` a `8` y estandarizada la ficha bajo las
    `8` secciones canónicas con conteo exacto de líneas y estados (`[IMPLEMENTADO]`, `[PARCIAL]`,
    `[PROYECTADO]`).
  - Confirmados el falso negativo sobre `ZodObject` con payloads escalares `string`, la
    contradicción entre `EvaluateAuditIntegrityVerdict` (solo reprueba `CRITICAL_COLLAPSE`) y
    `MapReportToShannonPayload` (bloquea ante cualquier brecha), la validación tardía de
    `outputDirectoryLiteral` y el doble reporte de `ReportForensicException`.
  - Documentados hallazgos adicionales: uso de `export *` en `src/index.ts` y exports omitidos,
    ausencia de `.readonly()` en subobjetos de `AdversarialSimulationI18nSchema` y array de
    `ForensicAuditReportSchema`, `3` archivos `> 150` líneas, `i18n/` plano sin consumo y emisión de
    claves crudas `'ADVERSARIAL_SIMULATION.LOGS.*'`, más deuda léxica (`ITargetAduanaDefinition`,
    `README.md` con adaptadores/target `:audit` inexistentes).
  - Actualizada la Sección `8` al protocolo `FD-GRANULAR-SNAPSHOT-PROTOCOL-02`.
