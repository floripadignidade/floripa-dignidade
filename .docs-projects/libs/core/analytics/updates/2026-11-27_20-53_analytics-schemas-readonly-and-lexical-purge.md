# UPDATE 2026-11-27 20:53 — Ola 2.4 (`libs/core/analytics`): Cota Temporal, `.readonly()` y Purga Léxica en Esquemas

- **Contexto:** Tercer aparato serial de la Ola 2.4 (`@floripa-dignidade/analytics`).
  `AnalyticsEvent.schema.ts` carecía de `.finite().nonnegative()` en `capturedAtMilliseconds` y de
  `.describe()`, mientras `AnalyticsI18n.schema.ts` omitía `.readonly()` en `errors`/`logs` y
  conservaba `"Aduana Lingüística"`, `"Esquema Soberano"` y `"OEDP-V11.0"`.
- **Cambios consolidados:**
  - Actualizado `AnalyticsEvent.schema.ts` con `.finite().nonnegative()`, `.describe(...)` y
    cabecera `OEDP-V18.1`, preservando `ZodReadonly<ZodObject<...>>` para compatibilidad con
    `AnalyticsEventSchema.unwrap()` en `AnalyticsEventIngestRequest.schema.ts`.
  - Actualizado `AnalyticsI18n.schema.ts` añadiendo `.readonly()` en `errors` y `logs`,
    `.describe()` en raíz y purgando todas las metáforas heredadas.
  - Verificada la paridad `3/3` y limpieza léxica en `{pt-BR,es-ES,en-US}.json`.
  - Actualizada `.docs-projects/libs/core/analytics/CONTEXT-analytics.md` (§3, §4.1, §4.2.B, §4.2.C,
    §5 y §7).
- **Siguiente paso:** Reemplazar `export *` por exportaciones nominales explícitas en
  `libs/core/analytics/src/index.ts` tras verificar sus consumidores en `apps/floripa-dignidade`
  (Aparato 4 de Ola 2.4).
