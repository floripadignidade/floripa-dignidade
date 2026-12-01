# UPDATE 2026-11-27 21:22 — Ola 2.5 (`libs/core/communication-providers`): Validación RFC de Remitente, Asunto `200` Chars y Purga Léxica en `ResendEmail.schema.ts`

- **Contexto:** Primer aparato serial de la Ola 2.5 (`@floripa-dignidade/resend-provider`).
  `ResendEmail.schema.ts` rechazaba remitentes con nombre visible (`"Nombre <correo>"`), limitaba el
  asunto a `100` caracteres, omitía `.trim()`/`.min(10)` en `securityApiKeySecret` y conservaba
  `"Email Schema DNA"`, `"Contrato soberano"` y `"OEDP-V13.0"`.
- **Cambios consolidados:**
  - Incorporada `validateResendSenderAddressAction` (`complexity <= 5`) en
    `ResendConfigurationSchema` admitiendo tanto correo puro como formato RFC
    `"Nombre <correo@dominio>"`.
  - Añadido `.trim()` y `.min(10)` en `securityApiKeySecret`, ampliado `emailSubjectLiteral` a
    `max(200)` y completados `.describe(...)` en todos los campos/esquemas.
  - Purgada toda terminología heredada en `ResendEmail.schema.ts` bajo `OEDP-V18.1` e ISO/IEC 11179
    y verificada compatibilidad `100%` con `DispatchNewsletterVerification.ts`.
  - Actualizada
    `.docs-projects/libs/core/communication-providers/CONTEXT-communication-providers.md` (§2, §3,
    §4.1, §4.2.B, §5, §6 y §7).
- **Siguiente paso:** Refactorizar `AuditResendHealthProbe.ts` (`safeParse` controlado,
  `ResolveCorrelationIdentifier`, `.parse()` sin casteos y timeout SRE `8_000 ms`) como Aparato 2 de
  la Ola 2.5.
