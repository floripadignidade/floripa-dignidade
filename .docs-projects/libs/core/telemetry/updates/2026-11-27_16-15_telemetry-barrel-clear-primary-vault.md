# UPDATE 2026-11-27 16:15 — Ola 2.1 (`libs/core/telemetry`): Exposición Canónica de `ClearPrimaryTelemetryVaultAction` en `src/index.ts`

- **Contexto:** Decimoséptimo aparato serial de la Ola 2.1 (`@floripa-dignidade/telemetry`).
  `libs/core/telemetry/src/index.ts` seguía exportando `ClearPrimaryTelemetryVaultAction` como alias
  de `./lib/logic/drivers/ClearSovereignTelemetryVaultAction`, manteniendo un enlace vivo hacia el
  archivo legado.
- **Cambios consolidados:**
  - Actualizado `libs/core/telemetry/src/index.ts` para importar y exportar
    `ClearPrimaryTelemetryVaultAction` directamente desde
    `./lib/logic/drivers/ClearPrimaryTelemetryVaultAction`.
  - Expuesto `ClearSovereignTelemetryVaultAction` como alias `@deprecated` apuntando a
    `ClearPrimaryTelemetryVaultAction` para transición sin regresiones, dejando
    `ClearSovereignTelemetryVaultAction.ts`, `SovereignStorageConfiguration.ts` y
    `RegisterSovereignLastBreathSensor.ts` con cero consumidores internos.
  - Actualizada `.docs-projects/libs/core/telemetry/CONTEXT-telemetry.md` (§4.1, §4.2.D, §5 y §7).
- **Siguiente paso:** Ejecutar el Aparato 18 (purga física de `SovereignStorageConfiguration.ts`,
  `ClearSovereignTelemetryVaultAction.ts` y `RegisterSovereignLastBreathSensor.ts`, más
  actualización de `README.md` y revisión final de `InitializeTelemetryWorker.ts` /
  `TelemetryWorkerInstanceStore.ts`).
