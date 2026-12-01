# UPDATE 2026-11-27 21:58 — Ola 2.5 (`libs/core/communication-providers`): `safeParse`, Correlación Unificada y Timeout `10_000 ms` en `SendTransactionalEmail.ts`

- **Contexto:** Tercer aparato serial de la Ola 2.5 (`@floripa-dignidade/resend-provider`).
  `SendTransactionalEmail.ts` ejecutaba `ResendConfigurationSchema.parse()` fuera de control
  (`ZodError` crudo), generaba correlación aislada mediante `GenerateCorrelationIdentifier()`,
  utilizaba casteos `as OperationCode` / `as ModuleIdentifier`, carecía de timeout en
  `resendClientInstance.emails.send(...)` y conservaba `"ADUANA DE ADN DEL CORREO"`.
- **Cambios consolidados:**
  - Sustituido `.parse()` por `validateConfigurationOrThrowAction` con `safeParse(...)`, emitiendo
    `CRITICAL` (`INVALID_RESEND_CONFIGURATION`) con solo nombres de campos inválidos y lanzando
    `ValidationException('CONFIGURACION_PROVEEDOR_RESEND_INVALIDA')`.
  - Adoptado `ResolveCorrelationIdentifier(correlationIdentifierFallback)`
    (`correlationIdentifierFallback?: string`).
  - Reemplazados todos los casteos `as` por `ModuleIdentifierSchema.parse(...)` y
    `OperationCodeSchema.parse(...)` en constantes de módulo.
  - Incorporado `executeEmailSendWithTimeoutAction` (`10_000 ms` vía `Promise.race` + `clearTimeout`
    en `finally`) y purgada la metáfora `"ADUANA DE ADN DEL CORREO"`.
  - Actualizada
    `.docs-projects/libs/core/communication-providers/CONTEXT-communication-providers.md` (§2, §3,
    §4.1, §4.2.C, §5, §6 y §7).
- **Siguiente paso:** Actualizar `libs/core/communication-providers/resend/src/index.ts` con
  exportaciones nominales explícitas y `CORE_RESEND_PROVIDER_VERSION = '1.1.0'` bajo `OEDP-V18.1`
  (Aparato 4 de Ola 2.5).
