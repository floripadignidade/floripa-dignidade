# 05. PROMPT GRANULAR: ACTUALIZACIÓN DE INTERNACIONALIZACIÓN, WEAVER, BRANDING, UI Y SEO

**Identificador:** FD-PROMPT-GRANULAR-05  
**Protocolo:** OEDP-V18.1  
**Prompt Maestro Padre:**
`.docs/05-prompts-actualizacion-ia/00_prompt_maestro_auditoria_documental.md`  
**Raíz Oficial del Monorepo:**
`C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade`

---

## 1. OBJETIVO Y ALCANCE DOCUMENTAL

Auditar, consolidar y redactar **uno a uno** los dos estándares técnicos vacíos residentes en
`.docs/01-arquitectura-tecnica/frontend-e-internacionalizacion/`, reflejando con fidelidad absoluta
el catálogo BCP 47, el compilador Weaver, los tokens visuales, los componentes UI, la carpeta
`public/` física y las reglas de rendimiento/SEO del Portal:

1. `.docs/01-arquitectura-tecnica/frontend-e-internacionalizacion/01_internacionalizacion_universal_y_compilador_weaver.md`
   _(Crear desde 0)_
   - **Absorbe de cuarentena:** `internationalization-i18n.md` (ADR 0030) e
     `internationalization-weaver-engine.md` (corrigiendo rutas, exclusiones y estado de paridad
     real).
2. `.docs/01-arquitectura-tecnica/frontend-e-internacionalizacion/02_identidad_visual_activos_publicos_responsivo_y_seo.md`
   _(Crear desde 0)_
   - **Absorbe de cuarentena:** `branding-and-visual-identity-manifesto.md`,
     `graphic-assets-and-public-vault.md`, `mobile-first-responsive.md`,
     `frontend-portal-strategy.md` y `seo-performance.md` (contrastados contra el estado real de
     `public/`, `tailwind.config.js`, `next.config.js`, `design-system` y `ui-foundry`).

---

## 2. PRECONDICIÓN DE EVIDENCIA (SNAPSHOT GRANULAR OBLIGATORIO)

Antes de confeccionar cualquiera de los 2 documentos de
`.docs/01-arquitectura-tecnica/frontend-e-internacionalizacion/`, verifica que dispongas en tu
sesión activa del snapshot granular (`_granular-snapshoots/targets-list.txt`) con estas rutas
exactas:

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\contracts\src\lib\internationalization
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\tools\src\lib\i18n-builder
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\reports\internationalization-audit-report.json
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\shared\design-system
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\shared\ui-contracts
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\shared\ui-foundry
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\shared\utility
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\floripa-dignidade\next.config.js
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\floripa-dignidade\tailwind.config.js
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\floripa-dignidade\package.json
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\floripa-dignidade\src\app\layout.tsx
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\floripa-dignidade\src\app\fonts.ts
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\floripa-dignidade\src\app\global.css
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\floripa-dignidade\src\app\[locale]\layout.tsx
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\floripa-dignidade\src\app\[locale]\page.tsx
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\floripa-dignidade\src\app\[locale]\sections
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\floripa-dignidade\src\app\[locale]\logic
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\floripa-dignidade\public
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\content-manager-system\public
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\floripa-dignidade\src\app\i18n
```

_(Solicita adicionalmente los archivos fuente correspondientes de
`.docs/99-archivo-legado-para-purga/manifestos-deprecados/` si aún no están en tu contexto)._

---

## 3. LÍNEA BASE DE VERDAD Y BRECHAS VERIFICADAS EN CÓDIGO (OBLIGATORIO DOCUMENTAR)

Al redactar ambos archivos de `.docs/01-arquitectura-tecnica/frontend-e-internacionalizacion/`,
contrasta la especificación teórica contra estos hechos reales observados en el monorepo:

### 3.1. Internacionalización Universal (`libs/contracts`) y Compilador Weaver (`libs/tools/src/lib/i18n-builder/`)

- `[IMPLEMENTADO]` **Catálogo SSOT BCP 47 (`libs/contracts/src/lib/internationalization/`):**
  - `SUPPORTED_LOCALES_REGISTRY` consolida **27** entradas validadas al cargar módulo por
    `LocalesRegistryCollectionSchema`: **3 activas** (`pt-BR` default, `es-ES`, `en-US` en
    `ActiveLocalesCatalog.ts`), **12 variantes regionales planificadas**
    (`PlannedRegionalVariantsCatalog.ts`: `pt-PT`, `pt-AO`, `pt-MZ`, `es-419`, `es-AR`, `es-UY`,
    `es-PY`, `es-CL`, `es-CO`, `es-VE`, `es-MX`, `en-GB`) y **12 globales/humanitarias
    planificadas** (`PlannedGlobalLocalesCatalog.ts`, incluyendo `ar-SA` RTL y scripts ISO 15924
    `zh-Hans-CN`, `zh-Hant-TW`).
- `[IMPLEMENTADO]` **Motor Weaver (`InternationalizationDictionaryBuilder.ts` + 14 átomos):**
  - Purga `apps/floripa-dignidade/src/app/i18n/dictionaries`, inicializa directorios con
    verificación `W_OK`, descubre silos `i18n/` en `libs/` y `apps/` excluyendo
    `apps/floripa-dignidade/src/app/i18n` y `schemas/`, soporta formato dual (`FOLDER_PER_LOCALE` y
    `LEGACY_FLAT_FILE`), audita paridad de claves hoja frente a `pt-BR` (`AuditLocaleKeyParity.ts`),
    ordena claves alfabéticamente y emite `reports/internationalization-audit-report.json`.
- `[BRECHA_DETECTADA]` **Diccionarios Compilados y Reporte Weaver Desactualizados frente al Código
  Actual:**
  - `reports/internationalization-audit-report.json` (`2026-11-19T19:33:50.777Z`) reporta `28`
    módulos (`isParityVerifiedBoolean: true`, `0` violaciones), pero
    **`apps/floripa-dignidade/denuncia` y `apps/floripa-dignidade/prensa` NO figuran aún** en el
    reporte ni en `apps/floripa-dignidade/src/app/i18n/dictionaries/{pt-BR,es-ES,en-US}.json`
    (requieren re-ejecutar `pnpm weaver:build`).
- `[BRECHA_DETECTADA]` **Migración Incompleta de Silos Legados y Validación por Esquema:**
  - De los `28` módulos en el reporte, **13 siguen en formato `LEGACY_FLAT_FILE`**
    (`contracts/identity`, `core/{analytics,environment-validator,exceptions,telemetry}`,
    `engines/{adversarial-simulation-engine,impact-analytics-engine}`,
    `modules/{messaging-engine,newsletter,reputation-engine,territorial-engine}`,
    `apps/floripa-dignidade/{newsletter/welcome,observatorio}`).
  - El Weaver verifica sintaxis JSON, objeto plano y paridad de claves hoja, pero **no valida los
    JSON compilados contra el esquema Zod individual de cada silo**.
  - En los diccionarios compilados persisten referencias legadas (`INFRASTRUCTURE_CORE_AUDITOR` en
    `contracts/identity`; `"Neural Sentinel"`, `"Aduana"`, `"soberana"`/`"sovereign"` en `core/*`,
    `engines/*` y `modules/newsletter`).
- `[BRECHA_DETECTADA]` **Selector de Idioma Ausente:** `MainNavigationHeader.tsx` no incorpora aún
  un `LanguageSwitcher` consumiendo `ACTIVE_LOCALES_ENTRIES_COLLECTION`.

### 3.2. Identidad Visual (`design-system`), Contratos (`ui-contracts`) y Componentes (`ui-foundry`)

- `[IMPLEMENTADO]` **Design System (`libs/shared/design-system`):** `ColorHexSchema` (Branded),
  `TypographyScaleSchema`, `DesignSystemSchema` y `GlobalThemeConfiguration` (`Inter`, `Lexend`,
  `baseLineHeightNumeric: 1.6`, `minimumTouchAreaSizeQuantity: 44`).
- `[IMPLEMENTADO]` **UI Contracts (`libs/shared/ui-contracts`):** `AriaAttributesSchema`,
  `UiPrimitivesBaseSchema`/`UiPrimitivesSchema`, `GlobalBrandLogoPropertiesSchema`,
  `GlobalSearchWidgetPropertiesSchema`, `NewsletterSubscriptionFormSchema` (email normalizado +
  consentimiento LGPD `=== true`), `CompositeUiSchema` y diccionarios
  `i18n/<locale>/{header,newsletterForm}.json`.
- `[IMPLEMENTADO]` **UI Foundry (`libs/shared/ui-foundry`):** `GlobalActionButton` (Radix Slot
  polimórfico + `ResolveActionButtonPresentation.ts` que fusiona `externalClassName` y `className`),
  `GlobalBrandLogo`, `GlobalSearchWidget` (`Ctrl/Cmd+K`), `GlobalMainNavigationHeader`
  (`ResolveHeaderPresentationState` contraste desde `scroll = 0`, rutas localizadas
  `ResolveLocalizedNavigationPath`), `NewsletterSubscriptionForm` (`useNewsletterSubscription` con
  masking LGPD y cascada `ResolveActiveSubscriptionLocale`).
- `[BRECHA_DETECTADA]` **Desconexión entre `design-system` y `tailwind.config.js` / `ui-foundry`:**
  - `apps/floripa-dignidade/tailwind.config.js` define los colores hexadecimales directamente
    (añadiendo `#001E3D`, `#002244`, `#002852`, `#005C99`, `#EFF4FA`, `#DCE6F2`, `#F7B84B`,
    `#0F172A`) sin consumir `@floripa-dignidade/shared-design-system`; `ui-foundry` usa clases
    Tailwind fijas (`amber-500`, `navy-900`, `slate-*`, `red-*`) y no importa `design-system`.
  - `libs/shared/design-system`: desfase de versión (`1.3.0` en `package.json` vs `1.3.1` en
    `src/index.ts`), `project.json` carece de target `lint` y `cache: true`, y no hay paleta `DARK`.
- `[BRECHA_DETECTADA]` **Defectos de UI / Accesibilidad / Controles Inactivos en `ui-foundry` y
  Frontpage:**
  - `MobileNavigationDrawer.tsx`: no recibe `closeMobileMenuAction` (no se cierra al pulsar enlaces,
    backdrop o `Escape`), anida un landmark `<main>` dentro de `<motion.nav>` (violación
    HTML5/WAI-ARIA), bloquea re-emisión de telemetría tras la primera apertura
    (`hasMountedBooleanReference`) y contiene etiquetas ARIA/búsqueda fijas (`"Menu Lateral Móvel"`,
    `"Links Institucionais"`, `"EXPLORANDO..."`).
  - `DesktopNavigationMenu.tsx` fija `aria-label="Navegación Primaria"` en español;
    `GlobalSearchWidget.schema.ts` fija defaults en español (`'¿Qué estás buscando?'`,
    `'Explorando...'`).
  - `GlobalSearchWidget.tsx` (`SearchFeedbackPanel.tsx` sin `'use client'`) es solo indicador visual
    sin llamada a `/api/search` ni `ExecuteFuzzySearch`.
  - Botones CTA sin acción real (`isPolymorphicBoolean={false}`, solo telemetría):
    `HEADER_DONATE_CTA`, `MOBILE_DRAWER_DONATE_CTA`, y los 2 botones de `FrontpageHero.tsx`.
  - `GlobalBrandLogo.tsx` enlaza a `href="/"` sin `ResolveLocalizedNavigationPath`;
    `NewsletterConversionZone.tsx` y `ValuePropositionGrid.tsx` tienen literales en portugués fijos
    (`"Transparência em tempo real"`, `"Pilares estratégicos e impacto social"`).
  - `libs/shared/ui-foundry/package.json` declara `1.1.2` vs `1.2.0` en `src/index.ts` e incluye
    `@floripa-dignidade/shared-state-store` sin consumo en `src/`;
    `libs/shared/ui-contracts/package.json` declara `1.2.0` vs `1.3.1` en `src/index.ts`.

### 3.3. Activos Públicos (`public/`), Next.js Config, SEO y Utilidades (`shared-utility`)

- `[IMPLEMENTADO]` **Configuración Next.js (`apps/floripa-dignidade/next.config.js`):**
  `typedRoutes: true`, `transpilePackages` (19 paquetes), `images` AVIF/WebP con lista blanca TLS
  estricta (`*.supabase.co`, `*.storage.supabase.co`, `*.vercel.app/api/media-vault/**` + env URLs)
  e inyección de `GlobalSecurityHeaders.json` en `/(.*)`.
- `[IMPLEMENTADO]` **Tipografía y CSS (`fonts.ts`, `global.css`, `layout.tsx`,
  `[locale]/layout.tsx`):** `Inter` + `Lexend` (`display: 'swap'`), escala fluida `clamp`,
  `touch-target-min` (44x44px), `:focus-visible` ámbar 3px, `PersistenceGuardian` en `RootLayout` y
  `generateStaticParams` dinámico en `[locale]/layout.tsx`.
- `[BRECHA_DETECTADA]` **Ausencia Física casi Total en `public/` (`apps/floripa-dignidade/public/` y
  `apps/content-manager-system/public/`):**
  - En `apps/floripa-dignidade/public/` **solo existen** `.gitkeep`, `favicon.ico` (en raíz
    `/favicon.ico`) y `robots.txt`. **No existen** `/brand/floripa-dignidade-logo-color.png`,
    `/brand/floripa-dignidade-logo-white.png`, `/brand/favicon.ico`, `/brand/pwa/*`,
    `/brand/logos/*`, `/meta/*` ni `/manifest.webmanifest` (referenciados por `layout.tsx` y
    `GlobalBrandLogo.tsx`, provocando `404` en runtime).
  - En `apps/content-manager-system/public/` **solo existen** `.gitkeep` y `favicon.ico` (faltan
    `/brand/favicon.ico`, `/brand/favicon/favicon.svg` y `/meta/opengraph-image.png`).
- `[BRECHA_DETECTADA]` **SEO, `robots.txt`, `sitemap` y `<html lang>`:**
  - `apps/floripa-dignidade/public/robots.txt` autoriza rutas obsoletas (`/ecosistema-solidario`) y
    bloquea `/denuncia-ciudadana/` mientras referencia `https://floripa-dignidade.org/sitemap.xml`
    (no existe `sitemap.xml` ni `src/app/sitemap.ts`, y las rutas reales son `/identidad`,
    `/transparencia`, `/prensa`, `/denuncia`, `/observatorio/gastos-publicos`).
  - `src/app/layout.tsx` fija `lang={DEFAULT_LOCALE_IDENTIFIER}` (`pt-BR`) estáticamente en `<html>`
    incluso al servir `/es-ES` o `/en-US`.
  - No existe `<Footer>` global ni inyección JSON-LD (`NewsArticle` / `Organization`) en páginas.
- `[BRECHA_DETECTADA]` **`libs/shared/utility`:** `README.md` está vacío (`0 bytes`); `package.json`
  (`1.1.0`) vs `src/index.ts` (`1.3.0`); `GlobalSecurityHeaders.json` emite
  `X-Powered-By: Floripa-Dignidade-Zenith-Engine` (fingerprinting innecesario) y `X-XSS-Protection`
  (cabecera legada); `PersistMultimediaEvidence` acopla `SUPABASE_SERVICE_ROLE_KEY` dentro de un
  paquete `platform:isomorphic`; `BuildStorageAccessUrl` genera `/object/public/` incluso para
  evidencias privadas; y `ExecuteCloudStorageUpload` + `PersistMultimediaEvidence` duplican
  `CRITICAL` + `ReportForensicException`.

---

## 4. INSTRUCCIONES DE EJECUCIÓN PARA LA IA CONSUMIDORA

1. **Procesamiento Serial:** Redacta y entrega **un solo documento por turno**
   (`01_internacionalizacion_universal_y_compilador_weaver.md` primero, luego
   `02_identidad_visual_activos_publicos_responsivo_y_seo.md`).
2. **Estructura Obligatoria:** Aplica la plantilla de 6 secciones definida en
   `00_prompt_maestro_auditoria_documental.md` con etiquetas `[IMPLEMENTADO]`, `[PARCIAL]`,
   `[PROYECTADO]` y `[BRECHA_DETECTADA]`.
3. **Purga Léxica Estricta:** Erradica términos informales en prosa normativa y etiqueta cualquier
   identificador heredado aún vivo en código con `[DEUDA_NOMENCLATURA_PARA_PURGA]`.
4. **Cierre de Cuarentena:** Al finalizar ambos estándares, indica los 7 manifiestos legados de
   `.docs/99-archivo-legado-para-purga/manifestos-deprecados/` habilitados para purga en
   `.docs/TODO-DOCS.md` (`7.20` a `7.26`).

---

## 5. PROTOCOLO DE VERIFICACIÓN TERMINAL (`pnpm`)

```bash
pnpm weaver:build
pnpm exec nx run-many -t lint typecheck --projects=@floripa-dignidade/shared-design-system,@floripa-dignidade/shared-ui-contracts,@floripa-dignidade/shared-ui-foundry,@floripa-dignidade/shared-utility,@floripa-dignidade/tools,@floripa-dignidade/floripa-dignidade --parallel=1
pnpm format:check
pnpm build:portal
```

---

## 6. MEJORAS FUTURAS E IMPLEMENTACIÓN GRADUAL

1. **Re-compilación Weaver e Inclusión de `prensa`/`denuncia` (Corto Plazo):** Ejecutar
   `pnpm weaver:build` para integrar `apps/floripa-dignidade/{denuncia,prensa}` en
   `dictionaries/*.json` y `reports/internationalization-audit-report.json`, y continuar la
   migración de los `13` silos `LEGACY_FLAT_FILE` restantes a `FOLDER_PER_LOCALE`.
2. **Provisión Física de `public/` y Alineación SEO (`robots.txt` / `sitemap.ts`) (Corto Plazo):**
   Materializar `/brand/`, `/brand/pwa/`, `/meta/`, `manifest.webmanifest` y `src/app/sitemap.ts`,
   actualizar `robots.txt` a las rutas reales, y sincronizar `<html lang>` dinámico por `[locale]`.
3. **Corrección de Accesibilidad y Controles en `ui-foundry` y Frontpage (Corto Plazo):** Propagar
   cierre de `MobileNavigationDrawer` (enlaces/backdrop/Escape), reemplazar `<main>` interno del
   drawer por `<div>`, añadir `LanguageSwitcher` con `ACTIVE_LOCALES_ENTRIES_COLLECTION`, conectar
   CTAs de Hero/Donación y cablear `GlobalSearchWidget` a `ExecuteFuzzySearch` / `/api/search`.
4. **Unificación Visual `design-system` ↔ Tailwind y Saneamiento `shared-utility` (Mediano
   Plazo):** Derivar tokens en `tailwind.config.js` desde `shared-design-system`, retirar
   `X-Powered-By` personalizado de `GlobalSecurityHeaders.json`, separar exportaciones server-only
   (`PersistMultimediaEvidence`) de utilidades cliente, diferenciar URLs firmadas para evidencias
   privadas y poblar `libs/shared/utility/README.md`.
5. **Validación Zod Automática por Silo en Weaver y Evolución Next-Gen (Largo Plazo):** Validar en
   `InternationalizationDictionaryBuilder` los JSON contra el esquema `*.i18n.schema.ts` de cada
   módulo, habilitar división de diccionarios por ruta y generación de tipos para claves de
   traducción.

---
