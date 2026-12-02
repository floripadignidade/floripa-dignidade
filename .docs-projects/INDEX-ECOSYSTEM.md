# INDEX-ECOSYSTEM — Capa de Memoria Conceptual (`floripa-dignidade`)

> **Fecha de certificación:** 2026-12-02 (Cierre de Olas 1–6, Capas 1–3 y Certificación Cloud)  
> **Cobertura:** 34/34 Bloques (`33` workspaces Nx + `1` capa SQL `database/`) — `100%` auditados y
> certificados contra código fuente real ejecutable  
> **Doctrina:** OEDP-V18.1 (`Source-First` / `Clean Paths`) · `FD-GRANULAR-SNAPSHOT-PROTOCOL-02`  
> **Estado de Compilación:** `33/33` workspaces verdes en `lint` y `typecheck` · `test:unit` verde ·
> `audit:infrastructure` 100% operativo

---

## 1. Inventario Maestro de Workspaces y Capas (`34/34`)

| #   | Bloque / Workspace                            | Paquete / Rol                                                                                              | Tags Nx                                                   | Ficha Conceptual                                                                      |
| :-- | :-------------------------------------------- | :--------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------- | :------------------------------------------------------------------------------------ |
| 1   | `database`                                    | PostgreSQL 17 (`00_`, `02_`, `03_`), RLS Fail-Closed & `media-vault` (`21` tablas)                         | —                                                         | `database/CONTEXT-database.md`                                                        |
| 2   | `libs/contracts`                              | SSOT Roles RBAC (`6`), CPF/CNPJ Mod11, BCP 47 (`27`/`3`), Sesiones, DTOs (`v1.0.0`)                        | `scope:contracts` · `type:schema` · `platform:isomorphic` | `libs/contracts/CONTEXT-contracts.md`                                                 |
| 3   | `libs/core/exceptions`                        | `GlobalBaseException`, `ValidationException`, `InternalSystemException`, `MapHttpErrorToException`         | `scope:core` · `type:logic` · `platform:isomorphic`       | `libs/core/exceptions/CONTEXT-exceptions.md`                                          |
| 4   | `libs/core/environment-validator`             | Validación Fail-Fast de variables (`16` Branded Tokens, Groq/OpenRouter/Gemini/HF)                         | `scope:core` · `type:logic` · `platform:isomorphic`       | `libs/core/environment-validator/CONTEXT-environment-validator.md`                    |
| 5   | `libs/core/telemetry`                         | `TelemetrySignalSchema` (`13` campos), Cadena Merkle Worker, `5 MiB` vault, PostgREST                      | `scope:core` · `type:core` · `platform:isomorphic`        | `libs/core/telemetry/CONTEXT-telemetry.md`                                            |
| 6   | `libs/core/analytics`                         | `CaptureAnalyticsEvent`, `requestIdleCallback`, Web Vitals, `sendBeacon` / `fetch` keepalive               | `scope:core` · `type:logic` · `platform:web`              | `libs/core/analytics/CONTEXT-analytics.md`                                            |
| 7   | `libs/core/routing`                           | `GlobalRequestOrchestrator` (`proxy.ts`), RFC 9110 BCP 47, bloqueo bots `403`, RBAC rutas                  | `scope:core` · `type:logic` · `platform:isomorphic`       | `libs/core/routing/CONTEXT-routing.md`                                                |
| 8   | `libs/core/communication-providers`           | `@floripa-dignidade/resend-provider` (Resend SDK + PII mask + `restricted_api_key`)                        | `scope:core` · `type:data` · `platform:node`              | `libs/core/communication-providers/CONTEXT-communication-providers.md`                |
| 9   | `libs/shared/utility`                         | Masking LGPD, cabeceras HTTP, `twMerge`, presencia, upload S3 `media-vault` (`./server`)                   | `scope:shared` · `type:logic` · `platform:isomorphic`     | `libs/shared/utility/CONTEXT-utility.md`                                              |
| 10  | `libs/shared/design-system`                   | SSOT visual puro (`ColorHexSchema`, `GLOBAL_COLOR_DEFINITION`, `GlobalThemeConfiguration`)                 | `scope:shared` · `type:logic` · `platform:isomorphic`     | `libs/shared/design-system/CONTEXT-design-system.md`                                  |
| 11  | `libs/shared/ui-contracts`                    | WAI-ARIA, `UiPrimitives`, Logo, Search, Newsletter LGPD + `i18n/`                                          | `scope:shared` · `type:schema` · `platform:isomorphic`    | `libs/shared/ui-contracts/CONTEXT-ui-contracts.md`                                    |
| 12  | `libs/shared/state-store`                     | Zustand `5` `persist` v3, `ResolveSafeClientStorage` SSR-safe, `5` slices, sensores React                  | `scope:shared` · `type:logic` · `platform:web`            | `libs/shared/state-store/CONTEXT-state-store.md`                                      |
| 13  | `libs/shared/ui-foundry`                      | Componentes React `19` (`ActionButton`, `BrandLogo`, `Search`, `Header`, `NewsletterForm`)                 | `scope:shared` · `type:ui` · `platform:web`               | `libs/shared/ui-foundry/CONTEXT-ui-foundry.md`                                        |
| 14  | `libs/engines/health-monitor`                 | Sondas SRE bajo `Promise.race` (`UP` / `DEGRADED` `> 500 ms` / `DOWN`)                                     | `scope:engines` · `type:logic` · `platform:isomorphic`    | `libs/engines/health-monitor/CONTEXT-health-monitor.md`                               |
| 15  | `libs/engines/health-analysis`                | Inferencia Multi-Proveedor DRY (`GROQ`, `OPENROUTER`, `GOOGLE_GEMINI`, `HUGGING_FACE`) + Failover elástico | `scope:engines` · `type:logic` · `platform:isomorphic`    | `libs/engines/health-analysis/CONTEXT-health-analysis.md`                             |
| 16  | `libs/engines/data-ingestion-engine`          | `SyncMunicipalityExpenditure` sobre API PMF Florianópolis (`8s`) + baseline `3` partidas                   | `scope:engines` · `type:data` · `platform:isomorphic`     | `libs/engines/data-ingestion-engine/CONTEXT-data-ingestion-engine.md`                 |
| 17  | `libs/engines/financial-ingestion-engine`     | Extracción XLSX (`exceljs`) + parser BRL $\rightarrow$ `public.project_financial_ledger`                   | `scope:engines` · `type:logic` · `platform:node`          | `libs/engines/financial-ingestion-engine/CONTEXT-financial-ingestion-engine.md`       |
| 18  | `libs/engines/impact-analytics-engine`        | Motor bayesiano (`C=10, m=0.5`), clústeres territoriales, eficiencia y anomalías                           | `scope:engines` · `type:logic` · `platform:isomorphic`    | `libs/engines/impact-analytics-engine/CONTEXT-impact-analytics-engine.md`             |
| 19  | `libs/engines/search-engine`                  | Búsqueda difusa `Fuse.js` con pre-filtrado RBAC Fail-Closed (`<= 160` chars)                               | `scope:engines` · `type:logic` · `platform:isomorphic`    | `libs/engines/search-engine/CONTEXT-search-engine.md`                                 |
| 20  | `libs/engines/adversarial-simulation-engine`  | Red Team offline (`8` vectores SQLi/XSS), fuzzer Zod y exportador Shannon JSON                             | `scope:engines` · `type:tool` · `platform:node`           | `libs/engines/adversarial-simulation-engine/CONTEXT-adversarial-simulation-engine.md` |
| 21  | `libs/engines/context-snapshot-engine`        | Contexto hexagonal `4` capas (AST TS, grafo Nx, `11` regex secretos, Bitácora)                             | `scope:engines` · `type:tool` · `platform:node`           | `libs/engines/context-snapshot-engine/CONTEXT-context-snapshot-engine.md`             |
| 22  | `libs/modules/identity`                       | Sesiones Web Crypto `fd1.*` (`__Host-fd_portal_session`), RBAC, autoridad `[0.1..1.0]`                     | `scope:modules` · `type:logic` · `platform:isomorphic`    | `libs/modules/identity/CONTEXT-identity.md`                                           |
| 23  | `libs/modules/newsletter`                     | Double Opt-In Supabase (`newsletter_subscribers`) + Resend + fallback i18n                                 | `scope:modules` · `type:logic` · `platform:node`          | `libs/modules/newsletter/CONTEXT-newsletter.md`                                       |
| 24  | `libs/modules/messaging-engine`               | Alertas, Web Push PWA, DM P2P, Buzón, Presencia, Grupos, Membresías y Voto                                 | `scope:modules` · `type:logic` · `platform:isomorphic`    | `libs/modules/messaging-engine/CONTEXT-messaging-engine.md`                           |
| 25  | `libs/modules/interaction-engine`             | Reacciones cívicas (`-1..1`, `5` intenciones) + Optimistic UI `usePublicReaction`                          | `scope:modules` · `type:logic` · `platform:isomorphic`    | `libs/modules/interaction-engine/CONTEXT-interaction-engine.md`                       |
| 26  | `libs/modules/reputation-engine`              | Pulsos cuali-cuantitativos + auditoría IA (`BrainOrchestrator`) + fallback `FLAG_FOR_REVIEW`               | `scope:modules` · `type:logic` · `platform:isomorphic`    | `libs/modules/reputation-engine/CONTEXT-reputation-engine.md`                         |
| 27  | `libs/modules/territorial-engine`             | Sincronización IBGE Florianópolis (`4205407`) + normalización NFD $\rightarrow$ `territorial_master_data`  | `scope:modules` · `type:logic` · `platform:isomorphic`    | `libs/modules/territorial-engine/CONTEXT-territorial-engine.md`                       |
| 28  | `libs/modules/whatsapp/communication-service` | Webhooks Meta HMAC-SHA256 isomórfico + triaje en `5` subsistemas + estados                                 | `scope:modules` · `type:logic` · `platform:isomorphic`    | `libs/modules/whatsapp/communication-service/CONTEXT-communication-service.md`        |
| 29  | `libs/modules/social-media`                   | Stub contractual fundacional (`v1.1.0`: `FACEBOOK`, `INSTAGRAM`, `THREADS`)                                | `scope:modules` · `type:logic` · `platform:isomorphic`    | `libs/modules/social-media/CONTEXT-social-media.md`                                   |
| 30  | `apps/content-manager-system`                 | Payload CMS `3.84.1` + Next.js `16.1.7` `(app)/` + `(payload)/` + S3 + `__Host-fd_cms-token`               | `scope:app` · `type:app` · `platform:node`                | `apps/content-manager-system/CONTEXT-content-manager-system.md`                       |
| 31  | `apps/floripa-dignidade`                      | Portal ciudadano Next.js `16.1.7` (`7` Gateways API + `8` rutas `[locale]`)                                | `scope:app` · `type:app` · `platform:web`                 | `apps/floripa-dignidade/CONTEXT-floripa-dignidade.md`                                 |
| 32  | `libs/tools`                                  | Weaver i18n (`30`), sondas cloud activas (`v1.3.7`), auditores/provisioner Supabase (`21` tablas)          | `scope:tools` · `type:tool` · `platform:node`             | `libs/tools/CONTEXT-tools.md`                                                         |
| 33  | `scripts`                                     | `12` runners CLI vía `tsx` + Nx (`scripts/project.json`)                                                   | `scope:tools` · `type:tool` · `platform:node`             | `scripts/CONTEXT-scripts.md`                                                          |
| 34  | `tests`                                       | `@floripa-dignidade/qa-mirror` (Jest `30` + `@swc/jest` + `13` suites espejo / `69` casos)                 | `scope:qa` · `type:tool` · `platform:isomorphic`          | `tests/CONTEXT-tests.md`                                                              |

---

## 2. Estado de Certificación Pre-Vuelo y Deuda No Bloqueante

- **Infraestructura Cloud (`audit:infrastructure`):** `100%` nominal (`exit code 0`, Groq Cloud
  `openai/gpt-oss-120b` activo, Postgres `502 ms`, S3 `1600 ms`, Resend `656 ms`, WhatsApp `1 ms`,
  PostgREST `1083 ms`).
- **Compuertas de Calidad CI (`pnpm preflight`):** Purga `libs/` verde, auditor de conformidad
  `33/33` verde, Prettier verde, compilador Weaver `30` módulos verde, ESLint `33/33` verde,
  Typecheck `33/33` verde y Jest `13/13` suites espejo verdes (`69` casos).
- **Higiene Física:** `.docs/99-archivo-legado-para-purga/` y `_docs/` eliminados físicamente del
  disco.
- **Deuda No Bloqueante (Post-Deploy):**
  - Bootstrap del primer administrador en el CMS `/admin` (`citizen_users`).
  - Sincronización de variables `GROQ_API_KEY` y `GROQ_MODEL_ID` en ambos proyectos de Vercel.
  - Mejoras evolutivas P2 en `libs/tools` (pasar CA PEM a socket Postgres, versión `1.3.7` en
    `package.json` y migración a `ResolveWorkspaceRootDirectory()`).
