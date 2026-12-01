# UPDATE 2026-11-27 17:12 — Ola 2.3 (`libs/core/environment-validator`): Extracción de `ValidateEnvironmentContract.ts` y Puente en `ValidateEnvironmentAduana.ts`

- **Contexto:** Segundo aparato serial de la Ola 2.3 (`@floripa-dignidade/environment-validator`).
  `ValidateEnvironmentContract` residía en `ValidateEnvironmentAduana.ts`, generaba una correlación
  aislada frente a `GatherEnvironmentMetadata` y utilizaba casteos `as ModuleIdentifier` /
  `as OperationCode`.
- **Cambios consolidados:**
  - Creado `libs/core/environment-validator/src/lib/logic/ValidateEnvironmentContract.ts` propagando
    `correlationIdentifier` (resuelto vía `ResolveCorrelationIdentifier`) hacia
    `GatherEnvironmentMetadata(correlationIdentifier)`, reemplazando casteos `as` por `.parse()`,
    sellando `contextMetadataSnapshot` con `Object.freeze` y extrayendo
    `resolveCognitiveProvidersAvailabilityAction` (`complexity <= 5`).
  - Convertido `libs/core/environment-validator/src/lib/logic/ValidateEnvironmentAduana.ts` en
    puente nominal de re-exportación `@deprecated` hacia `./ValidateEnvironmentContract` para
    preservar retrocompatibilidad al 100%.
  - Actualizada `.docs-projects/libs/core/environment-validator/CONTEXT-environment-validator.md`
    (§4.1, §4.2.C, §5 y §7).
- **Siguiente paso:** Auditar `EnvironmentTokens.schema.ts` y `Environment.schema.ts` junto con los
  consumidores de `SOVEREIGN_EMERGENCY_TOKEN` (`ValidateInfrastructureAdministrativeAuthority.ts`,
  `.env.example`, `.github/workflows/ci.yml`) para corregir el mensaje de
  `PostgresUniformResourceLocatorSchema` y planificar/ejecutar la transición segura del token
  administrativo (Aparato 3 de Ola 2.3).
