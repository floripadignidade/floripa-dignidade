# CONTEXTO CONCEPTUAL DEL PORTAL CIUDADANO (`apps/floripa-dignidade`)

**Identificador del Bloque:** `apps/floripa-dignidade` (`@floripa-dignidade/floripa-dignidade`)  
**Rol en el Ecosistema:** Aplicación Web Ciudadana, SEO Público y Gateways Edge/Node.js  
**Estándar:** OEDP-V18.1 / ADR 0028 / ADR 0029 / ADR 0030 / ADR 0031 / ADR 0032 / ADR 0034 / ADR
0035  
**Última Reconciliación:** `2026-12-01` (Cierre de Ola 6.1 — Lote A y Lote B)

---

## 1. Encabezado y Metadatos

- **Ubicación física:** `apps/floripa-dignidade/`
- **Etiquetas Nx:** `scope:app`, `type:app`, `platform:web`
- **Tecnologías núcleo:** Next.js `~16.1.7` (App Router + `proxy.ts`), React `^19.0.0`, Tailwind CSS
  `^3.4.3`, Zod `^3.25.76`
- **Proyecto de despliegue:** Vercel Standalone (`regions: ["gru1"]`,
  `dist/apps/floripa-dignidade/.next`)

---

## 2. Objetivo Ontológico y Fronteras

### Qué SÍ hace

- Orquesta la experiencia ciudadana multi-idioma (`pt-BR`, `es-ES`, `en-US`) en `/[locale]`,
  `/identidad`, `/transparencia`, `/prensa`, `/denuncia`, `/observatorio/gastos-publicos`,
  `/newsletter/{welcome,invalid-token}`, `/error` y `/unauthorized`.
- Protege el perímetro mediante `proxy.ts` (`GlobalRequestOrchestrator`) propagando
  `x-floripa-active-locale` hacia `RootLayout` (`<html lang>` y `dir` dinámicos),
  `instrumentation.ts` (_Fail-Fast_) y `GlobalSecurityHeaders.json`.
- Expone `7` Route Handlers seguros (`POST /api/analytics/events`, `POST /api/telemetry/ingest`,
  `POST /api/presence/sync`, `GET /api/search`, `POST /api/newsletter/subscribe`,
  `GET /api/newsletter/confirm`, `GET/POST /api/whatsapp/webhook`).

### Qué NO hace

- No accede a `__Host-fd_cms-token` ni comparte cookies o chunks de despliegue con
  `apps/content-manager-system` (ADR 0032).
- No expone secretos de servidor ni `SUPABASE_SERVICE_ROLE_KEY` en hooks cliente ni en respuestas
  HTTP `5xx`.

---

## 3. Convenciones e Invariantes Obligatorios

1. **Preservación de Flujos Next.js:** `ValidateObservatoryAccess` (`redirect()`) se invoca siempre
   fuera de `try/catch` y `TraceExecutionTime`.
2. **Seguridad de Gateways Públicos:** Los endpoints Edge de escritura/ingesta aplican
   `ValidateEdgeIngestSecurityGuard` (`Origin`/`Referer`/`Sec-Fetch-Site` + rate limit `60 req/min`
   por IP) y `ReadBoundedJsonBody` (cuotas UTF-8 `16 KiB` / `64 KiB`).
3. **Resiliencia Lingüística DRY (`ADR 0030`):** Todo diccionario de página y navegación se resuelve
   vía `LoadResilientNamespace` (`CreateResilientDictionaryLoader.ts`) con cascada de 5 niveles y
   `Object.freeze` sin casteos `as`.
4. **Identidad Visual y SEO Técnico (`ADR 0028` / `ADR 0029`):** `tailwind.config.js` consume
   `ColorPalette.tokens.json` de `@floripa-dignidade/shared-design-system`; `not-found.tsx` emite
   vista `404` real; `robots.txt`, `sitemap.ts` y `manifest.webmanifest` cubren rutas reales en 3
   idiomas.

---

## 4. Arquitectura Interna y Mapa de Aparatos

- **Configuración raíz:** `package.json`, `project.json`, `next.config.js`, `tailwind.config.js`,
  `tsconfig.json`, `tsconfig.app.json`, `eslint.config.mjs`, `jest.config.ts`, `vercel.json`.
- **Carcasa raíz y SEO:** `src/instrumentation.ts`, `src/proxy.ts`,
  `src/app/{layout,page,not-found,sitemap,fonts,global.css}`.
- **Activos públicos (`public/`):** `robots.txt`, `manifest.webmanifest`, `brand/favicon/*`,
  `brand/logos/*`, `brand/badges/*`, `brand/pwa/*`, `meta/*`.
- **Rutas localizadas (`src/app/[locale]/`):**
  - `layout.tsx` (ensambla `GlobalMainNavigationHeader` + `<main>` + `GlobalPortalFooter`) y
    `page.tsx`.
  - `logic/CreateResilientDictionaryLoader.ts` + `11` cargadores `Load*Dictionary.ts` +
    constructores SEO `Build*Metadata.ts`.
  - `sections/{FrontpageHero,ValuePropositionGrid,NewsletterConversionZone}.tsx`.
  - `observatorio/` (`FOLDER_PER_LOCALE` en `i18n/<locale>/observatory.json`,
    `ValidateObservatoryAccess.ts`, `ObservatoryInteractiveHeader.tsx` con exportación CSV
    anti-injection pre-enmascarada en servidor, métricas reales y tabla 100% localizada).
  - `transparencia/`, `prensa/`, `denuncia/`, `identidad/`, `newsletter/{welcome,invalid-token}/`,
    `error/`, `unauthorized/`.
- **Gateways API (`src/app/api/`):**
  - `_shared/{EdgeIngestSecurityGuard,ReadBoundedJsonBody}.ts`.
  - `analytics/events/*`, `telemetry/ingest/*`, `presence/sync/*`, `search/*`,
    `newsletter/{subscribe,confirm}/*`, `whatsapp/webhook/*`.

---

## 5. Estado de Avance Real

- `[IMPLEMENTADO]` Gateways `/api/analytics/events`, `/api/telemetry/ingest`, `/api/presence/sync`,
  `/api/search`, `/api/newsletter/{subscribe,confirm}` y `/api/whatsapp/webhook` endurecidos con
  correlación distribuida, cuotas anti-DoS, comparación en tiempo constante SHA-256 y reporte
  forense único.
- `[IMPLEMENTADO]` Verificación de sesión `__Host-fd_portal_session` en `ValidateObservatoryAccess`,
  desacoplamiento de `usePresenceTransmissionConnector` hacia `/api/presence/sync`,
  `<html lang>`/`dir` dinámico SSR, `not-found.tsx` (`404` real), `<Footer>` global,
  `<LanguageSwitcher>`, `GlobalSearchWidget` vivo, CTAs conectados, exportación CSV del
  Observatorio, `observatorio/i18n/` en `FOLDER_PER_LOCALE` y `CreateResilientDictionaryLoader` DRY.
- `[IMPLEMENTADO]` Activos SVG institucionales en `public/brand/`, `robots.txt`,
  `manifest.webmanifest`, `sitemap.ts` y alineación `tailwind.config.js` ↔ `shared-design-system`.
- `[PROYECTADO]` Integración editorial dinámica CMS $\leftrightarrow$ Portal (`ADR 0034`:
  `/prensa/[slug]`, `/api/cms/revalidate`), login ciudadano OIDC `gov.br` y TanStack Query v5
  (`ADR 0026`).

---

## 6. Dependencias y Flujo de Datos

- Consume `17` workspaces internos declarados explícitamente en `package.json` y `next.config.js`:
  `analytics`, `contracts`, `data-ingestion-engine`, `environment-validator`, `exceptions`,
  `identity`, `messaging-engine`, `newsletter`, `routing`, `search-engine`, `shared-design-system`,
  `shared-state-store`, `shared-ui-contracts`, `shared-ui-foundry`, `shared-utility`, `telemetry` y
  `whatsapp-communication-service`.

---

## 7. Desalineamientos Resueltos y Mejoras Graduales Futuras

- **Resuelto en Ola 6.1:** Cierre completo de Lote A + Lote B; activación de `@next/next`
  core-web-vitals y acotación de `process.env` en `eslint.config.mjs`; limpieza de `tsconfig.json`,
  `package.json` y `next.config.js`.
- **Pendiente para fases posteriores:** Reconciliar pruebas espejo bajo
  `tests/src/apps/floripa-dignidade/` (Ola 6.3), habilitar generación raster PNG/ICO en `public/`
  con el comando `sharp` entregado y conectar el flujo editorial dinámico CMS (ADR 0034) tras
  completar Ola 6.

---

## 8. Guía de Snapshots Granulares

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\floripa-dignidade\package.json
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\floripa-dignidade\next.config.js
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\floripa-dignidade\src\proxy.ts
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\floripa-dignidade\src\app\api
```
