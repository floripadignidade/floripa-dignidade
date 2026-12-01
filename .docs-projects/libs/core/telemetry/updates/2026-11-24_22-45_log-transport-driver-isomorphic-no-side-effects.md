# UPDATE 2026-11-24 22:45 — Nivelación de Build: Isomorfismo `globalThis` y Cero Side-Effects en `LogTransportDriver.ts`

- **Contexto:** `LogTransportDriver.ts(139,140)` arrojaba `TS2304: Cannot find name 'window'` al
  typecheckear consumidores `platform:node` (`context-snapshot-engine`, `tools`,
  `adversarial-simulation-engine`), además de registrar listeners en nivel superior contradiciendo
  `"sideEffects": false`.
- **Cambios consolidados:**
  - Sustituido `window` directo por el puente tipado `IWindowEventTargetBridge` sobre `globalThis`.
  - Movido el registro de sensores (`visibilitychange` y `online`) a inicialización perezosa
    idempotente (`WeakSet`) dentro de `QueueTelemetrySignalForTransportAction`.
  - Añadido `ResetTelemetryTransportStateAction` para aislamiento limpio de pruebas espejo sin
    `import()` dinámico.
  - Actualizada `.docs-projects/libs/core/telemetry/CONTEXT-telemetry.md`.
- **Siguiente paso:** Restaurar `MAXIMUM_RAW_ANALYTICS_BODY_BYTES_QUANTITY` en
  `AnalyticsEventIngestRequest.schema.ts` (Turno 6) y solicitar `libs/core/telemetry/src/index.ts`
  para completar el puente de `ResetTelemetryTransportStateAction` hacia
  `LogTransportDriver.spec.ts`.
