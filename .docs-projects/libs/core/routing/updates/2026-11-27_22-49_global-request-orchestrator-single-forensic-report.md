# UPDATE 2026-11-27 22:49 — Ola 2.6 (`libs/core/routing`): Reporte Forense Único y Correlación Unificada en `GlobalRequestOrchestrator.ts`

- **Contexto:** Tercer aparato serial de la Ola 2.6 (`@floripa-dignidade/routing`). En su bloque
  `catch`, `GlobalRequestOrchestrator.ts` invocaba `ReportForensicException` y enseguida
  `EmitTelemetrySignal` (`severityLevelLiteral: 'CRITICAL'`), duplicando alertas críticas por el
  mismo incidente; además usaba `GenerateCorrelationIdentifier()` y conservaba `"Enjambre Atómico"`.
- **Cambios consolidados:**
  - Eliminada la emisión duplicada `EmitTelemetrySignal` en `catch`, delegando el reporte único en
    `ReportForensicException(normalizedException, correlationIdentifier)`.
  - Extraído `normalizeOrchestratorFailureAction` (`complexity <= 4`), adoptado
    `ResolveCorrelationIdentifier` con soporte opcional para `x-floripa-correlation-id` entrante y
    purgado el comentario `"Enjambre Atómico"` bajo `OEDP-V18.1`.
  - Actualizada `.docs-projects/libs/core/routing/CONTEXT-routing.md` (§2, §3, §4.1, §4.2.B, §5, §6
    y §7).
- **Siguiente paso:** Reemplazar `export *` por exportaciones nominales explícitas y exponer
  `CORE_ROUTING_VERSION = '1.1.2'` en `libs/core/routing/src/index.ts` (Aparato 4 de Ola 2.6).
