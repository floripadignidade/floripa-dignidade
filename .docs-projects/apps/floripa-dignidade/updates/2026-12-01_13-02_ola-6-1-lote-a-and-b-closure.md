# Actualización Incremental: Cierre Integral de Ola 6.1 — Lote A y Lote B (`apps/floripa-dignidade`)

**Fecha:** `2026-12-01 13:02` (`America/Sao_Paulo`)  
**Alcance:** `apps/floripa-dignidade`, `libs/shared/design-system`, `libs/shared/ui-contracts`,
`libs/shared/ui-foundry`, `libs/modules/identity`, `libs/modules/messaging-engine`

---

## Resumen de Cambios Aplicados

1. **Seguridad Perimetral y Gateways (`Lote A` + `presence/sync` + `search`):**
   - Creados `_shared/EdgeIngestSecurityGuard.ts` (`Origin`/`Referer`/`Sec-Fetch-Site` + rate limit
     `60 req/min` por IP) y `_shared/ReadBoundedJsonBody.ts` (anti-DoS UTF-8).
   - Propagación de `correlationIdentifier` y reporte forense único en `/api/analytics/events`,
     `/api/telemetry/ingest`, `/api/newsletter/{subscribe,confirm}` y `/api/whatsapp/webhook`
     (`timingSafeEqual` sobre SHA-256 en handshake Meta).
   - Desacoplado `usePresenceTransmissionConnector.ts` hacia `POST /api/presence/sync` (validación
     Zod + verificación opcional de sesión `__Host-fd_portal_session`), corrigiendo `TS2305` y
     retirando `5` archivos puente muertos en `identity` y `messaging-engine`.
   - Creado `GET /api/search` conectado a `ExecuteFuzzySearch` (`@floripa-dignidade/search-engine`)
     y cableado en `GlobalSearchWidget.tsx` + `SearchFeedbackPanel.tsx`.
2. **Sesión Observatorio, SEO Técnico y Activos `public/`:**
   - Conectado `ValidateObservatoryAccess.ts` a `VerifyPortalSessionToken`
     (`__Host-fd_portal_session`), eliminado bypass de rol fijo.
   - `proxy.ts` + `layout.tsx` con `<html lang>` y `dir` dinámicos en SSR; `not-found.tsx` con vista
     `404` real localizada; `robots.txt` alineado a rutas reales; `sitemap.ts` dinámico por BCP 47;
     `manifest.webmanifest` y `10` SVG vectoriales en `public/brand/`.
   - Conectados `<LanguageSwitcher>`, `<GlobalPortalFooter>`, CTAs de `FrontpageHero`, tarjetas
     navegables y `externalClassName` en `newsletter/welcome`, y `hreflang` en
     `BuildIdentityPageMetadata.ts`.
3. **Observatorio, Factoría i18n DRY y Manifiestos:**
   - Migrado `observatorio/i18n/` a `FOLDER_PER_LOCALE` (`observatory.json`), implementada
     exportación CSV segura anti-injection con PII pre-enmascarada en servidor
     (`ObservatoryInteractiveHeader.tsx`), métricas reales y cero textos fijos.
   - Creado `CreateResilientDictionaryLoader.ts` (`LoadResilientNamespace`) unificando los `11`
     cargadores de diccionarios compatibles con Turbopack y límites Nx.
   - Alineados `tailwind.config.js` ↔ `ColorPalette.tokens.json`, `eslint.config.mjs`
     (`@next/next` + acotación `process.env`), `tsconfig.json`, `tsconfig.app.json`, `package.json`
     y `next.config.js`.
