# UPDATE 2026-11-27 14:20 — Ola 2.1 (`libs/core/telemetry`): Creación de `ClearPrimaryTelemetryVaultAction.ts` (Purga `*Sovereign*`, Paso 2)

- **Contexto:** Undécimo aparato serial de la Ola 2.1 (`@floripa-dignidade/telemetry`), continuando
  la transición sin regresiones de artefactos `*Sovereign*`.
- **Cambios consolidados:**
  - Creado `libs/core/telemetry/src/lib/logic/drivers/ClearPrimaryTelemetryVaultAction.ts`
    consumiendo `PRIMARY_STORAGE_CONFIGURATION` y `GetLocalStorageSafeReference` con contención
    `try/catch` en `removeItem`.
  - Actualizada `.docs-projects/libs/core/telemetry/CONTEXT-telemetry.md` (§4.1 y §7).
- **Siguiente paso:** Crear `RegisterClientVisibilityFlushSensor.ts` (Aparato 12) como reemplazo
  canónico de `RegisterSovereignLastBreathSensor.ts`.
