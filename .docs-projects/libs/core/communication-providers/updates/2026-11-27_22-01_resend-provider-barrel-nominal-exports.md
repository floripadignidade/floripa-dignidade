# UPDATE 2026-11-27 22:01 — Ola 2.5 (`libs/core/communication-providers`): Exportaciones Nominales en `src/index.ts`

- **Contexto:** Cuarto aparato serial de la Ola 2.5 (`@floripa-dignidade/resend-provider`).
  `libs/core/communication-providers/resend/src/index.ts` empleaba `export *` sobre
  `ResendEmail.schema.ts`, citaba `OEDP-V14.0` y omitía la constante de versión.
- **Cambios consolidados:**
  - Reemplazado `export *` por exportaciones nominales explícitas (`ResendConfigurationSchema`,
    `TransactionalEmailPayloadSchema`, `type IResendConfiguration`,
    `type ITransactionalEmailPayload`, `AuditResendHealthProbe`, `SendTransactionalEmail`).
  - Expuesta `CORE_RESEND_PROVIDER_VERSION = '1.1.0'` sincronizada con `package.json`.
  - Nivelada la cabecera TSDoc (`@file`, `OEDP-V18.1`, `ISO/IEC 11179`, `ISO/IEC 25010`, `LGPD`) y
    verificada la compatibilidad con `DispatchNewsletterVerification.ts`.
  - Actualizada
    `.docs-projects/libs/core/communication-providers/CONTEXT-communication-providers.md` (§1, §3,
    §4.1, §4.2.A, §4.2.C, §4.2.D, §5 y §7).
- **Siguiente paso:** Nivelar `package.json`, `project.json`, `tsconfig.json`, `tsconfig.lib.json`,
  retirar la carpeta vacía `others/` y crear `README.md` bajo `OEDP-V18.1` para sellar el cierre
  `5/5` de la Ola 2.5 (Aparato 5).
