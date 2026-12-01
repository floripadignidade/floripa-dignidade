# `@floripa-dignidade/shared-ui-contracts`

**Estándar:** OEDP-V18.1 (Source-First / Clean Paths) · ISO/IEC 11179 · ISO/IEC 25010 · ISO/IEC
40500 (W3C WCAG 2.2 AAA)  
**Versión:** `1.3.1`  
**Clasificación Nx:** `scope:shared` · `type:schema` · `platform:isomorphic`

---

## 1. Propósito Arquitectónico

Biblioteca hoja de contratos estructurales Zod e interfaces tipográficas de interfaz de usuario del
ecosistema **Floripa Dignidade**. Define la Única Fuente de Verdad (SSOT) para atributos de
accesibilidad WAI-ARIA, propiedades de componentes primitivos, variantes de composición visual y
esquemas/diccionarios lingüísticos base (`header` y `newsletterForm`), de forma totalmente agnóstica
al motor de renderizado.

### Fronteras Modulares (`type:schema`)

Este paquete opera como **nodo hoja puro** en el grafo Nx:

- **Dependencias internas permitidas:** ninguna (`[]`). No importa
  `@floripa-dignidade/shared-design-system` ni ningún otro paquete del monorepo.
- **Dependencia externa única de runtime:** `zod` (`^3.25.76`).

```mermaid
flowchart LR
  ZOD["zod ^3.25.76"] --> UIC["@floripa-dignidade/shared-ui-contracts (type:schema)"]
  UIC --> UIF["@floripa-dignidade/shared-ui-foundry (type:ui)"]
  UIC --> APP["apps/floripa-dignidade (type:app)"]
  UIC --> WVR["Compilador i18n Weaver (libs/tools)"]
```

---

## 2. Estructura Interna

- `src/lib/accessibility/AriaContract.schema.ts`: Contrato inmutable `AriaAttributesSchema`
  (`IAriaAttributes`) para cumplimiento WAI-ARIA / WCAG 2.2 AAA.
- `src/lib/primitives/`:
  - `UiPrimitives.schema.ts`: Base composable `UiPrimitivesBaseSchema` (para `.merge()`) y contrato
    sellado `UiPrimitivesSchema`.
  - `GlobalBrandLogo.schema.ts`: `GlobalBrandLogoPropertiesSchema` (dimensiones, variantes
    cromáticas y etiquetas accesibles).
  - `GlobalSearchWidget.schema.ts`: `GlobalSearchWidgetPropertiesSchema` (umbral de caracteres,
    atajo `Ctrl/Cmd + K` y etiquetas).
  - `NewsletterForm.schema.ts`: `NewsletterSubscriptionFormSchema` (validación LGPD de correo y
    consentimiento `=== true`) y `NewsletterSubscriptionFormPropertiesSchema`.
- `src/lib/composition/`:
  - `CompositeUi.schema.ts`: `VisualLayoutVariantSchema`, `InteractionStateSchema`,
    `ResponsiveVisibilitySchema` y `CompositeUiSchema`.
  - `MainNavigationHeader.schema.ts`: `MainNavigationHeaderI18nSchema`.
  - `NewsletterFormI18n.schema.ts`: `NewsletterSubscriptionFormI18nSchema`.
- `src/lib/i18n/<bcp47>/{header,newsletterForm}.json`: Silos trilingües (`pt-BR`, `es-ES`, `en-US`)
  conformes a ADR 0030.
- `src/index.ts`: Punto de entrada único con exportaciones nominales explícitas y
  `SHARED_UI_CONTRACTS_VERSION`.

---

## 3. Verificación Terminal (`pnpm`)

```bash
pnpm exec nx typecheck @floripa-dignidade/shared-ui-contracts
pnpm exec nx lint @floripa-dignidade/shared-ui-contracts
pnpm exec nx build @floripa-dignidade/shared-ui-contracts
pnpm weaver:build
pnpm audit:workspace
```
