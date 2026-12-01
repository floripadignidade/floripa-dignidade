# UPDATE 2026-11-25 22:51 — Ola 2.1 (`libs/core/telemetry`): Conexión de `PruneTelemetryCacheStrategy` y Cuota 5 MiB en `PersistTelemetrySignalsToLocalStorage.ts`

- **Contexto:** Tercer aparato serial de la Ola 2.1 (`@floripa-dignidade/telemetry`).
  `PersistTelemetrySignalsToLocalStorage.ts` ejecutaba únicamente un recorte `.slice(-100)` al
  superar `5 MiB`, dejando desconectada `PruneTelemetryCacheStrategy.ts`.
- **Cambios consolidados:**
  - Conectado `PruneTelemetryCacheStrategy` dentro de `PersistTelemetrySignalsToLocalStorage.ts`
    (retención selectiva de hasta `150` señales priorizando `CRITICAL`, `ERROR` y `WARNING`).
  - Añadido `readExistingVaultSignalsAction` con validación por elemento vía
    `TelemetrySignalSchema.safeParse()` y `enforceByteCapacityQuotaAction` para garantizar el techo
    de `5 MiB` incluso con payloads de gran tamaño.
  - Purgada la referencia `OEDP-V17.0` en TSDoc y registrada en `CONTEXT-telemetry.md` (§7) la
    anomalía de `slice(-0)` detectada en `PruneTelemetryCacheStrategy.ts` cuando
    `highPrioritySignalsCollection.length === 150`.
- **Siguiente paso:** Corregir el edge case `slice(-0)` y la higiene léxica de
  `PruneTelemetryCacheStrategy.ts` (Aparato 4).
