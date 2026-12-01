# UPDATE 2026-11-27 14:35 — Ola 2.1 (`libs/core/telemetry`): Migración de `PersistTelemetrySignalsToLocalStorage.ts` hacia `PRIMARY_STORAGE_CONFIGURATION`

- **Contexto:** Decimotercer aparato serial de la Ola 2.1 (`@floripa-dignidade/telemetry`),
  iniciando el desacoplamiento de los consumidores respecto a `SovereignStorageConfiguration.ts`.
- **Cambios consolidados:**
  - Migrado `libs/core/telemetry/src/lib/logic/drivers/PersistTelemetrySignalsToLocalStorage.ts` de
    `SOVEREIGN_STORAGE_CONFIGURATION` a `PRIMARY_STORAGE_CONFIGURATION`
    (`./internal/PrimaryStorageConfiguration`).
  - Actualizada `.docs-projects/libs/core/telemetry/CONTEXT-telemetry.md` (§4.2.C, §5 y §7).
- **Siguiente paso:** Migrar `RetrieveTelemetryBatchFromLocalStorage.ts` hacia
  `PRIMARY_STORAGE_CONFIGURATION` y purgar su TSDoc heredado (Aparato 14).
