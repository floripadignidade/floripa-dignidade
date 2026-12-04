# CONTEXT-ui-foundry — Biblioteca de Componentes UI React 19 (`libs/shared/ui-foundry`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `libs/shared/ui-foundry`
- **Archivo conceptual:** `.docs-projects/libs/shared/ui-foundry/CONTEXT-ui-foundry.md`
- **Paquete:** `@floripa-dignidade/shared-ui-foundry` (`v1.2.0` sincronizada en `package.json` y
  `SHARED_UI_FOUNDRY_VERSION`, `private: true`, `type: "module"`, `sideEffects: false`,
  `exports: { ".": { "types": "./src/index.ts", "import": "./src/index.ts", "default": "./src/index.ts" } }`)
- **Tags Nx:** `scope:shared`, `type:ui`, `platform:web`
- **Peer Dependencies:** `next` (`~16.1.7`), `react` (`^19.0.0`), `react-dom` (`^19.0.0`)
- **Verificación (`pnpm`):**
  - `pnpm exec nx run-many -t lint typecheck build --projects=@floripa-dignidade/shared-ui-foundry --parallel=1`
  - `pnpm test:unit` (suites espejo en
    `tests/src/lib/shared/ui-foundry/{AccessibleCharts,PortalAccessModal}.spec.ts`)
  - `pnpm audit:workspace` · `pnpm weaver:build`
- **Estándares aplicables:** OEDP-V18.1, React 19 + Next.js 16 (`typedRoutes: true`), W3C WCAG 2.2
  AAA, ISO/IEC 11179, ISO/IEC 25010, ADR 0029, ADR 0030, LGPD.

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Materializar los componentes visuales accesibles React 19 (`atoms`,
  `molecules`, `organisms`) consumiendo exclusivamente capas permitidas por `scope:shared`
  (`@floripa-dignidade/contracts`, `@floripa-dignidade/shared-ui-contracts`,
  `@floripa-dignidade/shared-utility`, `@floripa-dignidade/telemetry`).
- **Lo que SÍ hace:**
  - Expone los componentes públicos (`GlobalActionButton`, `GlobalBrandLogo`, `AccessibleBarChart`,
    `BudgetTrendLine`, `GlobalSearchWidget`, `PortalAccessModalDialog`,
    `GlobalMainNavigationHeader`, `NewsletterSubscriptionForm`).
  - Renderiza visualizaciones SVG puras (`AccessibleBarChart` y `BudgetTrendLine`) con contraste
    WCAG 2.2 AAA (`>= 7:1`), `role="img"`, `<title>`, `<desc>` y `<table className="sr-only">` de
    respaldo.
  - Conecta `GlobalSearchWidget` a `GET /api/search` con patrón WAI-ARIA `combobox`/`listbox`,
    navegación completa por teclado (`ArrowDown`, `ArrowUp`, `Enter`, `Escape`), agrupación por
    categoría de entidad y resaltado seguro de coincidencias (`SearchResultHighlightText`).
  - Conecta `PortalAccessModalDialog` con `/api/auth/oauth/[provider]/start`, `/api/auth/login` y
    `/api/auth/register` usando `EvaluatePasswordStrength` y `ResolveRoleDashboardRoute` desde
    `@floripa-dignidade/shared-utility`.
- **Lo que NO hace:**
  - No exporta esquemas Zod ni tipos de contrato de UI desde `src/index.ts`.
  - No importa ningún paquete de `scope:modules` o `scope:engines`.

---

## 3. Convenciones e Invariantes Obligatorios

1. **Aislamiento de contratos** (`@floripa-dignidade/shared-ui-contracts`).
2. **Respeto estricto a `@nx/enforce-module-boundaries` (`scope:shared`):** Prohibido importar
   `@floripa-dignidade/identity`.
3. **Next.js 16 `typedRoutes` & BCP 47.**
4. **Observabilidad estricta sin casteos `as` ni PII/contraseñas.**
5. **Directiva React 19 (`'use client';` en línea `1`) y Accesibilidad WCAG 2.2 AAA.**
6. **Clean Paths & Source-First.**

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico

- `atoms/`: `GlobalActionButton.tsx`, `GlobalBrandLogo.tsx`, `global-action-button/*`.
- `molecules/`: `AccessibleBarChart.tsx`, `BudgetTrendLine.tsx`, `GlobalSearchWidget.tsx`,
  `atoms/{SearchFeedbackPanel,SearchResultHighlightText}.tsx`,
  `logic/{PortalAccessModalActions,SearchWidgetPresentationHelpers}.ts`,
  `hooks/useSearchHardwareSentry.ts`, `PortalAccessModalDialog.tsx`.
- `organisms/`: `MainNavigationHeader.tsx` + `navigation-header/*`,
  `NewsletterSubscriptionForm.tsx` + `newsletter-form/*`.

### 4.2. Ficha Funcional Reciente (`2026-12-03`)

- **`PortalAccessModalActions.ts` & `PortalAccessModalDialog.tsx`:** Desacoplados de
  `@floripa-dignidade/identity` mediante `@floripa-dignidade/shared-utility`.
- **`GlobalSearchWidget.tsx` + `SearchFeedbackPanel.tsx` + `SearchResultHighlightText.tsx`:**
  Búsqueda global viva por teclado y agrupación por entidad.

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** Ola 3.3 + Fase `8.1` (`PortalAccessModalDialog`) + Fase `8.2`
  (`AccessibleBarChart.tsx` y `BudgetTrendLine.tsx`) + Fase `8.4` (`GlobalSearchWidget` vivo) +
  alineación de frontera `scope:shared` (`2026-12-03`).

---

## 6. Dependencias y Flujo de Datos

- Consume `@floripa-dignidade/contracts`, `@floripa-dignidade/shared-ui-contracts`,
  `@floripa-dignidade/shared-utility`, `@floripa-dignidade/telemetry`,
  `@radix-ui/{react-dialog,react-navigation-menu,react-slot}`, `lucide-react`, `react-hook-form`,
  `zod`.

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos (`2026-12-03`)

- Resuelta la violación de frontera `@nx/enforce-module-boundaries` (`scope:shared` $\rightarrow$
  `scope:modules`) migrando hacia `@floripa-dignidade/shared-utility`.

### Pendiente (Opcional post-Fase 8)

- Añadir pruebas espejo para `GlobalSearchWidget` en `tests/src/lib/shared/ui-foundry/`.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\shared\ui-foundry
```
