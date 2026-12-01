# UPDATE 2026-11-20 — Línea Base Inicial (`libs/engines/health-monitor`)

- **Contexto:** Auditoría conceptual completa de `@floripa-dignidade/health-monitor` (`v1.3.1`, 17
  archivos).
- **Capacidades registradas:** `MonitorInfrastructureService`, `ExecuteProbeWithTimeoutGuard`
  (`Promise.race` + `TraceExecutionTime`), `ClassifyInfrastructureHealth` (umbral `500ms`),
  `EmitHealthProbeOutcomeTelemetry`, `ResolveHealthMonitorDictionary` (`pt-BR`, `es-ES`, `en-US`) y
  `InfrastructureCheckSchema`.
- **Hallazgos principales:**
  1. `README.md` desactualizado respecto a `HealthCheckResultSchema`, `healthScore` y
     `platform:node`.
  2. `MonitorInfrastructureServiceOptionsSchema.safeParse` falla silenciosamente cayendo a defaults
     si una opción es inválida.
  3. Ausencia de `AbortSignal` hacia `executeHealthCheckAction` tras vencer `Promise.race` y
     triplicación de señales de error al caer en `DOWN`.
- **Siguiente paso:** Verificar el consumo desde `apps/floripa-dignidade/src/app/api/health` y la
  relación con `libs/engines/health-analysis`.
