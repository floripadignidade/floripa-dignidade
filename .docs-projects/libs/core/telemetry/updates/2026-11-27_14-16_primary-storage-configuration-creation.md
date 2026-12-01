# UPDATE 2026-11-27 14:16 — Ola 2.1 (`libs/core/telemetry`): Creación de `PrimaryStorageConfiguration.ts` (Purga `*Sovereign*`, Paso 1)

- **Contexto:** Décimo aparato serial de la Ola 2.1 (`@floripa-dignidade/telemetry`). Inicio de la
  sustitución sin regresiones de los artefactos `*Sovereign*` (`SovereignStorageConfiguration.ts`,
  `ClearSovereignTelemetryVaultAction.ts`, `RegisterSovereignLastBreathSensor.ts`).
- **Cambios consolidados:**
  - Creado `libs/core/telemetry/src/lib/logic/drivers/internal/PrimaryStorageConfiguration.ts`
    exportando `PRIMARY_STORAGE_CONFIGURATION` sellado con `Object.freeze(...)` y preservando los
    valores exactos de `VAULT_KEY_LITERAL`, `MAXIMUM_BYTE_CAPACITY_QUANTITY` (`5_242_880`) y
    `PRUNING_RETENTION_QUANTITY` (`100`).
  - Actualizada `.docs-projects/libs/core/telemetry/CONTEXT-telemetry.md` (§4.1 y §7).
- **Siguiente paso:** Crear `ClearPrimaryTelemetryVaultAction.ts` (Aparato 11) consumiendo
  `PRIMARY_STORAGE_CONFIGURATION`, antes de migrar consumidores y retirar los archivos legados.
