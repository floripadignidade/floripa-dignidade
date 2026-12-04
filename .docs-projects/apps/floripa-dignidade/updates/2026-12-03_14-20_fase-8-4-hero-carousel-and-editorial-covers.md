# Actualización Incremental: Activos `public/`, Hero Carrusel GPU y Portadas WebP (`apps/floripa-dignidade`)

**Fecha:** `2026-12-03 14-20` (`America/Sao_Paulo`)  
**Alcance:** `apps/floripa-dignidade/{public,src/app/[locale]/transparencia/{components,i18n,logic/fallbacks}}`

---

## Resumen de Cambios Aplicados

1. **Certificación Física de `public/` (Portal y CMS):**
   - Auditados y certificados en disco los activos PNG/ICO/SVG de marca
     (`floripa-dignidade-logo-*`), favicons, iconos PWA vinculados a `manifest.webmanifest`,
     `robots.txt` y metadatos `meta/`.
2. **Transición GPU Accesible (`TransparencyHeroCarousel.tsx` +
   `TransparencyHeroCarouselSlide.tsx`):**
   - Propagados `activeSlideIndexNumeric` y `shouldAnimateSlideMotionBoolean` desde
     `useTransparencyHeroCarousel.ts`.
   - Implementado desplazamiento direccional GPU `translateX(±24px)` con curva
     `cubic-bezier(0.16, 1, 0.3, 1)` (`duration-[650ms]`), desactivado automáticamente bajo
     `prefers-reduced-motion: reduce`.
3. **Portadas WebP en `transparency.json` y Respaldos:**
   - Asignadas portadas `.webp` (`/editorial/hero-passarela-acolhimento-2026.webp`,
     `/editorial/hero-consultorio-rua-2026.webp`, `/editorial/hero-agua-saneamento-2026.webp`) con
     `coverImageAltLiteral` localizado en `pt-BR`, `es-ES`, `en-US` y `fallbacks/*`.

`````

---

### Archivo 16 (Actualizado): `.docs-projects/libs/shared/ui-foundry/CONTEXT-ui-foundry.md`

````markdown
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
  - `pnpm exec nx lint @floripa-dignidade/shared-ui-foundry`
  - `pnpm exec nx build @floripa-dignidade/shared-ui-foundry`
  - `pnpm audit:workspace` · `pnpm weaver:build`
- **Estándares aplicables:** OEDP-V18.1, React 19 + Next.js 16 (`typedRoutes: true`), W3C WCAG 2.2
  AAA, ISO/IEC 11179, ISO/IEC 25010, ADR 0029, ADR 0030, LGPD.

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Materializar los componentes visuales accesibles React 19 (`atoms`,
  `molecules`, `organisms`) consumiendo `@floripa-dignidade/shared-ui-contracts`,
  `@floripa-dignidade/shared-utility`, `@floripa-dignidade/contracts`,
  `@floripa-dignidade/identity` y `@floripa-dignidade/telemetry`.
- **Lo que SÍ hace:**
  - Expone los componentes públicos (`GlobalActionButton`, `GlobalBrandLogo`, `AccessibleBarChart`,
    `BudgetTrendLine`, `GlobalSearchWidget`, `PortalAccessModalDialog`,
    `GlobalMainNavigationHeader`, `NewsletterSubscriptionForm`).
  - Renderiza visualizaciones SVG puras (`AccessibleBarChart` y `BudgetTrendLine`) con contraste
    WCAG 2.2 AAA (`>= 7:1`), `role="img"`, `<title>`, `<desc>` y `<table className="sr-only">` de
    respaldo.
  - Conecta `GlobalSearchWidget` a `GET /api/search` con patrón WAI-ARIA `combobox`/`listbox`,
    navegación completa por teclado (`ArrowDown`, `ArrowUp`, `Enter`, `Escape`), agrupación por
    categoría de entidad y resaltado de coincidencias (`SearchResultHighlightText`).
  - Conecta `PortalAccessModalDialog` con `/api/auth/oauth/[provider]/start`, `/api/auth/login` y
    `/api/auth/register`.
- **Lo que NO hace:**
  - No exporta esquemas Zod ni tipos de contrato de UI desde `src/index.ts`.

---

## 3. Convenciones e Invariantes Obligatorios

1. **Aislamiento de contratos** (`@floripa-dignidade/shared-ui-contracts`).
2. **Next.js 16 `typedRoutes` & BCP 47.**
3. **Observabilidad estricta sin casteos `as` ni PII/contraseñas.**
4. **Directiva React 19 (`'use client';` en línea `1`) y Accesibilidad WCAG 2.2 AAA.**
5. **Clean Paths & Source-First.**

---

## 4. Arquitectura Interna y Mapa de Aparatos

- `atoms/`: `GlobalActionButton.tsx`, `GlobalBrandLogo.tsx`, `global-action-button/*`.
- `molecules/`: `AccessibleBarChart.tsx`, `BudgetTrendLine.tsx`, `GlobalSearchWidget.tsx`,
  `atoms/{SearchFeedbackPanel,SearchResultHighlightText}.tsx`,
  `logic/{PortalAccessModalActions,SearchWidgetPresentationHelpers}.ts`,
  `hooks/useSearchHardwareSentry.ts`, `PortalAccessModalDialog.tsx`.
- `organisms/`: `MainNavigationHeader.tsx` + `navigation-header/*`,
  `NewsletterSubscriptionForm.tsx` + `newsletter-form/*`.

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** Ola 3.3 + Fase `8.1` (`PortalAccessModalDialog`) + Fase `8.2`
  (`AccessibleBarChart.tsx` y `BudgetTrendLine.tsx`) + Fase `8.4` (`GlobalSearchWidget` vivo con
  agrupación por entidad, resaltado y navegación por teclado).
- **`[PROYECTADO]`** Pruebas espejo en **Fase `8.5`**.

---

## 6. Dependencias y Flujo de Datos

- Consume `@floripa-dignidade/contracts`, `@floripa-dignidade/identity`,
  `@floripa-dignidade/shared-ui-contracts`, `@floripa-dignidade/shared-utility`,
  `@floripa-dignidade/telemetry`, `@radix-ui/{react-dialog,react-navigation-menu,react-slot}`,
  `lucide-react`, `react-hook-form`, `zod`.

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

- Añadir pruebas espejo para `PortalAccessModalDialog`, `AccessibleBarChart`, `BudgetTrendLine` y
  `GlobalSearchWidget` en **Fase `8.5`**.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\shared\ui-foundry
```
`````
