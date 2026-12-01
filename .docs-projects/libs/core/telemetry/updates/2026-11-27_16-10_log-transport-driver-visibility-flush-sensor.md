# UPDATE 2026-11-27 16:10 — Ola 2.1 (`libs/core/telemetry`): Migración a `RegisterClientVisibilityFlushSensor` en `LogTransportDriver.ts`

- **Contexto:** Decimosexto aparato serial de la Ola 2.1 (`@floripa-dignidade/telemetry`).
  `LogTransportDriver.ts` aún consumía el símbolo legado `RegisterSovereignLastBreathSensor`,
  bloqueando su purga física en el cierre del paquete.
- **Cambios consolidados:**
  - Migrado `libs/core/telemetry/src/lib/logic/drivers/LogTransportDriver.ts` de
    `RegisterSovereignLastBreathSensor` hacia `RegisterClientVisibilityFlushSensor`
    (`./internal/RegisterClientVisibilityFlushSensor`).
  - Extraídos `isWindowEventTargetAction`, `registerDocumentVisibilitySensorAction` y
    `registerWindowOnlineSensorAction`, manteniendo complejidad ciclomática `<= 3` por función y
    preservando compatibilidad 100% con `LogTransportDriver.spec.ts`.
  - Actualizada `.docs-projects/libs/core/telemetry/CONTEXT-telemetry.md` (§4.2.C, §5 y §7).
- **Siguiente paso:** Actualizar `libs/core/telemetry/src/index.ts` para exponer
  `ClearPrimaryTelemetryVaultAction` directamente desde su módulo canónico y retirar la dependencia
  del símbolo `*Sovereign*` (Aparato 17).
