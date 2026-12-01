# UPDATE 2026-11-27 20:17 — Ola 2.3 (`libs/core/environment-validator`): Saneamiento de `EnvironmentTokens.schema.ts` y Transición de `EMERGENCY_SECURITY_TOKEN`

- **Contexto:** Tercer aparato serial de la Ola 2.3 (`@floripa-dignidade/environment-validator`).
  `PostgresUniformResourceLocatorSchema` emitía mensajes fijos para `DATABASE_URL` / `postgresql://`
  pese a validar `DIRECT_DATABASE_URL` y `postgres://`, `ResendApiKeySecretSchema` carecía de
  `.describe(...)` y `Environment.schema.ts` exigía `SOVEREIGN_EMERGENCY_TOKEN` consumido en
  `ValidateInfrastructureAdministrativeAuthority.ts`, `.env.example` y `.github/workflows/ci.yml`.
- **Cambios consolidados:**
  - Corregidos los mensajes de `PostgresUniformResourceLocatorSchema` en
    `EnvironmentTokens.schema.ts` hacia `'FORMATO_DE_URL_POSTGRES_INVALIDO'` y
    `'LA_URL_POSTGRES_DEBE_INICIAR_CON_postgresql://_O_postgres://'`, añadida `.describe(...)` en
    `ResendApiKeySecretSchema` y purgada `"Bóveda atómica"` en TSDoc.
  - Añadido `EMERGENCY_SECURITY_TOKEN` como clave canónica en `Environment.schema.ts` con resolución
    dual determinista (`resolveEmergencySecurityTokenTransitionAction`) frente al alias
    `@deprecated SOVEREIGN_EMERGENCY_TOKEN`, manteniendo `100%` de retrocompatibilidad en
    `IEnvironmentVariables`, `ValidateInfrastructureAdministrativeAuthority.ts`, `.env.example` y
    `.github/workflows/ci.yml`.
  - Actualizada `.docs-projects/libs/core/environment-validator/CONTEXT-environment-validator.md`
    (§2, §3, §4.1, §4.2.A, §4.2.B, §5 y §7).
- **Siguiente paso:** Intervenir `libs/core/environment-validator/src/index.ts` para importar
  directamente desde `ValidateEnvironmentContract.ts` y migrar consumidores inmediatos de
  `ValidateEnvironmentAduana` (Aparato 4 de Ola 2.3).
