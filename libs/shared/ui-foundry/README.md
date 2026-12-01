# @floripa-dignidade/shared-ui-foundry

**Versión:** `1.2.0`  
**Estándar:** OEDP-V18.1 · ISO/IEC 11179 · ISO/IEC 25010 · W3C WCAG 2.2 AAA · ADR 0029 · ADR 0030  
**Etiquetas Nx:** `scope:shared` · `type:ui` · `platform:web`

## 1. Propósito Arquitectónico

Biblioteca de componentes visuales accesibles para **React 19** y **Next.js 16 App Router**
(`typedRoutes: true`). Materializa la capa de presentación consumiendo contratos estructurales e
i18n desde `@floripa-dignidade/shared-ui-contracts`, catálogo BCP 47 desde
`@floripa-dignidade/contracts`, utilidades LGPD/CSS desde `@floripa-dignidade/shared-utility` y
observabilidad SRE desde `@floripa-dignidade/telemetry`.

Los esquemas Zod de contrato público residen exclusivamente en
`@floripa-dignidade/shared-ui-contracts`; este paquete expone únicamente componentes de interfaz en
`src/index.ts`.

## 2. Arquitectura y Flujo de Dependencias

```mermaid
flowchart LR
  C["@floripa-dignidade/contracts"] --> F["@floripa-dignidade/shared-ui-foundry"]
  UIC["@floripa-dignidade/shared-ui-contracts"] --> F
  UTL["@floripa-dignidade/shared-utility"] --> F
  TEL["@floripa-dignidade/telemetry"] --> F
  F --> APP["apps/floripa-dignidade"]
```

## 3. Superficie Pública Exportada (`src/index.ts`)

- **`SHARED_UI_FOUNDRY_VERSION`** (`'1.2.0'`)
- **`GlobalActionButton`** (`src/lib/atoms/GlobalActionButton.tsx`): Botón accesible polimórfico
  (Radix `Slot`), fusión segura `externalClassName` + `className`, estado de carga (`aria-busy`) y
  telemetría SRE.
- **`GlobalBrandLogo`** (`src/lib/atoms/GlobalBrandLogo.tsx`): Logotipo institucional optimizado
  para LCP (`next/image` `priority`) con enlace localizado BCP 47.
- **`GlobalSearchWidget`** (`src/lib/molecules/GlobalSearchWidget.tsx`): Buscador ciudadano con
  atajo `Ctrl/Cmd + K`, `SearchFeedbackPanel` (`role="status"`) y telemetría sin exposición de
  consulta cruda.
- **`GlobalMainNavigationHeader`** (`src/lib/organisms/MainNavigationHeader.tsx`): Encabezado
  responsivo con contraste garantizado desde `scroll = 0`, menú de escritorio Radix y
  `MobileNavigationDrawer` con cierre por enlaces, backdrop y `Escape`.
- **`NewsletterSubscriptionForm`** (`src/lib/organisms/NewsletterSubscriptionForm.tsx`): Formulario
  de suscripción ciudadana con validación LGPD (`react-hook-form` + `zodResolver`), detección
  dinámica BCP 47, enmascaramiento de correo, transporte con timeout de `10s` (`AbortController`) y
  silo i18n trilingüe (`newsletter-form/i18n/`).

## 4. Verificación Terminal (`pnpm`)

```bash
pnpm exec nx typecheck @floripa-dignidade/shared-ui-foundry
pnpm exec nx lint @floripa-dignidade/shared-ui-foundry
pnpm exec nx build @floripa-dignidade/shared-ui-foundry
pnpm weaver:build
pnpm format:check
```
