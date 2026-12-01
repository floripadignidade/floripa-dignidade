# UPDATE 2026-11-25 22:54 — Ola 2.1 (`libs/core/telemetry`): Corrección `slice(-0)` y Purga Léxica en `PruneTelemetryCacheStrategy.ts`

- **Contexto:** Cuarto aparato serial de la Ola 2.1 (`@floripa-dignidade/telemetry`). En
  `PruneTelemetryCacheStrategy.ts`, cuando `highPrioritySignalsCollection.length === 150`,
  `remainingAllowanceQuantity` resultaba `0` y `slice(-0)` devolvía todos los registros de baja
  prioridad en lugar de omitirlos.
- **Cambios consolidados:**
  - Corregido el límite superior con `>= MAXIMUM_RETENTION_QUANTITY` y guardia explícita
    `remainingAllowanceQuantity > 0` en
    `libs/core/telemetry/src/lib/logic/drivers/PruneTelemetryCacheStrategy.ts`.
  - Unificado el particionado en una sola pasada con `ReadonlySet<SeverityLevel>`, ampliado el
    parámetro a `readonly ITelemetrySignal[]` con copia segura y protegido `Date.parse()` ante
    `NaN`.
  - Purgada la terminología heredada (`OEDP-V17.0`, `Zenith`, `Soberana`, `enxames`, `Sentinel`) y
    actualizada `.docs-projects/libs/core/telemetry/CONTEXT-telemetry.md` (§4.2.C, §5 y §7).
- **Siguiente paso:** Auditar e intervenir `EncryptTelemetryMetadataSnapshot.ts` y
  `TelemetryBackgroundProcessor.worker.ts` para desacoplar el cifrado basado en
  `SUPABASE_SERVICE_ROLE_KEY` del contexto navegador.
