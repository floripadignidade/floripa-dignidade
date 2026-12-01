# UPDATE 2026-11-20 — Línea Base Inicial (`libs/core/communication-providers`)

- **Contexto:** Auditoría conceptual de `libs/core/communication-providers`
  (`@floripa-dignidade/resend-provider` `v1.1.0`, 8 archivos + subcarpeta vacía `others/`).
- **Aparatos registrados:** `ResendConfigurationSchema`, `TransactionalEmailPayloadSchema`,
  `SendTransactionalEmail` (con masking PII LGPD) y `AuditResendHealthProbe` (con reconocimiento de
  `restricted_api_key`).
- **Hallazgos principales:**
  1. `ResendConfigurationSchema.parse` sin manejo uniforme arroja `ZodError` crudo en envío y rompe
     el contrato `Promise<boolean>` en `AuditResendHealthProbe`.
  2. `defaultFromAddressLiteral` no admite `"Nombre <email>"` y `emailSubjectLiteral` tiene techo
     estricto de `100` chars.
  3. Subcarpeta `others/` vacía y ausencia de `README.md`.
- **Siguiente paso:** Corregir el `safeParse` en la sonda de salud cuando se audite
  `libs/engines/health-monitor` o `libs/modules/newsletter`.
