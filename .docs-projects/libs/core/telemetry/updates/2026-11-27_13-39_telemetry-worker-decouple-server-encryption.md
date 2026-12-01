# UPDATE 2026-11-27 13:39 — Ola 2.1 (`libs/core/telemetry`): Desacoplamiento de Cifrado Servidor en `TelemetryBackgroundProcessor.worker.ts`

- **Contexto:** Sexto aparato serial de la Ola 2.1 (`@floripa-dignidade/telemetry`).
  `TelemetryBackgroundProcessor.worker.ts` importaba `EncryptTelemetryMetadataSnapshot.ts` para el
  comando `PERFORM_METADATA_ENCRYPTION`, arrastrando código servidor (`SUPABASE_SERVICE_ROLE_KEY` y
  excepciones) al Web Worker del navegador.
- **Cambios consolidados:**
  - Eliminado el import de `EncryptTelemetryMetadataSnapshot.ts` y la rama
    `PERFORM_METADATA_ENCRYPTION` de
    `libs/core/telemetry/src/lib/logic/drivers/TelemetryBackgroundProcessor.worker.ts`, dejando el
    Worker puro para `PERFORM_FORENSIC_HASH` (`GenerateForensicHash.ts`).
  - Atomizado el procesamiento en `executeWorkerCommandAction` y `handleWorkerMessageEventAction`
    con guardia sobre `transactionIdentifier` y manejo explícito `void` en el listener `message`.
  - Actualizada `.docs-projects/libs/core/telemetry/CONTEXT-telemetry.md` (§4.1, §4.2.C, §5 y §7).
- **Siguiente paso:** Alinear `IdentifyComputationRuntime.ts` con `DetermineServerRuntime()`
  (Aparato 7) e iniciar el saneamiento léxico y de configuración
  (`ClearSovereignTelemetryVaultAction`, `RegisterSovereignLastBreathSensor`,
  `SovereignStorageConfiguration`, `package.json` y `tsconfig.json`).
