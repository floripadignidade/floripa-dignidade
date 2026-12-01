# UPDATE 2026-11-24 — Reconciliación Fase 6.1 (`libs/engines/health-monitor`)

- **Contexto:** Auditoría, verificación contra los `17` archivos fuente reales y reparación efectiva
  en disco de `.docs-projects/libs/engines/health-monitor/CONTEXT-health-monitor.md` (Fase 6.1 de
  `TODO-DOCS.md`).
- **Cambios consolidados:**
  - Reparado el bloque ` ```text ` abierto en la Sección `4.1` que colapsaba las secciones `4.2` a
    `8` como texto plano, estandarizando las `8` secciones canónicas con estados `[IMPLEMENTADO]`,
    `[PARCIAL]` y `[PROYECTADO]`.
  - Rectificada la referencia a `/api/health`: confirmado en el mapa vivo del repositorio que dicho
    endpoint aún no existe en `apps/floripa-dignidade/src/app/api/` (solo figura declarado en
    `next.config.js` `transpilePackages`).
  - Documentados hallazgos verificados en código real: `152` líneas en
    `ExecuteProbeWithTimeoutGuard.ts`, uso de `export *` y omisión de tipos de opciones en
    `src/index.ts`, duplicidad de `sanitizeServiceOperationSegment` y de
    `ResolveHealthMonitorDictionary` frente a `health-analysis`, umbral fijo en
    `ClassifyInfrastructureHealth.ts`, deuda léxica (`Aduana de ADN`, `Esquema Soberano`, `Zenith`,
    `búnker` en `README.md`/TSDoc/`tsconfig*`) y residuos en `tsconfig.json`/`project.json`.
  - Actualizada la Sección `8` al protocolo vigente `FD-GRANULAR-SNAPSHOT-PROTOCOL-02`.
