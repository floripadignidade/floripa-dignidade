# UPDATE 2026-11-30 15:40 — Ola 5.6 (`libs/modules/newsletter`): Cierre Integral

- **Contexto:** Nivelación completa de `@floripa-dignidade/newsletter` (`v1.2.0`) bajo `OEDP-V18.1`
  y `ADR 0030`.
- **Cambios consolidados:**
  - `GenerateDoubleOptInEmailHtml.ts`, `DispatchNewsletterVerification.ts` &
    `DispatchNewsletterVerification.schema.ts`: Añadido botón/enlace clicable hacia
    `/api/newsletter/confirm?token=...&locale=...` con escape HTML preventivo y soporte para
    remitentes RFC (`"Nombre <correo>"`).
  - `InsertPendingSubscriberRecord.ts` & `ResolveExistingSubscriberConflict.ts` _(nuevo)_: Manejo
    idempotente de `409 Conflict` rotando token para `PENDING_VERIFICATION`/`UNSUBSCRIBED` y
    evitando reenvío o enumeración para `ACTIVE`.
  - `LoadNewsletterLinguisticDictionary.ts`: Diccionarios estáticos validados en `ReadonlyMap`
    (`TS7053` resuelto, compatible con Turbopack/Edge), `ResolveCorrelationIdentifier` y cero `as`.
  - `i18n/{pt-BR,es-ES,en-US}.json` & `NewsletterI18n.schema.ts`: Purga de
    `'verificación soberana'`, `.readonly()` integral y nueva clave `ctaButtonLiteral`.
  - `BuildCloudPatchHeaders.ts`, `ExecuteCloudActivationRequest.ts`, `ActivateCloudSubscription.ts`,
    `SavePendingSubscriptionToSupabase.ts`, `ProcessNewsletterSubscriptionRequest.ts`,
    `src/index.ts` (`v1.2.0` nominal), `package.json`/`project.json` (`platform:node`, `--noEmit`),
    `tsconfig*.json`, `README.md`, `tests/package.json` y
    `tests/src/lib/modules/newsletter/NewsletterModule.spec.ts`.
- **Siguiente paso:** Ejecutar verificación terminal de `5.6` y avanzar a **Ola 5.7
  (`@floripa-dignidade/whatsapp-communication-service`)**.
