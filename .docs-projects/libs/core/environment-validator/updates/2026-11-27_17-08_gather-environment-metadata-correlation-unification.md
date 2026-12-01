# UPDATE 2026-11-27 17:08 — Ola 2.3 (`libs/core/environment-validator`): Unificación de `correlationIdentifier` en `GatherEnvironmentMetadata.ts`

- **Contexto:** Primer aparato serial de la Ola 2.3 (`@floripa-dignidade/environment-validator`).
  `GatherEnvironmentMetadata()` generaba un `CorrelationIdentifier` independiente respecto al
  orquestador `ValidateEnvironmentContract`, fragmentando la trazabilidad en
  `system_telemetry_logs`.
- **Cambios consolidados:**
  - Añadido parámetro opcional `correlationIdentifier?: string` en `GatherEnvironmentMetadata`
    resuelto mediante `ResolveCorrelationIdentifier` (preservando compatibilidad con llamadas sin
    argumentos).
  - Reemplazados casteos `as ModuleIdentifier` / `as OperationCode` por validación `.parse(...)` y
    sellado `contextMetadataSnapshot` con `Object.freeze(...)`.
  - Purgada la referencia `"SANEADO Zenith"` en TSDoc y actualizada
    `.docs-projects/libs/core/environment-validator/CONTEXT-environment-validator.md` (§4.2.C, §5 y
    §7).
- **Siguiente paso:** Crear `ValidateEnvironmentContract.ts` conectando el parámetro
  `correlationIdentifier` hacia `GatherEnvironmentMetadata` y convertir
  `ValidateEnvironmentAduana.ts` en puente `@deprecated` (Aparato 2 de Ola 2.3).
