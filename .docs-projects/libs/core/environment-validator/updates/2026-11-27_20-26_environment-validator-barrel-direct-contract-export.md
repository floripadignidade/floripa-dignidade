# UPDATE 2026-11-27 20:26 — Ola 2.3 (`libs/core/environment-validator`): Exportación Directa de `ValidateEnvironmentContract` en `src/index.ts`

- **Contexto:** Cuarto aparato serial de la Ola 2.3 (`@floripa-dignidade/environment-validator`).
  `libs/core/environment-validator/src/index.ts` importaba `ValidateEnvironmentAduana` y la
  re-exportaba como alias `ValidateEnvironmentContract` desde
  `./lib/logic/ValidateEnvironmentAduana`.
- **Cambios consolidados:**
  - Actualizado `libs/core/environment-validator/src/index.ts` para exportar
    `ValidateEnvironmentContract` directamente desde `./lib/logic/ValidateEnvironmentContract`,
    manteniendo `ValidateEnvironmentAduana` como exportación `@deprecated` desde
    `./lib/logic/ValidateEnvironmentAduana` para preservar retrocompatibilidad en
    `financial-ingestion-engine`, `territorial-engine` y `messaging-engine`.
  - Auditados `apps/floripa-dignidade/src/instrumentation.ts` y
    `apps/content-manager-system/src/payload.config.ts`, confirmando que ambos consumen
    canónicamente `ValidateEnvironmentContract`.
  - Purgada la metáfora `"almas lingüísticas"` en la cabecera TSDoc de `src/index.ts` y actualizada
    `.docs-projects/libs/core/environment-validator/CONTEXT-environment-validator.md` (§4.1, §4.2.D,
    §5 y §7).
- **Siguiente paso:** Auditar e intervenir `ReportEnvironmentIntegrityViolation.ts` y el silo
  `src/lib/i18n/` (`EnvironmentLinguisticDictionary.schema.ts` + `{pt-BR,es-ES,en-US}.json`) para
  eliminar casteos `as`, añadir `Object.freeze` y purgar metáforas heredadas (Aparato 5 de Ola 2.3).
