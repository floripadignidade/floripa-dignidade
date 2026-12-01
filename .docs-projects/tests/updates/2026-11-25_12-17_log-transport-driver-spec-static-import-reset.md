# UPDATE 2026-11-25 12:17 — Nivelación de Build (Aparato 8/8): Importación Estática y Aislamiento de Estado en `LogTransportDriver.spec.ts`

- **Contexto:** `@floripa-dignidade/qa-mirror` fallaba el lint en
  `ExtractTelemetryIngestBatch.spec.ts`, `ResolveCorrelationIdentifier.spec.ts` y
  `TransmitClientTelemetryBatch.spec.ts` con `@nx/enforce-module-boundaries` debido a que
  `LogTransportDriver.spec.ts` importaba `@floripa-dignidade/telemetry` dinámicamente
  (`await import(...)` + `jest.resetModules()`).
- **Cambios consolidados:**
  - Migrado `tests/src/lib/core/telemetry/LogTransportDriver.spec.ts` a importación estática nominal
    desde `@floripa-dignidade/telemetry` (eliminando `await import(...)`, `typeof import(...)` y
    `jest.resetModules()`).
  - Incorporado `ResetTelemetryTransportStateAction()` en `beforeEach` y `afterEach`, junto con
    `jest.advanceTimersByTimeAsync(0)` en los casos asíncronos de servidor y vaciado de `20`
    señales.
  - Elevado `MockTelemetryWorker` con referencia mutable de contador
    (`activeWorkerCallCounterReference`) renovada por caso para aislar mediciones mientras
    `TelemetryWorkerInstanceStore.ts` conserve la instancia cacheada entre pruebas.
  - Actualizada `.docs-projects/tests/CONTEXT-tests.md` (§2, §4.1, §4.2.B, §5 y §7).
- **Siguiente paso:** Ejecutar la batería completa de verificación del monorepo y arrancar la **Ola
  2 (`libs/core`)** con `DetermineServerRuntime.ts` en `@floripa-dignidade/telemetry`.
