# UPDATE 2026-11-27 15:20 — Ola 2.1 (`libs/core/telemetry`): Migración a `PRIMARY_STORAGE_CONFIGURATION` y Purga Léxica en `RetrieveTelemetryBatchFromLocalStorage.ts`

- **Contexto:** Decimocuarto aparato serial de la Ola 2.1 (`@floripa-dignidade/telemetry`),
  completando el desacoplamiento de los lectores/escritores principales respecto a
  `SovereignStorageConfiguration.ts`.
- **Cambios consolidados:**
  - Migrado `libs/core/telemetry/src/lib/logic/drivers/RetrieveTelemetryBatchFromLocalStorage.ts`
    hacia `PRIMARY_STORAGE_CONFIGURATION` (`./internal/PrimaryStorageConfiguration`).
  - Protegido `localStorageReference.getItem(...)` dentro de `try/catch`, extraído
    `parseValidatedTelemetrySignalsAction` en pasada única (`complexity <= 4`) y purgada la
    terminología heredada (`OEDP-V17.0`, `Zod Sovereign DNA`, `bóveda`, `Aduana`).
  - Actualizada `.docs-projects/libs/core/telemetry/CONTEXT-telemetry.md` (§4.2.C, §5 y §7).
- **Siguiente paso:** Migrar `SynchronizeTelemetryBufferAction.ts` de
  `ClearSovereignTelemetryVaultAction` hacia `ClearPrimaryTelemetryVaultAction` (Aparato 15).
