# CONTEXT-ui-contracts — Contratos y Planos de Interfaz (`libs/shared/ui-contracts`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `libs/shared/ui-contracts`
- **Archivo conceptual:** `.docs-projects/libs/shared/ui-contracts/CONTEXT-ui-contracts.md`
- **Paquete:** `@floripa-dignidade/shared-ui-contracts` (`v1.3.1` sincronizada en `package.json` y
  `SHARED_UI_CONTRACTS_VERSION`, `private: true`, `type: "module"`, `sideEffects: false`,
  `exports: { ".": "./src/index.ts" }`)
- **Tags Nx:** `scope:shared`, `type:schema`, `platform:isomorphic`
- **Verificación (`pnpm`):**
  - `pnpm exec nx typecheck @floripa-dignidade/shared-ui-contracts`
    (`tsc -p libs/shared/ui-contracts/tsconfig.lib.json --noEmit`)
  - `pnpm exec nx lint @floripa-dignidade/shared-ui-contracts` (`@nx/eslint:lint`)
  - `pnpm exec nx build @floripa-dignidade/shared-ui-contracts` (`@nx/js:swc` $\rightarrow$
    `dist/libs/shared/ui-contracts`)
  - `pnpm audit:workspace` · `pnpm weaver:build`
- **Estándares aplicables:** OEDP-V18.1 (Source-First / Clean Paths), ISO/IEC 40500 / WAI-ARIA (WCAG
  2.2 AAA), ISO/IEC 11179, ISO/IEC 25010, ADR 0030 (i18n por carpeta de idioma), LGPD (Lei
  13.709/2018).

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Definir la Única Fuente de Verdad (SSOT) para contratos estructurales,
  propiedades de componentes UI, atributos de accesibilidad WAI-ARIA, variantes de composición y
  esquemas/diccionarios lingüísticos base (`header` y `newsletterForm`), de forma agnóstica al
  framework de renderizado.
- **Lo que SÍ hace:**
  - Define atributos WAI-ARIA reutilizables (`AriaAttributesSchema`).
  - Provee la base composable para átomos UI (`UiPrimitivesBaseSchema` / `UiPrimitivesSchema`).
  - Valida propiedades de `GlobalBrandLogo`, `GlobalSearchWidget` y `NewsletterSubscriptionForm`,
    además del payload de entrada del formulario de boletín (correo normalizado con `.trim()` +
    consentimiento LGPD `=== true`).
  - Define esquemas de composición inmutables (`VisualLayoutVariantSchema`,
    `InteractionStateSchema`, `ResponsiveVisibilitySchema`, `CompositeUiSchema`).
  - Aloja esquemas Zod `.readonly()` y diccionarios trilingües en formato `ADR 0030`
    (`i18n/<locale>/{header,newsletterForm}.json`) para `MainNavigationHeader` y
    `NewsletterSubscriptionForm`.
- **Lo que NO hace:**
  - No contiene componentes JSX/React ni estilos CSS (reside en `libs/shared/ui-foundry`).
  - No gestiona estado de UI ni peticiones HTTP (reside en `libs/shared/state-store` y
    `ui-foundry`).
  - No define tokens cromáticos ni tipográficos (reside en `libs/shared/design-system`).
  - No importa ningún paquete interno del monorepo (nodo hoja puro con dependencia única `zod`).

---

## 3. Convenciones e Invariantes Obligatorios

1. **Patrón Base + Readonly para composición Zod:** `UiPrimitivesBaseSchema` se mantiene como
   `ZodObject` sin `.readonly()` para permitir `.merge()` en esquemas hijos antes de sellar cada
   contrato final con `.readonly()` (`UiPrimitivesSchema`, `GlobalBrandLogoPropertiesSchema`,
   `GlobalSearchWidgetPropertiesSchema`, `NewsletterSubscriptionFormPropertiesSchema`).
2. **Nodo hoja puro (`type:schema`):** Cero dependencias de otros workspaces del monorepo ni tipos
   React/DOM (únicamente `zod`, `@swc/helpers` y librería `ES2022`).
3. **Consentimiento LGPD explícito y sanitización en frontera:** `NewsletterSubscriptionFormSchema`
   exige `hasGivenPrivacyConsentBoolean === true` (`ERROR_CONSENT_REQUIRED`) y normaliza el correo
   con `.trim()` previo a `.min(1).email()` y `.toLowerCase()`.
4. **Paridad trilingüe y idioma fuente (`ADR 0030`):** `pt-BR`, `es-ES` y `en-US` mantienen
   estructura de carpeta por idioma con paridad exacta de claves en `header.json` y
   `newsletterForm.json`; los defaults de respaldo en `GlobalSearchWidgetPropertiesSchema` utilizan
   `pt-BR`.
5. **Inmutabilidad integral y semántica `.describe()`:** Todos los contratos públicos, sus
   subobjetos (`labels`, `navigationPaths`, `actions`, `messages`, `validation`,
   `InteractionStateSchema`, `ResponsiveVisibilitySchema`) y campos clave incluyen `.readonly()` y
   `.describe(...)`.
6. **Clean Paths & Source-First:** `src/index.ts` exporta símbolos nominales explícitos (cero
   `export *`), `verbatimModuleSyntax: true`, `noEmit: true`, `composite: false`, `"references": []`
   y `"include": ["src/**/*.ts", "src/**/*.json"]`.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`20` archivos)

```text
libs/shared/ui-contracts/
├── package.json | project.json | README.md | tsconfig.json | tsconfig.lib.json
└── src/
    ├── index.ts                                       # Master Barrel nominal (v1.3.1, OEDP-V18.1)
    └── lib/
        ├── accessibility/
        │   └── AriaContract.schema.ts                 # AriaAttributesSchema (.readonly() + @file + .describe)
        ├── primitives/
        │   ├── UiPrimitives.schema.ts                 # UiPrimitivesBaseSchema + UiPrimitivesSchema (.readonly())
        │   ├── GlobalBrandLogo.schema.ts              # Props + labels accesibles (.readonly() + .describe)
        │   ├── GlobalSearchWidget.schema.ts           # Props + defaults pt-BR + labels (.readonly())
        │   └── NewsletterForm.schema.ts               # Validación formulario LGPD (.trim) + props (.readonly())
        ├── composition/
        │   ├── CompositeUi.schema.ts                  # Variantes layout + estados/visibilidad (.readonly())
        │   ├── MainNavigationHeader.schema.ts         # MainNavigationHeaderI18nSchema (.readonly() integral)
        │   └── NewsletterFormI18n.schema.ts           # NewsletterSubscriptionFormI18nSchema (.readonly() integral)
        └── i18n/
            ├── pt-BR/{header.json, newsletterForm.json}
            ├── es-ES/{header.json, newsletterForm.json}
            └── en-US/{header.json, newsletterForm.json}
```

### 4.2. Ficha Funcional por Aparato

#### A. `src/index.ts` (`94` líneas)

- **Propósito:** Punto de entrada maestro organizado en `6` dominios (`ACCESIBILIDAD UNIVERSAL`,
  `PRIMITIVOS ATÓMICOS`, `IDENTIDAD INSTITUCIONAL`, `MOTORES DE DESCUBRIMIENTO`,
  `CAPTACIÓN CIUDADANA`, `ORQUESTACIÓN DE COMPOSICIÓN`), exportando
  `SHARED_UI_CONTRACTS_VERSION = '1.3.1'` y cada esquema/tipo de forma nominal explícita bajo
  `OEDP-V18.1`.

#### B. Accesibilidad y Primitivos (`accessibility/`, `primitives/`)

- **`AriaContract.schema.ts` (`38` líneas):** `AriaAttributesSchema` (`.readonly()` + `.describe()`)
  con `accessibilityLabelLiteral`, `accessibilityDescribedByReference`,
  `isAccessibilityHiddenBoolean`, `semanticRoleLiteral`, `ariaControlsReference` e
  `isAriaExpandedBoolean`.
- **`UiPrimitives.schema.ts` (`43` líneas):** `UiPrimitivesBaseSchema` (sin `.readonly()` para
  `.merge()`) y `UiPrimitivesSchema` (`.readonly()`) con `technicalIdentifier`, `externalClassName`,
  `isPolymorphicBoolean` (default `false`), `forensicTestIdentifier` y `accessibilityConfiguration`.
- **`GlobalBrandLogo.schema.ts` (`60` líneas):** `GlobalBrandLogoPropertiesSchema` (tamaño `180x60`,
  `isNavigationLinkEnabledBoolean: true`, `visualVariantLiteral: 'STANDARD' | 'MONOCHROME_WHITE'`,
  `labels.{logoAlternativeTextLiteral, navigationAriaLabelLiteral}`) fusionado con
  `UiPrimitivesBaseSchema` y sellado `.readonly()`.
- **`GlobalSearchWidget.schema.ts` (`58` líneas):** `GlobalSearchWidgetPropertiesSchema`
  (`placeholderTextLiteral` default `pt-BR` `'O que você está buscando?'`,
  `minimumCharacterQuantityToSearch` entero `>= 1` default `3`, `isKeyboardShortcutEnabled` default
  `true`, `labels` `.readonly().optional()` con `searchingStatusLiteral` default `'Buscando...'`)
  fusionado con `UiPrimitivesBaseSchema`.
- **`NewsletterForm.schema.ts` (`65` líneas):**
  - `NewsletterSubscriptionFormSchema`: `electronicMailAddressLiteral`
    (`.trim().min(1).email().transform(lower)`) y `hasGivenPrivacyConsentBoolean` (`=== true`), con
    códigos `ERROR_EMAIL_REQUIRED`, `ERROR_EMAIL_INVALID`, `ERROR_CONSENT_REQUIRED`.
  - `NewsletterSubscriptionFormPropertiesSchema`: `targetApiEndpointPathLiteral` (default
    `'/api/newsletter/subscribe'`) y `visualVariantLiteral` (`'STANDARD' | 'MINIMAL'`) fusionado con
    `UiPrimitivesBaseSchema`.

#### C. Composición y Silos Lingüísticos (`composition/`, `i18n/`)

- **`CompositeUi.schema.ts` (`83` líneas):** `VisualLayoutVariantSchema`, `InteractionStateSchema`
  (`.readonly()`), `ResponsiveVisibilitySchema` (`.readonly()`) y `CompositeUiSchema`
  (`.readonly()`), con `.describe()` completos.
- **`MainNavigationHeader.schema.ts` (`46` líneas) + `i18n/<locale>/header.json`:**
  `navigationPaths` (`.readonly()`) y `actions` (`.readonly()`).
- **`NewsletterFormI18n.schema.ts` (`63` líneas) + `i18n/<locale>/newsletterForm.json`:** `labels`
  (`.readonly()`), `messages` (`.readonly()`) y `validation` (`.readonly()`).

#### D. Manifiestos, TS/Nx y Documentación (`package.json`, `project.json`, `tsconfig*.json`, `README.md`)

- Nivelados a `v1.3.1`, _Source-First_ puro (`--noEmit`,
  `"include": ["src/**/*.ts", "src/**/*.json"]`, cero `"references"`, cero tipos React/DOM) y
  `README.md` corregido bajo `OEDP-V18.1`.

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** **Ola 3.2 (`4/4`) completada:**
  - Aparato 1: `AriaContract.schema.ts`, `UiPrimitives.schema.ts`, `GlobalBrandLogo.schema.ts` y
    `NewsletterForm.schema.ts` con `@file`, `.describe()`, `.trim()` y purga léxica `OEDP-V18.1`.
  - Aparato 2: `GlobalSearchWidget.schema.ts` (defaults `pt-BR` `'O que você está buscando?'` /
    `'Buscando...'` y `.readonly()` en `labels`) y `src/lib/composition/*` (`.readonly()` en todos
    los subobjetos y purga léxica).
  - Aparato 3: `src/index.ts` con `@file`, `SHARED_UI_CONTRACTS_VERSION = '1.3.1'`, exportaciones
    nominales explícitas y purga de metáforas.
  - Aparato 4: `package.json` (`1.3.1`), `project.json` (verificado con `--noEmit` y `cache: true`),
    `tsconfig.json` / `tsconfig.lib.json` (_Source-First_ puro con `"src/**/*.json"` sin tipos
    React/DOM) y `README.md` (`OEDP-V18.1`, nodo hoja puro sin dependencia falsa de
    `design-system`).
- **`[PROYECTADO]`** Alineación coordinada de sufijos de `GlobalSearchWidget.schema.ts` junto a
  `GlobalSearchWidget.tsx` en `Ola 3.3`, contratos compartidos adicionales (p. ej.
  `GlobalActionButton`, tarjetas cívicas) y pruebas unitarias espejo en `tests/`.

---

## 6. Dependencias y Flujo de Datos

- **Consume:** `zod`, `@swc/helpers` (sin dependencias de otros workspaces del monorepo).
- **Consumido por:** `libs/shared/ui-foundry`, `apps/floripa-dignidade`
  (`LoadNavigationHeaderDictionary`, páginas y secciones) y el compilador i18n Weaver
  (`libs/tools`).

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos en Ola 3.2 (`4/4` Aparatos — Cierre Completado)

- **Desfase de versión (`1.2.0` $\rightarrow$ `1.3.1`) en `package.json` y descripción ISO.**
- **Configuración `tsconfig.json` y `tsconfig.lib.json`:** Retirados `"references"`, `"files": []`,
  `jsx`/`react`/`react-dom`/`DOM` e incorporado `"src/**/*.json"` en `include`.
- **Defaults en español en `GlobalSearchWidget.schema.ts`:** Reemplazados por valores `pt-BR`
  (`'O que você está buscando?'` y `'Buscando...'`, `ADR 0030`) preservando compatibilidad con
  `GlobalSearchWidget.tsx` y `MobileNavigationDrawer.tsx`.
- **`.readonly()` y `.describe()` completos:** Sellados en `labels` de búsqueda,
  `InteractionStateSchema`, `ResponsiveVisibilitySchema` y subobjetos de
  `MainNavigationHeaderI18nSchema` y `NewsletterSubscriptionFormI18nSchema`.
- **Purga léxica y corrección de `README.md`:** Eliminadas referencias `OEDP-V17.0`, `Zenith`,
  `Sovereign Data`, `Aduana de ADN`, `Bunker`, `Foundry`, `Blueprints`, `Ladrillos` y la falsa
  dependencia hacia `@floripa-dignidade/shared-design-system`.

### Mejoras Pendientes (Coordinadas con Ola 3.3 / QA)

1. **Sufijos ISO en `GlobalSearchWidget.schema.ts` (`isKeyboardShortcutEnabled`,
   `minimumCharacterQuantityToSearch`):**
   - _Hallazgo:_ Ambos nombres carecen de sufijo final `*Boolean` / `*Quantity` según
     `ISO/IEC 11179`, preservados en Ola `3.2` para no romper `GlobalSearchWidget.tsx` (`TS2339`).
   - _Propuesta gradual:_ Al intervenir `GlobalSearchWidget.tsx` en **Ola 3.3**, evaluar migración
     coordinada (o `.transform()` compatible) junto con la conexión al diccionario localizado de
     búsqueda.
2. **Cobertura de contratos adicionales y pruebas espejo en `tests/`:**
   - _Propuesta gradual:_ Añadir especificaciones Zod en `tests/src/lib/shared/ui-contracts/` y
     evaluar extracción de contratos de `GlobalActionButton` si aparecen nuevos consumidores
     externos.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

Para auditar o modificar este paquete desde `_granular-snapshoots/targets-list.txt`
(`pnpm run granular`):

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\shared\ui-contracts
```
