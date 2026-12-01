# UPDATE 2026-11-20 — Línea Base Inicial (`libs/shared/ui-contracts`)

- **Contexto:** Auditoría conceptual de `@floripa-dignidade/shared-ui-contracts` (`20` archivos).
- **Contratos registrados:** `AriaAttributesSchema`, `UiPrimitivesBaseSchema`/`UiPrimitivesSchema`,
  `GlobalBrandLogoPropertiesSchema`, `GlobalSearchWidgetPropertiesSchema`,
  `NewsletterSubscriptionFormSchema`, `NewsletterSubscriptionFormPropertiesSchema`,
  `CompositeUiSchema`, `MainNavigationHeaderI18nSchema`, `NewsletterSubscriptionFormI18nSchema` + 6
  JSONs trilingües (`pt-BR`, `es-ES`, `en-US`).
- **Hallazgos principales:**
  1. Desfase de versión (`1.2.0` en `package.json` vs `1.3.1` en `src/index.ts`).
  2. `tsconfig.lib.json` incluye tipos `react`/`react-dom` innecesarios y omite `src/**/*.json`.
  3. Defaults en español fijo dentro de `GlobalSearchWidget.schema.ts` e inconsistencias menores de
     sufijos ISO/readonly.
- **Siguiente paso:** Verificar en `libs/shared/ui-foundry` y `apps/floripa-dignidade` el consumo de
  estos esquemas y diccionarios JSON.
