# UPDATE 2026-11-27 15:30 — Ola 2.1 (`libs/core/telemetry`): Migración a `ClearPrimaryTelemetryVaultAction` y Atomización SRP en `SynchronizeTelemetryBufferAction.ts`

- **Contexto:** Decimoquinto aparato serial de la Ola 2.1 (`@floripa-dignidade/telemetry`).
  `SynchronizeTelemetryBufferAction.ts` consumía `ClearSovereignTelemetryVaultAction`, presentaba
  `172` líneas (`> 150`) y operaba en el límite de complejidad `10`.
- **Cambios consolidados:**
  - Migrado `libs/core/telemetry/src/lib/logic/drivers/internal/SynchronizeTelemetryBufferAction.ts`
    de `ClearSovereignTelemetryVaultAction` hacia `ClearPrimaryTelemetryVaultAction`.
  - Extraídos `hasPendingSignalsToSynchronizeAction` y `dispatchBufferedSignalsByRuntimeAction`,
    reduciendo la complejidad ciclomática por función a `<= 4` y el archivo a `149` líneas
    (`<= 150`).
  - Purgada la referencia heredada `bóveda local` y actualizada
    `.docs-projects/libs/core/telemetry/CONTEXT-telemetry.md` (§3, §4.2.C, §5 y §7).
- **Siguiente paso:** Migrar `LogTransportDriver.ts` hacia `RegisterClientVisibilityFlushSensor.ts`
  (Aparato 16).
