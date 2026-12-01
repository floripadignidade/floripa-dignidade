# UPDATE 2026-11-27 21:53 — Ola 2.5 (`libs/core/communication-providers`): `safeParse`, Correlación Unificada y Timeout `8_000 ms` en `AuditResendHealthProbe.ts`

- **Contexto:** Segundo aparato serial de la Ola 2.5 (`@floripa-dignidade/resend-provider`).
  `AuditResendHealthProbe.ts` ejecutaba `ResendConfigurationSchema.parse()` fuera de `try/catch`,
  generaba correlación aislada mediante `GenerateCorrelationIdentifier()`, usaba casteos
  `as OperationCode` / `as ModuleIdentifier` y carecía de timeout en
  `resendClientInstance.domains.list()`.
- **Cambios consolidados:**
  - Sustituido `.parse()` por `ResendConfigurationSchema.safeParse(...)` contenido, emitiendo señal
    `CRITICAL` (`INVALID_RESEND_CONFIGURATION`) con únicamente nombres de campo fallidos y
    retornando `false` sin excepciones no capturadas.
  - Adoptado `ResolveCorrelationIdentifier(correlationIdentifierFallback)`
    (`correlationIdentifierFallback?: string`).
  - Reemplazados todos los casteos `as` por `ModuleIdentifierSchema.parse(...)` y
    `OperationCodeSchema.parse(...)` en constantes de módulo.
  - Incorporado `executeDomainsListWithTimeoutAction` (`8_000 ms` vía `Promise.race` +
    `clearTimeout` en `finally`).
  - Actualizada
    `.docs-projects/libs/core/communication-providers/CONTEXT-communication-providers.md` (§2, §3,
    §4.1, §4.2.D, §5, §6 y §7).
- **Siguiente paso:** Refactorizar `SendTransactionalEmail.ts` (`safeParse` $\rightarrow$
  `ValidationException`, `ResolveCorrelationIdentifier`, `.parse()` sin casteos `as`, timeout SRE
  `10_000 ms` y purga léxica) como Aparato 3 de la Ola 2.5.
