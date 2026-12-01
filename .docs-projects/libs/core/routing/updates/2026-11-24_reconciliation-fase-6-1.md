# UPDATE 2026-11-24 — Reconciliación Fase 6.1 (`libs/core/routing`)

- **Contexto:** Auditoría y reparación de `.docs-projects/libs/core/routing/CONTEXT-routing.md`
  contra los `24` archivos reales del paquete y su punto de montaje
  `apps/floripa-dignidade/src/proxy.ts` (Fase 6.1 de `TODO-DOCS.md`).
- **Cambios consolidados:**
  - Reparado el formato Markdown roto en las secciones `4.2` a `8`, estandarizadas las `8` secciones
    canónicas con estados `[IMPLEMENTADO]`/`[PARCIAL]`/`[PROYECTADO]` y documentado el montaje real
    en `apps/floripa-dignidade/src/proxy.ts`.
  - Documentados nuevos hallazgos verificados en código: pérdida potencial de query string en
    `CalculateRouteRedirection` (`new URL`), permanencia de `'INFRASTRUCTURE_SOVEREIGN_AUDITOR'` en
    `ValidateRouteAuthority`, casteos `as OperationCode`/`as ModuleIdentifier`, generación aislada
    de `CorrelationIdentifier`, uso de `export *` en `src/index.ts` y deuda léxica
    (`SWARM_SENSORS_PIPELINE`, `LINGUISTIC_SOVEREIGNTY`, `Zenith`, `middleware.ts` en `README.md`).
  - Actualizada la Sección `8` al protocolo `FD-GRANULAR-SNAPSHOT-PROTOCOL-02`.
