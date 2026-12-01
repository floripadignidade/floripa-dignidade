# UPDATE 2026-11-29 15:37 — Ola 3.3 (`libs/shared/ui-foundry`): Cierre Integral `6/6` (Aparatos 4 y 5)

- **Contexto:** Cierre completo de la **Ola 3.3** sobre `@floripa-dignidade/shared-ui-foundry`, tras
  auditar físicamente el `100%` (`42/42`) de los archivos del workspace junto con sus contratos y
  consumidores reales en `apps/floripa-dignidade`.
- **Cambios consolidados:**
  - **Aparato 4 (Formulario de Boletín Ciudadano — `11` archivos):**
    - Corregida falla de tipado nominal en `SubscriptionInputGroup.tsx`
      (`ModuleIdentifierSchema.parse` / `OperationCodeSchema.parse`) y migrado
      `<GlobalActionButton>` a `externalClassName`.
    - Reemplazados todos los casteos `as` por `.parse(...)` y sellado `Object.freeze(...)` en
      `NewsletterSubscriptionForm.tsx` y `EmitNewsletterSubscriptionTelemetry.ts`.
    - Eliminado `JSON.stringify`/`JSON.parse(... as unknown)` en `NewsletterSubscriptionForm.tsx` y
      `useNewsletterSubscription.ts` manteniendo memoización directa vía `useMemo`.
    - Endurecido `DispatchNewsletterSubscriptionRequest.ts` (`10s` timeout + abort explícito
      `NEWSLETTER_GATEWAY_TIMEOUT` + orden seguro de cabeceras) y reubicado `'use client'` a línea
      `1` en `NewsletterInfrastructureAlert.tsx`.
    - Purgadas metáforas heredadas y mejorada accesibilidad WCAG (`aria-hidden="true"`,
      `role="alert"`, `aria-label`) en `SubscriptionConsentBlock.tsx`,
      `SubscriptionSuccessState.tsx` y `SubscriptionInputGroup.tsx`; atomizado
      `ResolveActiveSubscriptionLocale.ts` (`<= 150` líneas); añadidas etiquetas `@file` y
      `.readonly()` en esquemas.
  - **Aparato 5 (Cierre de Paquete y Memoria Conceptual):**
    - Actualizados `src/index.ts` (purga léxica bajo `OEDP-V18.1`), `package.json` (`"1.2.0"` y
      remoción verificada de `@floripa-dignidade/shared-state-store`, `clsx` y `tailwind-merge`),
      `tsconfig.json` (`"src/**/*.json"`) y `tsconfig.lib.json` (`"module": "Preserve"`,
      `"src/**/*.json"`, cero `outDir` residual), y verificado `project.json` (`--noEmit` +
      `cache: true`).
    - Reescrito `libs/shared/ui-foundry/README.md` bajo `OEDP-V18.1` y actualizada
      `.docs-projects/libs/shared/ui-foundry/CONTEXT-ui-foundry.md`.
- **Siguiente paso:** Iniciar la **Ola 3.4 (`@floripa-dignidade/shared-state-store`)** auditando sus
  `38` archivos junto con sus consumidores activos en `apps/floripa-dignidade`,
  `interaction-engine`, `messaging-engine` y `shared-utility`.
