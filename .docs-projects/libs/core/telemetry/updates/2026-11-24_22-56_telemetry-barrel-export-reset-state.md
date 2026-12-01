# UPDATE 2026-11-24 22:56 — Nivelación de Build: Exportación de `ResetTelemetryTransportStateAction` en `libs/core/telemetry/src/index.ts`

- **Contexto:** Para erradicar la mezcla de importación dinámica y estática que provocaba `3`
  errores `@nx/enforce-module-boundaries` en `@floripa-dignidade/qa-mirror`, el barril de
  `@floripa-dignidade/telemetry` debe exponer `ResetTelemetryTransportStateAction`.
- **Cambios consolidados:**
  - Exportado nominalmente `ResetTelemetryTransportStateAction` junto a
    `QueueTelemetrySignalForTransportAction` en `libs/core/telemetry/src/index.ts` y saneadas las
    cabeceras de dominio en TSDoc.
  - Actualizada `.docs-projects/libs/core/telemetry/CONTEXT-telemetry.md` (§4.2.D, §5, §6 y §7).
- **Siguiente paso:** Migrar `tests/src/lib/core/telemetry/LogTransportDriver.spec.ts` a importación
  estática usando `ResetTelemetryTransportStateAction()` (Turno 8).
