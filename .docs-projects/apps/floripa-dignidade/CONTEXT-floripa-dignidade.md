# CONTEXTO CONCEPTUAL DEL PORTAL CIUDADANO (`apps/floripa-dignidade`)

**Identificador del Bloque:** `apps/floripa-dignidade` (`@floripa-dignidade/floripa-dignidade`)  
**Rol en el Ecosistema:** Aplicación Web Ciudadana, SEO Público y Gateways Edge/Node.js  
**Estándar:** OEDP-V18.1 / ADR 0028 / ADR 0029 / ADR 0030 / ADR 0031 / ADR 0032 / ADR 0034 / ADR
0035  
**Última Reconciliación:** `2026-12-03` (Cierre OLA B — Nivelación de Complejidad y Tipado BCP 47 en
Gateways OAuth y Hero GPU)

---

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `apps/floripa-dignidade`
- **Etiquetas Nx:** `scope:app`, `type:app`, `platform:web`
- **Tecnologías núcleo:** Next.js `~16.1.7` (App Router + `proxy.ts`), React `^19.0.0`, Tailwind CSS
  `^3.4.3`, Zod `^3.25.76`
- **Proyecto de despliegue:** Vercel Standalone (`regions: ["gru1"]`,
  `dist/apps/floripa-dignidade/.next`)

---

## 2. Objetivo Ontológico y Fronteras

### Qué SÍ hace

- Orquesta la experiencia ciudadana multi-idioma (`pt-BR`, `es-ES`, `en-US`) en rutas públicas y
  cuatro paneles protegidos por rol (`/perfil`, `/gestion`, `/administracion`, `/auditoria`).
- Aplica matriz diferenciada en `/observatorio/gastos-publicos`: indicadores agregados abiertos al
  público general y desglose nominal + exportación CSV restringidos a identidades verificadas, con
  filtros multi-criterio, gráficos SVG accesibles e insignia cognitiva IA (`BrainOrchestrator`).
- Renderiza el Periódico de Transparencia Activa (`/transparencia`) con carrusel Hero WCAG 2.2 AAA
  (`5000 ms`, pausa manual/hover/focus/`visibilitychange`/`prefers-reduced-motion`), transición GPU
  `translateX(±24px)` y portadas editoriales WebP.
- Sirve todos los activos de marca, favicons, manifest PWA y metadatos OpenGraph/Twitter desde
  `public/` sin respuestas `404`.
- Expone `13` Route Handlers seguros incluyendo búsqueda difusa `GET /api/search` y flujos completos
  de autenticación local (PBKDF2-SHA256, bloqueo temporal) y federada OAuth/OIDC (PKCE S256).

### Qué NO hace

- No accede a `__Host-fd_cms-token` ni comparte cookies o chunks de despliegue con
  `apps/content-manager-system` (ADR 0032).
- No permite auto-asignación de roles privilegiados ni expone secretos, hashes o PII en respuestas
  HTTP ni telemetría.

---

## 3. Convenciones e Invariantes Obligatorios

1. **Preservación de Flujos Next.js:** `notFound()`, `ValidateObservatoryAccess` y
   `ValidatePortalRoleAccess` (`redirect()`) siempre fuera de `try/catch` y `TraceExecutionTime`.
2. **Seguridad de Gateways Públicos, Credenciales y OAuth PKCE:** `ValidateEdgeIngestSecurityGuard`,
   `ReadBoundedJsonBody`, preservación de códigos HTTP reales (`401`, `409`, `429`), rotación
   deslizante, hashing PBKDF2-SHA256, cookie temporal firmada `__Host-fd_oauth_state` (`TTL 600 s`)
   y redirección segura vía `ResolveRoleDashboardRoute`.
3. **Resiliencia Lingüística DRY (`ADR 0030`)**, **Identidad Visual / SEO Técnico (`ADR 0028` /
   `ADR 0029`)** y **Animación GPU Accesible (`ADR 0035`)**.
4. **Calidad de Código ISO/IEC 25010:** Complejidad ciclomática `<= 10` (objetivo `<= 5`) y longitud
   por archivo `<= 150` líneas (máximo `<= 300` para componentes de presentación).

---

## 4. Arquitectura Interna y Mapa de Aparatos

- **Gateways OAuth (`src/app/api/auth/oauth/`):**
  - `_shared/OAuthProviderRegistry.ts` (constructores atomizados)
  - `_shared/OAuthProviderExchange.ts` (intercambio atomizado)
  - `_shared/OAuthStateCookieHelpers.ts` (resolución tipada BCP 47)
  - `_shared/ResolveOrProvisionFederatedCitizen.ts` (vinculación/aprovisionamiento)
  - `_shared/ExecuteOAuthCallback.ts` (orquestación)
  - `[provider]/start/route.ts` & `[provider]/callback/route.ts`
- **Componentes Editoriales:**
  - `TransparencyHeroCarouselSlide.tsx` (desacoplado en `HeroSlideCoverImage` y
    `HeroSlideActionLinks`)

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** Fase `8.1` a `8.4` completa + nivelación de complejidad y tipado BCP 47 en
  gateways OAuth y Hero GPU (`2026-12-03`).

---

## 6. Dependencias y Flujo de Datos

- Consume workspaces declarados en `package.json` y `next.config.js` (`transpilePackages`).

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos (`2026-12-03`)

- Resueltos el error `TS2322` en `start/route.ts` y los 4 excesos de complejidad ciclomática en
  `TransparencyHeroCarouselSlide.tsx`, `OAuthProviderRegistry.ts`, `OAuthProviderExchange.ts` y
  `ExecuteOAuthCallback.ts`.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\floripa-dignidade
```
