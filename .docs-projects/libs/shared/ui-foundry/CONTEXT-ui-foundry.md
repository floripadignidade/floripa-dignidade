# CONTEXT-ui-foundry — Biblioteca de Componentes UI React 19 (`libs/shared/ui-foundry`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `libs/shared/ui-foundry`
- **Archivo conceptual:** `.docs-projects/libs/shared/ui-foundry/CONTEXT-ui-foundry.md`
- **Paquete:** `@floripa-dignidade/shared-ui-foundry` (`v1.2.0` sincronizada en `package.json` y
  `SHARED_UI_FOUNDRY_VERSION`, `private: true`, `type: "module"`, `sideEffects: false`,
  `exports: { ".": "./src/index.ts" }`)
- **Tags Nx:** `scope:shared`, `type:ui`, `platform:web`
- **Peer Dependencies:** `next` (`~16.1.7`), `react` (`^19.0.0`), `react-dom` (`^19.0.0`)
- **Verificación (`pnpm`):**
  - `pnpm exec nx typecheck @floripa-dignidade/shared-ui-foundry`
    (`tsc -p libs/shared/ui-foundry/tsconfig.lib.json --noEmit`)
  - `pnpm exec nx lint @floripa-dignidade/shared-ui-foundry` (`@nx/eslint:lint`)
  - `pnpm exec nx build @floripa-dignidade/shared-ui-foundry` (`@nx/js:swc` $\rightarrow$
    `dist/libs/shared/ui-foundry`)
  - `pnpm audit:workspace` · `pnpm weaver:build`
- **Estándares aplicables:** OEDP-V18.1 (Source-First / Clean Paths), React 19 + Next.js 16
  (`typedRoutes: true` vía `UrlObject`), W3C WCAG 2.2 AAA / ISO 40500 (touch targets `44px`,
  WAI-ARIA), ISO/IEC 11179, ISO/IEC 25010, ADR 0029, ADR 0030, LGPD (`MaskCitizenIdentity`).

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Materializar los componentes visuales accesibles React 19 (`atoms`,
  `molecules`, `organisms`) de la interfaz ciudadana consumiendo los contratos de
  `@floripa-dignidade/shared-ui-contracts`, utilidades de `@floripa-dignidade/shared-utility`,
  catálogo BCP 47 de `@floripa-dignidade/contracts` y trazabilidad de
  `@floripa-dignidade/telemetry`.
- **Lo que SÍ hace:**
  - Expone `5` componentes públicos en `src/index.ts`: `GlobalActionButton`, `GlobalBrandLogo`,
    `GlobalSearchWidget`, `GlobalMainNavigationHeader` y `NewsletterSubscriptionForm`.
  - Protege el hilo principal (120 FPS) mediante listeners pasivos (`scroll`), `useMemo` sobre
    validaciones `.parse()`, `useCallback`, `memo` y protección contra doble emisión en React 19
    Strict Mode.
  - Preserva rutas localizadas BCP 47 (`/`, `/identidad`, `/transparencia`, `/prensa`, `/denuncia`)
    mediante `ResolveLocalizedNavigationPath` y `UrlObject` (`{ pathname }`).
  - Garantiza cierre accesible de `MobileNavigationDrawer` mediante clic en enlaces, clic en
    backdrop o tecla `Escape`, con semántica HTML5 válida (`<div>` interno en lugar de `<main>`
    anidado en `<nav>`).
  - Ejecuta el flujo cliente completo de suscripción Double Opt-In (`useNewsletterSubscription` +
    `react-hook-form` + `zodResolver` + `AbortController` `10s` + masking PII LGPD).
- **Lo que NO hace:**
  - No exporta esquemas Zod ni tipos de contrato desde `src/index.ts` (residen en
    `@floripa-dignidade/shared-ui-contracts`).
  - No consulta aún el motor de búsqueda real (`/api/search` o `search-engine`) desde
    `GlobalSearchWidget`.
  - No consume estado global en `@floripa-dignidade/shared-state-store` (dependencia eliminada de
    `package.json`).

---

## 3. Convenciones e Invariantes Obligatorios

1. **Aislamiento de contratos:** Los esquemas públicos viven en
   `@floripa-dignidade/shared-ui-contracts`; `ui-foundry` valida propiedades auxiliares con
   `.parse()` memoizado (`useMemo`) y tipa la molécula de búsqueda con
   `IGlobalSearchWidgetPropertiesInput`.
2. **Next.js 16 `typedRoutes` & BCP 47:** Todos los enlaces internos (`GlobalBrandLogo`,
   `NavigationLink`, `MobileNavigationLink`, `MobileEmergencyAction`) preservan el locale activo con
   `ResolveLocalizedNavigationPath` y pasan `{ pathname }` a `<Link>`.
3. **Observabilidad estricta sin casteos `as`:** Todo `ModuleIdentifier` y `OperationCode` se valida
   con `.parse(...)`, y todo `contextMetadataSnapshot` se sella con `Object.freeze(...)`. En
   `GlobalSearchWidget`, la telemetría registra `queryLengthQuantity` en lugar de la consulta cruda.
4. **Directiva React 19 y Accesibilidad WAI-ARIA:** Todo componente interactivo declara
   `'use client';` en la línea `1`, iconos decorativos con `aria-hidden="true"`, roles de
   alerta/estado (`role="alert"` / `role="status"`), áreas táctiles `>= 44x44 px` y contraste WCAG
   AAA desde `scroll = 0`.
5. **LGPD y Resiliencia HTTP en boletín:** `useNewsletterSubscription` enmascara el correo mediante
   `MaskCitizenIdentity` y `DispatchNewsletterSubscriptionRequest` acota la petición con
   `AbortController` (`10s` por defecto, normalizando abortos como `'NEWSLETTER_GATEWAY_TIMEOUT'`).
6. **Clean Paths & Source-First:** `tsconfig.json` y `tsconfig.lib.json` fijan `composite: false`,
   `noEmit: true`, `declaration: false`, `"module": "Preserve"`, `verbatimModuleSyntax: true`,
   `"include": ["src/**/*.ts", "src/**/*.tsx", "src/**/*.json"]`, cero `outDir` residual y cero
   `"references"`.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`42` archivos)

```text
libs/shared/ui-foundry/
├── package.json | project.json | README.md | tsconfig.json | tsconfig.lib.json
└── src/
    ├── index.ts                                                # Exporta 5 componentes UI + SHARED_UI_FOUNDRY_VERSION = '1.2.0'
    └── lib/
        ├── atoms/
        │   ├── GlobalActionButton.tsx                          # Botón accesible polimórfico (Radix Slot)
        │   ├── GlobalBrandLogo.tsx                             # Logo Next Image priority + Link localizado BCP 47
        │   └── global-action-button/
        │       ├── atoms/ButtonLoadingOverlay.tsx
        │       ├── constants/ActionButtonStyles.mapping.ts     # Mapeo congelado + TVisualIntentConfigurationLiteral
        │       └── logic/{EmitActionButtonTelemetry, ResolveActionButtonPresentation}.ts
        ├── molecules/
        │   ├── GlobalSearchWidget.tsx                          # IGlobalSearchWidgetPropertiesInput + queryLengthQuantity
        │   ├── atoms/SearchFeedbackPanel.tsx                   # 'use client' + role="status" + aria-live="polite"
        │   └── hooks/useSearchHardwareSentry.ts                # 'use client' línea 1 + Ctrl/Cmd+K + focus/blur (200ms)
        └── organisms/
            ├── MainNavigationHeader.tsx                        # GlobalMainNavigationHeader (onCloseAction propagado)
            ├── navigation-header/
            │   ├── atoms/{NavigationLink, MobileNavigationLink, NavigationMobileTrigger, MobileEmergencyAction}.tsx
            │   ├── molecules/{DesktopNavigationMenu, NavigationActionsSwarm, MobileNavigationDrawer, MobileNavigationLinkList}.tsx
            │   ├── hooks/{useHeaderSentry, useHeaderMountTelemetry}.ts
            │   └── logic/{ResolveHeaderPresentationState, ResolveLocalizedNavigationPath}.ts
            ├── NewsletterSubscriptionForm.tsx                  # Formulario captación ciudadano LGPD
            └── newsletter-form/
                ├── components/{SubscriptionInputGroup, SubscriptionConsentBlock, NewsletterInfrastructureAlert, SubscriptionSuccessState}.tsx
                ├── hooks/useNewsletterSubscription.ts          # react-hook-form + fetch AbortController + masking
                ├── logic/atoms/{DispatchNewsletterSubscriptionRequest, EmitNewsletterSubscriptionTelemetry, ResolveActiveSubscriptionLocale}.ts
                ├── schemas/UseNewsletterSubscription.schema.ts
                └── i18n/{schemas/NewsletterSubscriptionTelemetryI18n.schema.ts, {pt-BR, es-ES, en-US}/newsletterTelemetry.json}
```

### 4.2. Ficha Funcional por Aparato

#### A. `GlobalActionButton.tsx` (`167` líneas) + `global-action-button/*`

- **Propósito:** Botón atómico accesible con `4` intenciones (`CONVERSION`, `STANDARD`, `OUTLINE`,
  `GHOST`), estado `isExecutionLoadingBoolean` (`ButtonLoadingOverlay` + `aria-busy`), soporte
  polimórfico (`@radix-ui/react-slot`) y mapeo `IUiPrimitives` / `IAriaAttributes`.
- **Flujo:** `ResolveActionButtonPresentation` (`180` líneas) fusiona `externalClassName` +
  `className` nativo y calcula atributos ARIA/botón $\rightarrow$ `handleInteractionAction` bloquea
  si está `disabled`/`loading`, emite `UI_INTERACTION_TRIGGERED` (`EmitActionButtonTelemetry`) y
  ejecuta `onClick`.

#### B. `GlobalBrandLogo.tsx` (`172` líneas)

- **Propósito:** Renderizar `/brand/floripa-dignidade-logo-{color,white}.png` optimizado para LCP
  (`fill`, `priority`), con validación `GlobalBrandLogoPropertiesSchema.parse` memoizada vía
  `useMemo`, enlace localizado con `ResolveLocalizedNavigationPath('/', pathname)` (`UrlObject`) y
  señal `BRAND_HOME_NAVIGATION_TRIGGERED` con identificadores `.parse()` y `Object.freeze`.

#### C. `GlobalSearchWidget.tsx` (`220` líneas) + `useSearchHardwareSentry.ts` (`138`) + `SearchFeedbackPanel.tsx` (`53`)

- **Propósito:** Widget `role="search"` tipado con `IGlobalSearchWidgetPropertiesInput`, memoización
  de `GlobalSearchWidgetPropertiesSchema.parse`, atajo `Ctrl/Cmd + K` (`passive: false`),
  `SearchStatusIcon`, `SearchKeyboardHint` y `SearchFeedbackPanel` (`'use client'`,
  `role="status"`). Emite `SEARCH_INTENT_NOMINAL` al alcanzar el umbral mínimo registrando
  únicamente `queryLengthQuantity` (sin consulta cruda).

#### D. `GlobalMainNavigationHeader.tsx` (`MainNavigationHeader.tsx`, `131` líneas) + `navigation-header/*`

- **Propósito:** Barra fija responsiva (`z-[100]`) con detección de scroll (`> 40px` en
  `useHeaderSentry`), contraste dinámico (`ResolveHeaderPresentationState`), enlaces desktop
  (`/identidad`, `/transparencia`, `/prensa` con `aria-label` localizado en
  `DesktopNavigationMenu`), `NavigationActionsSwarm`, `NavigationMobileTrigger` y
  `MobileNavigationDrawer` (`175` líneas: búsqueda, `MobileNavigationLinkList`,
  `MobileEmergencyAction` con `onNavigateAction`, `<div>` interno semántico, cierre por
  enlaces/backdrop/`Escape` y re-emisión de visibilidad por transición `false -> true`).

#### E. `NewsletterSubscriptionForm.tsx` (`180` líneas) + `newsletter-form/*`

- **Propósito:** Orquestar captación Double Opt-In con `NewsletterSubscriptionFormSchema`, entrada
  `SubscriptionInputGroup` (`ModuleIdentifierSchema.parse` / `OperationCodeSchema.parse`,
  `aria-label`, `externalClassName` en `GlobalActionButton`), consentimiento LGPD
  (`SubscriptionConsentBlock` con `role="alert"`), éxito (`SubscriptionSuccessState`) y alertas
  (`NewsletterInfrastructureAlert` con `'use client'` en línea `1`, `role="alert"` y deduplicación).
- **Flujo:** `useNewsletterSubscription` (`201` líneas, `useMemo` limpio sobre parámetros) resuelve
  BCP 47 (`ResolveActiveSubscriptionLocale`, `121` líneas: override $\rightarrow$ ruta $\rightarrow$
  `<html lang>` $\rightarrow$ `navigator.language` $\rightarrow$ default), enmascara correo
  (`MaskCitizenIdentity`), emite `STARTED` (`EmitNewsletterSubscriptionTelemetry` con `.parse()` y
  `Object.freeze`), despacha `POST` JSON (`DispatchNewsletterSubscriptionRequest`, `110` líneas,
  `AbortController` `10s` con `NEWSLETTER_GATEWAY_TIMEOUT` y `clearTimeout` en `finally`) y cambia a
  éxito (`SUCCESS`) o error (`FAULT`). Silo `i18n/<locale>/newsletterTelemetry.json` validado bajo
  `ADR 0030`.

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** **Ola 3.3 (`6/6` pasos — Cierre Completado):**
  - Aparato 1 (Átomos Base): `GlobalBrandLogo`, `ButtonLoadingOverlay` y
    `ActionButtonStyles.mapping`.
  - Aparato 2 (Molécula de Búsqueda): `SearchFeedbackPanel`, `useSearchHardwareSentry` y
    `GlobalSearchWidget`.
  - Aparatos 3A & 3B (Header y Navegación Móvil): `MainNavigationHeader`, `MobileNavigationDrawer`,
    `MobileNavigationLinkList`, `NavigationMobileTrigger`, `NavigationActionsSwarm`,
    `DesktopNavigationMenu`, `MobileEmergencyAction`, `MobileNavigationLink`, `NavigationLink`,
    `useHeaderMountTelemetry` y `useHeaderSentry`.
  - Aparato 4 (Formulario de Boletín Ciudadano): purga de casteos `as` y corrección tipada en
    `SubscriptionInputGroup.tsx` / `NewsletterSubscriptionForm.tsx` /
    `EmitNewsletterSubscriptionTelemetry.ts`, memoización directa de `.parse()`, timeout `10s` +
    abort explícito en `DispatchNewsletterSubscriptionRequest.ts`, `externalClassName` en
    `GlobalActionButton`, `'use client'` en línea `1` de `NewsletterInfrastructureAlert.tsx`,
    reducción SRP de `ResolveActiveSubscriptionLocale.ts` (`<= 150` líneas) y purga léxica/WCAG en
    todos los componentes y esquemas del formulario.
  - Aparato 5 (Cierre de Paquete): purga léxica en `src/index.ts`, sincronización de versión
    `"1.2.0"` y remoción de dependencias sin consumo (`@floripa-dignidade/shared-state-store`,
    `clsx`, `tailwind-merge`) en `package.json`, verificación de `project.json`, nivelación
    _Source-First_ (`"module": "Preserve"`, `"src/**/*.json"`, cero `outDir`) en `tsconfig*.json` y
    reescritura de `README.md` bajo `OEDP-V18.1`.
- **`[PARCIAL]`** `GlobalSearchWidget` (UI visual lista, pendiente de backend `/api/search`) y
  botones CTA de donación (`HEADER_DONATE_CTA`, `MOBILE_DRAWER_DONATE_CTA`) sin ruta de destino aún.
- **`[PROYECTADO]`** Conectar `GlobalSearchWidget` a `/api/search` (`search-engine`), integrar
  selector `LanguageSwitcher` con `ACTIVE_LOCALES_ENTRIES_COLLECTION` (`ADR 0030`) en el header,
  conectar rutas de donación y añadir pruebas espejo en `tests/src/lib/shared/ui-foundry/`.

---

## 6. Dependencias y Flujo de Datos

- **Consume (en código real `src/`):**
  - `@floripa-dignidade/contracts` (`DEFAULT_LOCALE_IDENTIFIER`, `SUPPORTED_LOCALES_REGISTRY`,
    `SupportedLocaleSchema`, `TSupportedLocale`)
  - `@floripa-dignidade/shared-ui-contracts` (schemas/interfaces de logo, búsqueda, newsletter,
    header, ARIA y primitivos)
  - `@floripa-dignidade/shared-utility` (`GlobalStyleClassMerger`, `MaskCitizenIdentity`)
  - `@floripa-dignidade/telemetry` (`EmitTelemetrySignal`, `GenerateCorrelationIdentifier`,
    `ModuleIdentifierSchema`, `OperationCodeSchema`, tipos)
  - `next/{link,image,navigation}`, `react`, `react-dom` (peer),
    `@radix-ui/{react-navigation-menu,react-slot}`, `framer-motion`, `lucide-react`,
    `react-hook-form`, `@hookform/resolvers`, `zod`.
- **Consumido por:** `apps/floripa-dignidade` (layout `[locale]`, cabecera global, sección de
  newsletter y páginas de conversión/observatorio/error).

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos en Ola 3.3 (`6/6` Pasos — Cierre Completado)

- **Cierre, semántica HTML5/WAI-ARIA y telemetría de `MobileNavigationDrawer`:** Propagado
  `onCloseAction`, soporte de cierre por backdrop y tecla `Escape`, reemplazo de `<main>` interno
  por `<div>`, eliminación de literales hardcoded y corrección de re-emisión `false -> true`.
- **Navegación localizada y `'use client'` en átomos/moléculas:** `GlobalBrandLogo` enlazado vía
  `ResolveLocalizedNavigationPath`, `'use client'` en línea `1` en `SearchFeedbackPanel.tsx`,
  `useSearchHardwareSentry.ts`, `DesktopNavigationMenu.tsx` y `NewsletterInfrastructureAlert.tsx`.
- **Privacidad, memoización `.parse()` y eliminación de casteos `as`:** `GlobalSearchWidget` emite
  `queryLengthQuantity` en lugar de consulta cruda y usa `IGlobalSearchWidgetPropertiesInput`;
  memoización directa de `.parse()` en componentes y hook; erradicados casteos `as` y cadenas planas
  sin `.parse()` en todo el paquete (`ModuleIdentifierSchema.parse` / `OperationCodeSchema.parse` y
  `Object.freeze`).
- **Higiene de `package.json`, `tsconfig*.json`, `src/index.ts` y `README.md`:** Versión `"1.2.0"`
  sincronizada, eliminados `@floripa-dignidade/shared-state-store`, `clsx` y `tailwind-merge` sin
  consumo directo, `"module": "Preserve"` + `"src/**/*.json"` sin `outDir` residual en
  `tsconfig.lib.json`, y purga léxica integral bajo `OEDP-V18.1`.

### Mejoras Pendientes (Ciclo de Portal `Ola 6.1` y QA `Ola 6.3`)

1. **Integración de controles prototipo y selector de idioma en `apps/floripa-dignidade`
   (`Ola 6.1`):**
   - _Hallazgo:_ `GlobalSearchWidget` aún no realiza fetch a `/api/search`; `HEADER_DONATE_CTA` y
     `MOBILE_DRAWER_DONATE_CTA` no enlazan aún a una ruta de apoyo; `GlobalMainNavigationHeader`
     carece de `LanguageSwitcher` conectado a `ACTIVE_LOCALES_ENTRIES_COLLECTION`.
   - _Propuesta gradual:_ Conectar `GlobalSearchWidget` cuando se habilite `/api/search`
     (`@floripa-dignidade/search-engine`), añadir enlace/acción de apoyo institucional e incorporar
     `LanguageSwitcher` en escritorio y móvil.
2. **Mantenibilidad SRP (`> 150` líneas) y cobertura QA (`Ola 6.3`):**
   - _Hallazgo:_ Superan `150` líneas por densidad de TSDoc/JSX/hooks: `GlobalSearchWidget.tsx`
     (`220`), `useNewsletterSubscription.ts` (`201`), `ResolveActionButtonPresentation.ts` (`180`),
     `NewsletterSubscriptionForm.tsx` (`180`), `NavigationLink.tsx` (`177`),
     `MobileNavigationDrawer.tsx` (`175`), `GlobalBrandLogo.tsx` (`172`), `GlobalActionButton.tsx`
     (`167`) y `MobileNavigationLink.tsx` (`151`).
   - _Propuesta gradual:_ Evaluar extracción adicional solo donde aumente cohesión sin añadir
     sobreingeniería y agregar pruebas unitarias en `tests/src/lib/shared/ui-foundry/`
     (especialmente para `ResolveLocalizedNavigationPath`, `ResolveHeaderPresentationState`,
     `GlobalActionButton`, `MobileNavigationDrawer` y `useNewsletterSubscription`).

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

Para auditar o modificar este paquete desde `_granular-snapshoots/targets-list.txt`
(`pnpm run granular`):

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\shared\ui-foundry
```
