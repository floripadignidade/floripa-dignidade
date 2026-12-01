# 02. IDENTIDAD VISUAL, ACTIVOS PÚBLICOS, DISEÑO RESPONSIVO Y SEO TÉCNICO

**Código:** ADR 0028 / ADR 0029 / OEDP-V18.1  
**Estado de Verificación:** AUDITADO CONTRA CÓDIGO REAL  
**Ámbito de Aplicación:** `@floripa-dignidade/shared-design-system`,
`@floripa-dignidade/shared-ui-contracts`, `@floripa-dignidade/shared-ui-foundry`,
`@floripa-dignidade/shared-utility`, `apps/floripa-dignidade` (`tailwind.config.js`,
`postcss.config.js`, `next.config.js`, `fonts.ts`, `global.css`, `layout.tsx`,
`[locale]/sections/*`, `public/`), `apps/content-manager-system/public/`  
**Normas de Referencia:** ISO/IEC 11179 (Nomenclatura Técnica), ISO/IEC 25010 (Usabilidad,
Rendimiento y Mantenibilidad), ISO/IEC 40500 / W3C WCAG 2.2 Nivel AAA, W3C Web App Manifest, Core
Web Vitals (LCP, INP, CLS), Padrão Digital de Governo (Gov.br), LGPD (Lei 13.709/2018).  
**Última Evidencia Auditada:** `2026-11-22` (`libs/shared/design-system/src/*` [3 archivos],
`libs/shared/ui-contracts/src/*` [15], `libs/shared/ui-foundry/src/*` [37],
`libs/shared/utility/src/*` [25],
`apps/floripa-dignidade/{tailwind.config.js,postcss.config.js,next.config.js,src/app/{fonts.ts,global.css,layout.tsx},src/app/[locale]/sections/*}`
[9], `apps/floripa-dignidade/public/*` [3], `apps/content-manager-system/public/*` [2])

---

## 1. Propósito Arquitectónico y Alcance

Este estándar unifica la arquitectura visual, la ingeniería de componentes UI React `19`, la gestión
de activos estáticos frente a almacenamiento cloud, el diseño _Mobile-First_ accesible (WCAG 2.2
AAA) y las reglas de rendimiento y SEO técnico del ecosistema **Floripa Dignidade**.

### 1.1. Absorción Documental (Cuarentena)

Este documento absorbe y reemplaza definitivamente a los siguientes manifiestos de
`.docs/99-archivo-legado-para-purga/manifestos-deprecados/`:

- `branding-and-visual-identity-manifesto.md` (ADR 0029): Paleta institucional Azul Hércules &
  Ámbar, ratios de contraste WCAG 2.2 AAA, jerarquía tipográfica `Lexend` + `Inter` + `monospace`,
  zonas de exclusión del logotipo e iconografía Lucide.
- `graphic-assets-and-public-vault.md` (ADR 0028): Separación estricta entre activos estáticos de
  infraestructura (`public/`) y multimedia dinámica (`media-vault` en Supabase S3), prioridad
  SVG/AVIF/WebP, matriz de favicons/PWA/OpenGraph y retrocompatibilidad con rutas ya referenciadas
  en componentes.
- `mobile-first-responsive.md`: Escala fluida `clamp()`, áreas táctiles mínimas `44x44 px` y
  componentes responsivos desacoplados (depurando metáforas heredadas).
- `frontend-portal-strategy.md`: Arquitectura de navegación ciudadana e integración de búsqueda
  (actualizando las rutas propuestas en el documento legado a las rutas reales `/identidad`,
  `/transparencia`, `/prensa`, `/denuncia` y `/observatorio/gastos-publicos`).
- `seo-performance.md`: Presupuestos de Core Web Vitals (`LCP < 1.2 s`, `INP < 200 ms`, `CLS = 0`),
  optimización `next/image`, metadatos dinámicos `hreflang` y hoja de ruta de datos estructurados
  JSON-LD / `sitemap.xml`.

---

## 2. Mapa Real de Implementación (Estado Verificado)

### 2.1. Tokens Visuales, Contratos UI y Fundición de Componentes (`libs/shared/*`)

- `[IMPLEMENTADO]` **`@floripa-dignidade/shared-design-system` (`libs/shared/design-system`,
  `scope:shared`, `type:logic`, `platform:isomorphic`):**
  - `DesignSystem.schema.ts`: `ColorHexSchema` (Branded `'ColorHex'`, normalizado a mayúsculas
    `#RGB`/`#RRGGBB`), `TypographyScaleSchema` (`8` niveles) y `DesignSystemSchema` (`.readonly()`,
    `13` slots de paleta, `baseUnitQuantity: 4`, `containerMaxWidthQuantity: 1280`,
    `minimumTouchAreaSizeQuantity: 44`).
  - `ColorPalette.tokens.ts` + `index.ts` (`'1.3.1'`): Exportan `GLOBAL_COLOR_DEFINITION` (`9`
    colores base) y `GlobalThemeConfiguration` congelado (`Inter`, `Lexend`,
    `baseLineHeightNumeric: 1.6`, añadiendo `#D48806` y `#F8FAFC`).
- `[IMPLEMENTADO]` **`@floripa-dignidade/shared-ui-contracts` (`libs/shared/ui-contracts`,
  `scope:shared`, `type:schema`, `platform:isomorphic`):**
  - Contratos `.readonly()` para accesibilidad (`AriaAttributesSchema`), base atómica
    (`UiPrimitivesBaseSchema` / `UiPrimitivesSchema`), `GlobalBrandLogoPropertiesSchema`,
    `GlobalSearchWidgetPropertiesSchema`, `NewsletterSubscriptionFormSchema` (email normalizado +
    consentimiento LGPD `=== true`), `CompositeUiSchema` y diccionarios trilingües
    `i18n/{pt-BR,es-ES,en-US}/{header,newsletterForm}.json`.
- `[IMPLEMENTADO]` **`@floripa-dignidade/shared-ui-foundry` (`libs/shared/ui-foundry`,
  `scope:shared`, `type:ui`, `platform:web`, `37` archivos):**
  - Exporta `5` componentes públicos (`SHARED_UI_FOUNDRY_VERSION = '1.2.0'`):
    - `GlobalActionButton`: Radix `Slot` polimórfico, `ResolveActionButtonPresentation` (fusión
      `externalClassName` + `className`, mapeo `IAriaAttributes`), `ButtonLoadingOverlay` y
      `EmitActionButtonTelemetry`.
    - `GlobalBrandLogo`: `next/image` (`fill`, `priority`, `sizes`), variantes `STANDARD`
      (`/brand/floripa-dignidade-logo-color.png`) y `MONOCHROME_WHITE`
      (`/brand/floripa-dignidade-logo-white.png`).
    - `GlobalSearchWidget`: Atajo `Ctrl/Cmd + K` (`useSearchHardwareSentry`), iconos memoizados y
      `SearchFeedbackPanel`.
    - `GlobalMainNavigationHeader`: `ResolveHeaderPresentationState` (contraste AAA desde
      `scroll = 0`), `useHeaderSentry` (`scrollY > 40 px`), `useHeaderMountTelemetry`,
      `ResolveLocalizedNavigationPath`, `DesktopNavigationMenu`, `NavigationActionsSwarm`,
      `NavigationMobileTrigger`, `MobileNavigationDrawer`, `MobileNavigationLinkList` y
      `MobileEmergencyAction`.
    - `NewsletterSubscriptionForm`: `useNewsletterSubscription` (`react-hook-form` + `zodResolver` +
      `MaskCitizenIdentity` LGPD + `ResolveActiveSubscriptionLocale` + `AbortController`) con `4`
      subcomponentes y silo `i18n/<locale>/newsletterTelemetry.json`.
- `[IMPLEMENTADO]` **`@floripa-dignidade/shared-utility` (`libs/shared/utility`, `scope:shared`,
  `type:logic`, `platform:isomorphic`, `25` archivos):**
  - `GlobalStyleClassMerger` (`clsx` + `tailwind-merge`), `GLOBAL_SECURITY_HEADERS_COLLECTION`
    (`GlobalSecurityHeaders.json` + `.ts`), `MaskCitizenIdentity`, `DetermineTargetPresenceStatus` y
    `PersistMultimediaEvidence` (límite `15 MiB`, MIME allowlist, HTTPS obligatorio, carga S3 +
    `BuildStorageAccessUrl`).

### 2.2. Capas Visuales, Rutas, Configuración Next.js y Activos `public/` (`apps/*`)

- `[IMPLEMENTADO]` **Configuración de Diseño, Tipografía y Hardening en el Portal
  (`apps/floripa-dignidade`):**
  - `tailwind.config.js`: Escanea `src/` y `../../libs/{shared/*,modules/**,engines/**}/src/**` con
    rutas POSIX; extiende escalas `navy` (`50..950`), `ocean.600` (`#005C99`), `bridge` (`#4A90E2`),
    `amber` (conservando escala completa + `400/500/600`), `slate` (`50/600/900/950`) y `status`;
    configura `--font-inter` y `--font-lexend`.
  - `postcss.config.js`: `tailwindcss` + `autoprefixer` (`flexbox: 'no-2009'`).
  - `src/app/fonts.ts` y `src/app/global.css`: Fuentes Google `Inter` + `Lexend`
    (`display: 'swap'`), variables RGB, `font-size: clamp(1rem, 0.95rem + 0.25vw, 1.125rem)`,
    `:focus-visible` ámbar `3 px`, `.container-standard` (`1280 px`), `.touch-target-min`
    (`44x44 px`) y `.text-balance`.
  - `next.config.js`: `typedRoutes: true`, `poweredByHeader: false`,
    `images.formats: ['image/avif', 'image/webp']`, lista blanca HTTPS en `remotePatterns` e
    inyección de `GlobalSecurityHeaders.json` en `/(.*)`.
  - Secciones de portada (`[locale]/sections/`): `FrontpageHero.tsx`, `ValuePropositionGrid.tsx` y
    `NewsletterConversionZone.tsx`, más metadatos localizados (`BuildFrontpageMetadata.ts` y
    equivalentes en rutas con `hreflang` / `alternates` y `robots: noindex` en vistas operativas).
- `[PARCIAL]` **Directorios `public/` y Buscador (`apps/floripa-dignidade/public/` y
  `apps/content-manager-system/public/`):**
  - En `apps/floripa-dignidade/public/` existen únicamente `.gitkeep`, `favicon.ico` (`14.7 KB` en
    raíz) y `robots.txt` (`37` líneas).
  - En `apps/content-manager-system/public/` existen únicamente `.gitkeep` y `favicon.ico`
    (`14.7 KB` en raíz).
  - `GlobalSearchWidget` presenta interfaz visual de exploración, pero aún no ejecuta consultas
    contra `/api/search` ni `@floripa-dignidade/search-engine`.
- `[PROYECTADO]` **Pie de Página Global (`<Footer>`), `sitemap.ts` Dinámico, `manifest.webmanifest`
  Físico, Datos Estructurados JSON-LD (`NewsArticle` / `Organization`) y Paleta `DARK`:** Aún no
  implementados en el repositorio.

---

## 3. Reglas de Inviolabilidad, Contratos y Límites Modulares

### 3.1. Identidad Visual, Paleta Oficial y Accesibilidad WCAG 2.2 AAA (ADR 0029)

1. **Paleta Cromática Institucional:**

| Rol Semántico         | Token / Escala Tailwind                | Código Hexadecimal                | Uso Autorizado y Restricción WCAG                                                                                  |
| :-------------------- | :------------------------------------- | :-------------------------------- | :----------------------------------------------------------------------------------------------------------------- |
| Primario de Autoridad | `navy-900` / `navy-950`                | `#003366` / `#002244`             | Cabeceras, textos clave y velos oscuros (contraste `>= 12.1:1` con blanco/lienzo).                                 |
| Interacción Primaria  | `ocean-600` / `bridge-500`             | `#005C99` / `#4A90E2`             | Enlaces activos, acentos secundarios y conectividad.                                                               |
| Acento de Conversión  | `amber-500` / `amber-600`              | `#F5A623` / `#D48806`             | Botones CTA y anillos `:focus-visible`. **Prohibido** usar `#F5A623` como texto fino `< 18 px` sobre fondo blanco. |
| Lienzo y Texto Base   | `slate-50` / `pureWhite` / `slate-900` | `#F8FAFC` / `#FFFFFF` / `#1E293B` | Fondo base y lectura editorial sin negro puro `#000000` (contraste `12.64:1`).                                     |
| Señales de Estado SRE | `status.error` / `success` / `warning` | `#E11D48` / `#10B981` / `#FBBF24` | Alertas de denuncia, conformidad y advertencias.                                                                   |

2. **Tipografía Dual y Escala Fluida:**
   - Titulares (`h1`–`h6`) e indicadores: `Lexend` (`--font-lexend`, `font-display`).
   - Cuerpo, formularios y navegación: `Inter` (`--font-inter`, `font-sans`, tamaño base fluido
     `clamp(1rem, 0.95rem + 0.25vw, 1.125rem)`).
   - Evidencia forense (hashes SHA-256, documentos enmascarados, UUIDs): familia `monospace`.
3. **Ergonomía Táctil y Navegación Asistida (WCAG 2.2):**
   - Todo control interactivo debe cumplir área táctil mínima de `44x44 px` (`.touch-target-min`;
     `48x48 px` en flechas del carrusel Hero) y preservar `:focus-visible` visible (`3 px` ámbar).
   - Iconografía estandarizada en `lucide-react` sobre grilla de `24x24 px`.

### 3.2. Desacoplamiento de Activos Estáticos (`public/`) vs Bóveda Cloud (`media-vault`) (ADR 0028)

1. **Activos Estáticos (`public/`):** Reservados exclusivamente a identidad de marca, favicons,
   iconos PWA, sellos vectoriales y metadatos OpenGraph/Twitter fijos (`/brand/*`, `/meta/*`,
   `manifest.webmanifest`, `robots.txt`). Prioridad vectorial `.svg` (`<= 4 KB`) y mapas de bits en
   AVIF/WebP (con fallback PNG). Prohibido alojar archivos `> 1 MB` en `public/`.
2. **Activos Dinámicos (`media-vault` en Supabase S3):** Fotografías editoriales, evidencias de
   denuncias y comprobantes financieros se procesan vía `@floripa-dignidade/shared-utility`
   (`PersistMultimediaEvidence`, tope `15 MiB`, HTTPS obligatorio, anti-Path Traversal) o Payload
   CMS (`sharp` WebP/AVIF) y se consumen mediante `next/image` con `images.remotePatterns`
   explícitos.

### 3.3. Límites Modulares (`eslint.config.mjs`)

- `@floripa-dignidade/shared-ui-contracts` (`scope:shared`, `type:schema`) es nodo hoja puro (cero
  React, cero dependencias internas).
- `@floripa-dignidade/shared-ui-foundry` (`scope:shared`, `type:ui`) no exporta esquemas Zod ni
  tipos de contrato desde su barril `src/index.ts`, y tiene prohibido importar módulos `type:data`.

---

## 4. Brechas Detectadas entre Código y Estándar (Deuda Activa)

1. **`[BRECHA_DETECTADA]` Ausencia Física de Activos en `public/` (`apps/floripa-dignidade` y
   `apps/content-manager-system`):**
   - `apps/floripa-dignidade/public/` contiene únicamente `.gitkeep`, `/favicon.ico` y `robots.txt`.
     **Faltan físicamente** `/brand/floripa-dignidade-logo-color.png`,
     `/brand/floripa-dignidade-logo-white.png` (solicitados en cada render por
     `GlobalBrandLogo.tsx`), `/brand/favicon.ico` (solicitado por `src/app/layout.tsx`),
     `/brand/favicon/*`, `/brand/logos/*`, `/brand/pwa/*`, `/meta/opengraph-image.*`,
     `/meta/twitter-image.png` y `/manifest.webmanifest`, generando respuestas `404` en el
     navegador.
   - `apps/content-manager-system/public/` contiene únicamente `.gitkeep` y `/favicon.ico` (faltan
     `/brand/favicon.ico`, `/brand/favicon/favicon.svg` y `/meta/opengraph-image.png`).
2. **`[BRECHA_DETECTADA]` Brechas de SEO Técnico (`robots.txt`, `sitemap`, `<html lang>`, JSON-LD y
   `<Footer>`):**
   - `apps/floripa-dignidade/public/robots.txt` autoriza `/ecosistema-solidario` (inexistente) y
     bloquea `/denuncia-ciudadana/` mientras las rutas reales son `/identidad`, `/transparencia`,
     `/prensa`, `/denuncia` y `/observatorio/gastos-publicos`; además referencia
     `https://floripa-dignidade.org/sitemap.xml` sin que exista `sitemap.xml` ni
     `src/app/sitemap.ts`.
   - `apps/floripa-dignidade/src/app/layout.tsx` fija `lang="pt-BR"` estáticamente en `<html>`
     incluso en `/es-ES` y `/en-US`.
   - Faltan `<Footer>` global en `[locale]/layout.tsx` e inyección JSON-LD (`Organization`,
     `NewsArticle`, `Report`).
3. **`[BRECHA_DETECTADA]` Desconexión entre `shared-design-system`, `tailwind.config.js` y
   `ui-foundry`:**
   - `apps/floripa-dignidade/tailwind.config.js` define hexadecimales directamente en duro sin
     importar `GlobalThemeConfiguration` / `GLOBAL_COLOR_DEFINITION` de
     `@floripa-dignidade/shared-design-system`, y `libs/shared/ui-foundry` utiliza clases Tailwind
     fijas (`amber-500`, `navy-900`, `slate-*`, `red-*`) sin depender de `shared-design-system`.
   - En `libs/shared/design-system`: `package.json` y `DesignSystem.schema.ts` declaran `1.3.0`
     frente a `'1.3.1'` en `src/index.ts`; `project.json` omite el target `lint` y `"cache": true`;
     los colores están divididos entre `ColorPalette.tokens.ts` y `src/index.ts`; y no hay instancia
     de paleta `DARK` ni mapa de escalas físicas tipográficas.
4. **`[BRECHA_DETECTADA]` Defectos de Accesibilidad, Controles Desconectados e i18n en `ui-foundry`
   y Frontpage:**
   - **`MobileNavigationDrawer.tsx`:** No recibe `closeMobileMenuAction` de
     `GlobalMainNavigationHeader` (no se cierra al pulsar enlaces, backdrop ni tecla `Escape`),
     anida un landmark `<main>` dentro de `<motion.nav>` (violación semántica HTML5/WAI-ARIA),
     bloquea telemetría de visibilidad tras la primera apertura (`hasMountedBooleanReference`), y
     fija `aria-label="Menu Lateral Móvel"`, `aria-label="Links Institucionais"` y `'EXPLORANDO...'`
     fuera de diccionarios i18n.
   - **`DesktopNavigationMenu.tsx` y `GlobalSearchWidget.schema.ts`:** Fijan en español
     `aria-label="Navegación Primaria"`, `'¿Qué estás buscando?'` y `'Explorando...'`.
   - **CTAs y buscador sin acción conectada:** `GlobalSearchWidget` (`SearchFeedbackPanel.tsx` sin
     `'use client'`) no consulta `/api/search` ni `@floripa-dignidade/search-engine`; los botones
     `HEADER_DONATE_CTA`, `MOBILE_DRAWER_DONATE_CTA` y ambos botones de `FrontpageHero.tsx`
     (`isPolymorphicBoolean={false}`) solo emiten telemetría sin enlace `<Link>` ni flujo de acción.
   - **Navegación y literales en Frontpage:** `GlobalBrandLogo.tsx` enlaza a `href="/"` sin
     `ResolveLocalizedNavigationPath`; `NewsletterConversionZone.tsx`
     (`"Transparência em tempo real"`) y `ValuePropositionGrid.tsx`
     (`aria-label="Pilares estratégicos e impacto social"`) contienen literales fijos fuera de
     `FrontpageI18n.schema.ts`.
   - **Rendimiento y manifiestos UI:** `GlobalBrandLogo`, `GlobalSearchWidget`,
     `MobileNavigationDrawer`, `MobileNavigationLinkList` y `NewsletterSubscriptionForm` ejecutan
     `.parse()` dentro del render; `ui-foundry/package.json` (`1.1.2` vs `'1.2.0'`) declara
     `@floripa-dignidade/shared-state-store` sin consumo; `ui-contracts/package.json` (`1.2.0` vs
     `'1.3.1'`) omite `"src/**/*.json"` en `tsconfig.lib.json` e incluye `react`/`react-dom`.
5. **`[BRECHA_DETECTADA]` Brechas de Seguridad, Frontera y Higiene en `libs/shared/utility`:**
   - `libs/shared/utility/README.md` tiene `0 bytes`; desfase de versión (`1.1.0` en `package.json`
     vs `'1.3.0'` en `src/index.ts`).
   - `GlobalSecurityHeaders.json` expone `X-Powered-By: Floripa-Dignidade-Zenith-Engine`
     (fingerprinting innecesario en conflicto con `poweredByHeader: false` de `next.config.js`
     `[DEUDA_NOMENCLATURA_PARA_PURGA]`) y `X-XSS-Protection: 1; mode=block` (cabecera obsoleta).
   - `PersistMultimediaEvidence.ts` (`212` líneas) acopla `ValidateEnvironmentContract`
     (`SUPABASE_SERVICE_ROLE_KEY`) en un barril `platform:isomorphic`, duplica reporte `CRITICAL` +
     `ReportForensicException` junto a `ExecuteCloudStorageUpload.ts` (`213` líneas), y genera URLs
     `/object/public/` (`BuildStorageAccessUrl.ts`) sin distinguir evidencias privadas
     (`HUMAN_RIGHTS_PROOF`, `CITIZEN_REPORT`) que exigen URLs firmadas.
   - `ApplyCitizenNameMask.ts` carece de `.trim()` antes de `split(/\s+/)`; y persisten
     nombres/comentarios heredados (`*Sovereign*`, `Zenith`, `Búnker`, `Aduana`, `Swarm`,
     `Neural Sentinel` `[DEUDA_NOMENCLATURA_PARA_PURGA]`) en `shared/design-system`,
     `shared/ui-contracts`, `shared/ui-foundry`, `shared/utility` y
     `apps/floripa-dignidade/postcss.config.js`.

---

## 5. Protocolo de Verificación Terminal (`pnpm`)

```bash
pnpm weaver:build
pnpm exec nx run-many -t lint typecheck --projects=@floripa-dignidade/shared-ui-contracts,@floripa-dignidade/shared-ui-foundry,@floripa-dignidade/shared-utility,@floripa-dignidade/floripa-dignidade --parallel=1
pnpm exec nx typecheck @floripa-dignidade/shared-design-system
pnpm format:check
pnpm build:portal
```

---

## 6. Mejoras Futuras e Implementación Gradual

1. **Provisión Física de Activos `public/` y Alineación SEO Base (Corto Plazo):**
   - Materializar `/brand/` (`floripa-dignidade-logo-color.png`, `floripa-dignidade-logo-white.png`,
     favicons SVG/PNG/ICO, logos vectoriales, iconos PWA maskable), `/meta/` (`opengraph-image.*`,
     `twitter-image.png`) y `manifest.webmanifest` en `apps/floripa-dignidade/public/` y
     `apps/content-manager-system/public/`.
   - Actualizar `apps/floripa-dignidade/public/robots.txt` a las rutas reales, implementar
     `src/app/sitemap.ts` dinámico por idioma BCP 47, sincronizar `<html lang>` dinámico por
     `[locale]` e incorporar `<Footer>` y JSON-LD (`Organization` / `NewsArticle`).
2. **Corrección de Accesibilidad, Navegación y Controles en `ui-foundry` y Frontpage (Corto
   Plazo):**
   - Propagar `closeMobileMenuAction` hacia `MobileNavigationDrawer` y `MobileNavigationLinkList`
     (cierre en enlaces, backdrop y `Escape`), sustituir `<main>` interno del drawer por `<div>`,
     corregir la re-emisión de visibilidad por transición `false` $\rightarrow$ `true` y añadir
     `LanguageSwitcher`.
   - Usar `ResolveLocalizedNavigationPath('/', pathname)` en `GlobalBrandLogo`, añadir
     `'use client'` en `SearchFeedbackPanel.tsx`, mover los textos fijos ARIA/placeholders y de
     `Frontpage` a sus diccionarios Zod, enlazar los CTAs de `FrontpageHero` / donación y conectar
     `GlobalSearchWidget` a `/api/search` (`@floripa-dignidade/search-engine`).
3. **Unificación Visual `design-system` $\leftrightarrow$ Tailwind y Saneamiento `shared-utility`
   (Mediano Plazo):**
   - Importar los tokens base desde `@floripa-dignidade/shared-design-system` en
     `apps/floripa-dignidade/tailwind.config.js`, añadir target `lint` + `"cache": true` en
     `libs/shared/design-system/project.json` y definir la paleta `DARK`.
   - Retirar `X-Powered-By` y `X-XSS-Protection` de `GlobalSecurityHeaders.json`, separar entrypoint
     `./server` para `PersistMultimediaEvidence` (diferenciando URLs firmadas para evidencias
     privadas), añadir `.trim()` en `ApplyCitizenNameMask.ts`, poblar
     `libs/shared/utility/README.md` y purgar símbolos `*Sovereign*` / `*Zenith*` con validación de
     consumidores.

   ***
