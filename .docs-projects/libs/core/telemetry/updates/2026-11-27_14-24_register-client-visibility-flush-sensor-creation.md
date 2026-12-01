# UPDATE 2026-11-27 14:24 — Ola 2.1 (`libs/core/telemetry`): Creación de `RegisterClientVisibilityFlushSensor.ts` (Purga `*Sovereign*`, Paso 3)

- **Contexto:** Duodécimo aparato serial de la Ola 2.1 (`@floripa-dignidade/telemetry`), completando
  la creación de los `3` reemplazos canónicos para los artefactos `*Sovereign*`.
- **Cambios consolidados:**
  - Creado
    `libs/core/telemetry/src/lib/logic/drivers/internal/RegisterClientVisibilityFlushSensor.ts` con
    guardia sobre `addEventListener`, listener pasivo `visibilitychange` y TSDoc limpio bajo
    `OEDP-V18.1` e ISO/IEC 11179.
  - Actualizada `.docs-projects/libs/core/telemetry/CONTEXT-telemetry.md` (§4.1, §4.2.C, §5 y §7).
- **Siguiente paso:** Migrar los consumidores internos (`PersistTelemetrySignalsToLocalStorage`,
  `RetrieveTelemetryBatchFromLocalStorage`, `SynchronizeTelemetryBufferAction`,
  `LogTransportDriver`, `src/index.ts`) antes de eliminar los `3` archivos `*Sovereign*` legados.
