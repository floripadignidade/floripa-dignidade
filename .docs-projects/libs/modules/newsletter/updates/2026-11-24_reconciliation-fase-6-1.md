# UPDATE 2026-11-24 — Reconciliación Fase 6.1 (`libs/modules/newsletter`)

- **Contexto:** Auditoría y reconciliación de
  `.docs-projects/libs/modules/newsletter/CONTEXT-newsletter.md` frente a los `27` archivos reales
  del módulo, sus `2` gateways Edge en `apps/floripa-dignidade/src/app/api/newsletter` (`10`
  archivos) y `database/02_ecosystem_operational_ledgers.sql` (Fase 6.1 de `TODO-DOCS.md`).
- **Cambios consolidados:**
  - Estandarizada la ficha bajo las `8` secciones canónicas con estados `[IMPLEMENTADO]`,
    `[PARCIAL]` y `[PROYECTADO]` y conteo exacto de líneas por aparato.
  - Rectificada la falsa alarma SQL previa: confirmado que `correlation_id` y
    `activation_correlation_id` **sí existen** en `public.newsletter_subscribers` (`database/02_`).
  - Documentados nuevos hallazgos verificados en integración real: ruptura de propagación de
    `correlationIdentifier` en `subscribe/route.ts` y `confirm/route.ts`, doble reporte
    `ReportForensicException` entre dominio y gateways, confirmación de ausencia de enlace clicable
    en `GenerateDoubleOptInEmailHtml.ts` y falta de manejo de `409 Conflict` en
    `InsertPendingSubscriberRecord.ts`.
  - Registrada la deuda de fronteras (`platform:isomorphic` vs `resend-provider`), `4` archivos
    `> 150` líneas, `export *` y `1.1.1` vs `1.2.0`, `i18n/` plano con `'verificación soberana'`,
    `README.md` obsoleto y residuos en `tsconfig.json`/`project.json`.
  - Actualizada la Sección `8` al protocolo vigente `FD-GRANULAR-SNAPSHOT-PROTOCOL-02`.
