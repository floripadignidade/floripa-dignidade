# UPDATE 2026-11-24 — Reconciliación Fase 6.1 (`libs/core/environment-validator`)

- **Contexto:** Auditoría y alineación de
  `.docs-projects/libs/core/environment-validator/CONTEXT-environment-validator.md` frente a los
  `15` archivos reales del workspace (Fase 6.1 de `TODO-DOCS.md`).
- **Cambios consolidados:**
  - Corregido el conteo real de variables en `EnvironmentSchema` (`22` variables en lugar de `20`:
    `13` obligatorias + `3` con default + `6` opcionales con `.refine()` cognitivo).
  - Estandarizada la ficha bajo las `8` secciones canónicas incluyendo `1. Encabezado y Metadatos`,
    `4.1. Árbol Lógico`, `5. Estado de Avance Real` y purga de metáforas en la prosa.
  - Documentados los hallazgos detectados: correlación dividida entre sensor y orquestador, formato
    plano + metáforas en `i18n/`, mensaje fijo `DATABASE_URL_...` en
    `PostgresUniformResourceLocatorSchema`, residuos de `tsconfig.json`/`project.json` y desfase de
    versión (`1.2.0` vs `1.3.1`).
  - Actualizada la Sección `8` al protocolo `FD-GRANULAR-SNAPSHOT-PROTOCOL-02`.
