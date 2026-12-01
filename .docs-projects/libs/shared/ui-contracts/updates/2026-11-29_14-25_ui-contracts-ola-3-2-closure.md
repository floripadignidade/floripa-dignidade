# UPDATE 2026-11-29 14:25 — Ola 3.2 (`libs/shared/ui-contracts`): Cierre 4/4 — Contratos, Manifiestos, Source-First y `README.md`

- **Contexto:** Cierre completo de la **Ola 3.2** sobre `@floripa-dignidade/shared-ui-contracts`
  (Aparatos `1` a `4`), verificado contra sus consumidores en `libs/shared/ui-foundry` y
  `apps/floripa-dignidade`.
- **Cambios consolidados:**
  - **Aparato 1:** Purgadas metáforas (`OEDP-V17.0`, `Zenith`, `Sovereign Data`, `Aduana de ADN`,
    `búnker`), añadidas etiquetas `@file` y `.describe()` en `AriaContract.schema.ts`,
    `UiPrimitives.schema.ts` (preservando `UiPrimitivesBaseSchema` sin `.readonly()`),
    `GlobalBrandLogo.schema.ts` y `NewsletterForm.schema.ts` (con `.trim()` previo en email).
  - **Aparato 2:** Actualizados defaults de `GlobalSearchWidget.schema.ts` a idioma fuente `pt-BR`
    (`'O que você está buscando?'` / `'Buscando...'`), sellado `.readonly()` en `labels`,
    `InteractionStateSchema`, `ResponsiveVisibilitySchema` y subobjetos de
    `MainNavigationHeader.schema.ts` / `NewsletterFormI18n.schema.ts`, y purgados comentarios en
    `src/lib/composition/*`.
  - **Aparato 3:** Añadido `@file` y purgadas metáforas (`Foundry`, `Blueprints`, `ADN`, `Zenith`,
    `Ladrillos`) en `src/index.ts` manteniendo exportaciones nominales explícitas (`v1.3.1`).
  - **Aparato 4:** Sincronizada `"version": "1.3.1"` en `package.json`, verificado `project.json`
    (`--noEmit` + `cache: true`), alineados `tsconfig.json` y `tsconfig.lib.json` al patrón
    _Source-First_ puro (`"src/**/*.json"`, sin `"references"` ni tipos `react`/`react-dom`),
    reescrito `README.md` bajo `OEDP-V18.1` (corrigiendo la falsa dependencia hacia `design-system`
    y WCAG 2.2 AAA), y actualizada
    `.docs-projects/libs/shared/ui-contracts/CONTEXT-ui-contracts.md`.
- **Siguiente paso:** Iniciar la **Ola 3.3 (`@floripa-dignidade/shared-ui-foundry`)**.
