# UPDATE 2026-11-20 — Línea Base Inicial (`libs/modules/newsletter`)

- **Contexto:** Auditoría conceptual completa de `@floripa-dignidade/newsletter` (`27` archivos).
- **Capacidades registradas:** `ProcessNewsletterSubscriptionRequest` (alta `PENDING_VERIFICATION` +
  Resend), `ActivateCloudSubscription` (`PENDING_VERIFICATION` -> `ACTIVE`),
  `LoadNewsletterLinguisticDictionary` (cascada ADR 0030 + fallback memoria) y
  `ConfirmNewsletterSubscription` (`@deprecated`).
- **Hallazgos críticos:**
  1. `ExecuteCloudActivationRequest` envía `activation_correlation_id` en el `PATCH` sobre
     `newsletter_subscribers`, columna ausente en `database/02_ecosystem_operational_ledgers.sql`.
  2. `InsertPendingSubscriberRecord` no maneja reintentos ni conflictos `409` si el envío de correo
     falla tras insertar `PENDING_VERIFICATION`.
  3. `GenerateDoubleOptInEmailHtml` muestra el UUID sin enlace clickable de confirmación; el paquete
     está marcado `platform:isomorphic` pese a depender de `@floripa-dignidade/resend-provider`
     (`platform:node`).
- **Siguiente paso:** Auditar `/api/newsletter/subscribe` y `/api/newsletter/confirm` en
  `apps/floripa-dignidade` y confirmar la corrección de columnas en `newsletter_subscribers`.

---
