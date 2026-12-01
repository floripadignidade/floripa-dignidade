# INDEX-ECOSYSTEM — Capa de Memoria Conceptual (`floripa-dignidade`)

> **Fecha de reconciliación:** 2026-11-24 (Fase 6.1 completada)  
> **Cobertura:** 34/34 Bloques (`33` workspaces Nx + `1` capa SQL `database/`) — `100%` auditados
> contra código fuente real  
> **Doctrina:** OEDP-V18.1 (`Source-First` / `Clean Paths`) · `FD-GRANULAR-SNAPSHOT-PROTOCOL-02`  
> **Propósito:** Mapa maestro de navegación rápida para sesiones de IA y auditoría transversal de
> contratos, fronteras Nx y matriz real de deuda técnica (`P0`/`P1`/`P2`).

---

## 1. Inventario Maestro de Workspaces y Capas (`34/34`)

| #   | Bloque / Workspace                            | Paquete / Rol                                                                                             | Tags Nx                                                   | Ficha Conceptual                                                                      |
| :-- | :-------------------------------------------- | :-------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------- | :------------------------------------------------------------------------------------ |
| 1   | `database`                                    | PostgreSQL 17 (`00_`, `02_`, `03_`), RLS Fail-Closed & `media-vault`                                      | —                                                         | `database/CONTEXT-database.md`                                                        |
| 2   | `libs/contracts`                              | SSOT Roles RBAC (`6`), CPF/CNPJ Mod11, BCP 47 (`27`/`3`), Sesiones, DTOs                                  | `scope:contracts` · `type:schema` · `platform:isomorphic` | `libs/contracts/CONTEXT-contracts.md`                                                 |
| 3   | `libs/core/exceptions`                        | `GlobalBaseException`, `ValidationException`, `InternalSystemException`, `MapHttpErrorToException`        | `scope:core` · `type:logic` · `platform:isomorphic`       | `libs/core/exceptions/CONTEXT-exceptions.md`                                          |
| 4   | `libs/core/environment-validator`             | Validación Fail-Fast de `22` env vars (`16` Branded Tokens)                                               | `scope:core` · `type:logic` · `platform:isomorphic`       | `libs/core/environment-validator/CONTEXT-environment-validator.md`                    |
| 5   | `libs/core/telemetry`                         | `TelemetrySignalSchema` (`13` campos), Cadena Merkle Worker, `5 MiB` vault, PostgREST                     | `scope:core` · `type:core` · `platform:isomorphic`        | `libs/core/telemetry/CONTEXT-telemetry.md`                                            |
| 6   | `libs/core/analytics`                         | `CaptureAnalyticsEvent`, `requestIdleCallback`, Web Vitals, `sendBeacon` / `fetch` keepalive              | `scope:core` · `type:logic` · `platform:web`              | `libs/core/analytics/CONTEXT-analytics.md`                                            |
| 7   | `libs/core/routing`                           | `GlobalRequestOrchestrator` (`proxy.ts`), RFC 9110 BCP 47, bloqueo bots `403`, RBAC rutas                 | `scope:core` · `type:logic` · `platform:isomorphic`       | `libs/core/routing/CONTEXT-routing.md`                                                |
| 8   | `libs/core/communication-providers`           | `@floripa-dignidade/resend-provider` (Resend SDK + PII mask + `restricted_api_key`)                       | `scope:core` · `type:data` · `platform:node`              | `libs/core/communication-providers/CONTEXT-communication-providers.md`                |
| 9   | `libs/shared/utility`                         | Masking LGPD, cabeceras HTTP, `twMerge`, presencia, upload S3 `media-vault`                               | `scope:shared` · `type:logic` · `platform:isomorphic`     | `libs/shared/utility/CONTEXT-utility.md`                                              |
| 10  | `libs/shared/design-system`                   | SSOT visual puro (`ColorHexSchema`, `GLOBAL_COLOR_DEFINITION`, `GlobalThemeConfiguration`)                | `scope:shared` · `type:logic` · `platform:isomorphic`     | `libs/shared/design-system/CONTEXT-design-system.md`                                  |
| 11  | `libs/shared/ui-contracts`                    | WAI-ARIA, `UiPrimitives`, Logo, Search, Newsletter LGPD + `i18n/`                                         | `scope:shared` · `type:schema` · `platform:isomorphic`    | `libs/shared/ui-contracts/CONTEXT-ui-contracts.md`                                    |
| 12  | `libs/shared/state-store`                     | Zustand `5` `persist` v3, `ResolveSafeClientStorage` SSR-safe, `5` slices, sensores React                 | `scope:shared` · `type:logic` · `platform:web`            | `libs/shared/state-store/CONTEXT-state-store.md`                                      |
| 13  | `libs/shared/ui-foundry`                      | `5` componentes React `19` (`ActionButton`, `BrandLogo`, `Search`, `Header`, `NewsletterForm`)            | `scope:shared` · `type:ui` · `platform:web`               | `libs/shared/ui-foundry/CONTEXT-ui-foundry.md`                                        |
| 14  | `libs/engines/health-monitor`                 | Sondas SRE bajo `Promise.race` (`UP` / `DEGRADED` `> 500 ms` / `DOWN`)                                    | `scope:engines` · `type:logic` · `platform:isomorphic`    | `libs/engines/health-monitor/CONTEXT-health-monitor.md`                               |
| 15  | `libs/engines/health-analysis`                | `BrainOrchestrator`: Google Gemini (`gemini-3.8-flash`) + HF Router (`Qwen2.5-7B-Instruct`)               | `scope:engines` · `type:logic` · `platform:isomorphic`    | `libs/engines/health-analysis/CONTEXT-health-analysis.md`                             |
| 16  | `libs/engines/data-ingestion-engine`          | `SyncMunicipalityExpenditure` sobre API PMF Florianópolis (`8s`) + baseline `3` partidas                  | `scope:engines` · `type:data` · `platform:isomorphic`     | `libs/engines/data-ingestion-engine/CONTEXT-data-ingestion-engine.md`                 |
| 17  | `libs/engines/financial-ingestion-engine`     | Extracción XLSX (`exceljs`) + parser BRL $\rightarrow$ `public.project_financial_ledger`                  | `scope:engines` · `type:logic` · `platform:node`          | `libs/engines/financial-ingestion-engine/CONTEXT-financial-ingestion-engine.md`       |
| 18  | `libs/engines/impact-analytics-engine`        | Motor bayesiano (`C=10, m=0.5`), clústeres territoriales, eficiencia y anomalías                          | `scope:engines` · `type:logic` · `platform:isomorphic`    | `libs/engines/impact-analytics-engine/CONTEXT-impact-analytics-engine.md`             |
| 19  | `libs/engines/search-engine`                  | Búsqueda difusa `Fuse.js` con pre-filtrado RBAC Fail-Closed (`<= 160` chars)                              | `scope:engines` · `type:logic` · `platform:isomorphic`    | `libs/engines/search-engine/CONTEXT-search-engine.md`                                 |
| 20  | `libs/engines/adversarial-simulation-engine`  | Red Team offline (`8` vectores SQLi/XSS), fuzzer Zod y exportador Shannon JSON                            | `scope:engines` · `type:tool` · `platform:node`           | `libs/engines/adversarial-simulation-engine/CONTEXT-adversarial-simulation-engine.md` |
| 21  | `libs/engines/context-snapshot-engine`        | Contexto hexagonal `4` capas (AST TS, grafo Nx, `11` regex secretos, Bitácora)                            | `scope:engines` · `type:tool` · `platform:node`           | `libs/engines/context-snapshot-engine/CONTEXT-context-snapshot-engine.md`             |
| 22  | `libs/modules/identity`                       | Sesiones Web Crypto `fd1.*` (`__Host-fd_portal_session`), RBAC, autoridad `[0.1..1.0]`                    | `scope:modules` · `type:logic` · `platform:isomorphic`    | `libs/modules/identity/CONTEXT-identity.md`                                           |
| 23  | `libs/modules/newsletter`                     | Double Opt-In Supabase (`newsletter_subscribers`) + Resend + fallback i18n                                | `scope:modules` · `type:logic` · `platform:isomorphic`    | `libs/modules/newsletter/CONTEXT-newsletter.md`                                       |
| 24  | `libs/modules/messaging-engine`               | Alertas, Web Push PWA, DM P2P, Buzón, Presencia, Grupos, Membresías y Voto                                | `scope:modules` · `type:logic` · `platform:isomorphic`    | `libs/modules/messaging-engine/CONTEXT-messaging-engine.md`                           |
| 25  | `libs/modules/interaction-engine`             | Reacciones cívicas (`-1..1`, `5` intenciones) + Optimistic UI `usePublicReaction`                         | `scope:modules` · `type:logic` · `platform:isomorphic`    | `libs/modules/interaction-engine/CONTEXT-interaction-engine.md`                       |
| 26  | `libs/modules/reputation-engine`              | Pulsos cuali-cuantitativos + auditoría IA (`BrainOrchestrator`) + fallback `FLAG_FOR_REVIEW`              | `scope:modules` · `type:logic` · `platform:isomorphic`    | `libs/modules/reputation-engine/CONTEXT-reputation-engine.md`                         |
| 27  | `libs/modules/territorial-engine`             | Sincronización IBGE Florianópolis (`4205407`) + normalización NFD $\rightarrow$ `territorial_master_data` | `scope:modules` · `type:logic` · `platform:isomorphic`    | `libs/modules/territorial-engine/CONTEXT-territorial-engine.md`                       |
| 28  | `libs/modules/whatsapp/communication-service` | Webhooks Meta HMAC-SHA256 isomórfico + triaje en `5` subsistemas + estados                                | `scope:modules` · `type:logic` · `platform:isomorphic`    | `libs/modules/whatsapp/communication-service/CONTEXT-communication-service.md`        |
| 29  | `libs/modules/social-media`                   | Stub fundacional (`FACEBOOK`, `INSTAGRAM`, `THREADS`)                                                     | `scope:modules` · `type:logic` · `platform:isomorphic`    | `libs/modules/social-media/CONTEXT-social-media.md`                                   |
| 30  | `apps/content-manager-system`                 | Payload CMS `3.84.1` + Next.js `16.1.7` `(app)/` + `(payload)/` + S3 + `__Host-fd_cms-token`              | `scope:app` · `type:app` · `platform:node`                | `apps/content-manager-system/CONTEXT-content-manager-system.md`                       |
| 31  | `apps/floripa-dignidade`                      | Portal ciudadano Next.js `16.1.7` (`5` Gateways API + `8` rutas `[locale]`)                               | `scope:app` · `type:app` · `platform:web`                 | `apps/floripa-dignidade/CONTEXT-floripa-dignidade.md`                                 |
| 32  | `libs/tools`                                  | Weaver i18n, sondas cloud + AWS SigV4, auditores/provisioner Supabase, conformancia                       | `scope:tools` · `type:tool` · `platform:node`             | `libs/tools/CONTEXT-tools.md`                                                         |
| 33  | `scripts`                                     | `12` runners CLI vía `tsx` + Nx (`scripts/project.json`)                                                  | `scope:tools` · `type:tool` · `platform:node`             | `scripts/CONTEXT-scripts.md`                                                          |
| 34  | `tests`                                       | `@floripa-dignidade/qa-mirror` (Jest `30` + `@swc/jest` + `6` suites espejo / `34` casos)                 | `scope:qa` · `type:tool` · `platform:isomorphic`          | `tests/CONTEXT-tests.md`                                                              |

_(Nota de higiene: persisten el directorio vacío `libs/engines/territorial/` y subcarpetas vacías en
`contracts/`, `analytics/`, `communication-providers/`, `health-analysis/` y `social-media/`)._

---

## 2. Estado de Reconciliación y Matriz Priorizada de Deuda Real (`P0` / `P1`)

### Rectificaciones Confirmadas en Fase 6.1 (Falsas Alarmas Descartadas)

- **`database/` (`00_`, `02_`, `03_`):** Contienen `citizen_identities_ledger`,
  `newsletter_subscribers.activation_correlation_id`, las `5` tablas de `messaging-engine`,
  `territorial_master_data`, `project_financial_ledger` (alineada con `financial-ingestion-engine` y
  `SupabaseExpectedResourcesCatalog`) y las `10` tablas Payload CMS.
- **Tablas aún inexistentes en `database/00_..03_` (proyectadas para `04_*.sql`):**
  `citizen_reputation_ledgers` (`reputation-engine`), `social_media_campaigns` (`social-media`),
  denuncias cifradas y colecciones editoriales `ADR 0034` (`municipal_secretariats`,
  `news_articles`).
- **Infraestructura operativa:** `apps/floripa-dignidade/src/app/api/` ya implementa
  `/api/analytics/events`, `/api/telemetry/ingest`, `/api/newsletter/{subscribe,confirm}` y
  `/api/whatsapp/webhook`; `scripts/src/record-verbose-journal.ts` y
  `BuildGranularContextSnapshot.spec.ts` ya operan sobre `.docs/04-registro-historico/`.

### Matriz Priorizada de Deuda Técnica Activa (Verificada en Código)

#### Prioridad `P0` — Bloqueantes de Seguridad, Contratos, Integración y Compilación

1. **Seguridad y Fronteras Cliente/Servidor:**
   - `apps/floripa-dignidade` (`ValidateObservatoryAccess.ts`): bypass RBAC hardcoded sin verificar
     `__Host-fd_portal_session` (`@floripa-dignidade/identity`).
   - `apps/floripa-dignidade` (`POST /api/analytics/events`, `POST /api/telemetry/ingest`):
     escritura con `SUPABASE_SERVICE_ROLE_KEY` sin Rate Limiting ni validación `Origin`/`Referer`.
   - `libs/modules/messaging-engine`: hook `'use client'` `usePresenceTransmissionConnector.ts`
     invoca `ExecutePresenceSyncTransaction` $\rightarrow$ `ValidateEnvironmentAduana()`
     (server-only); `ValidateGroupCreationAuthority.ts` exige roles incompatibles con
     `IDENTITY_ACCESS_ROLES_COLLECTION`.
2. **Contratos Rotos e Integraciones Inactivas:**
   - `libs/modules/reputation-engine` (`AnalyzeEvaluationVeracity.ts`): lee
     `metadata['veracityAuditOutput']` inexistente en `BrainOrchestrator` (`100%` cae en
     `FLAG_FOR_REVIEW`).
   - `libs/modules/interaction-engine` (`usePublicReaction.ts`): envía peso `>= 1.1` hacia
     `CacheImpactIndicatorAction`, corrompiendo `[0..1]` de `ImpactCacheStateSchema` en
     `shared-state-store`.
   - `libs/engines/impact-analytics-engine` (`AggregateTerritorialSentiment.ts`): fórmula invertida
     (`1 - |score - 0.5| * 2`) respecto a `CalculateCommunityConsensus.ts`; omite exportar
     sub-motores/esquemas en `src/index.ts`.
   - `libs/engines/health-analysis`: drivers retornan `confidenceScore: 0` bloqueando failover entre
     Gemini y Hugging Face; `IntelligenceProviderFactory` no propaga `correlationIdentifier`.
   - `libs/modules/newsletter` + `/api/newsletter/{subscribe,confirm}`:
     `GenerateDoubleOptInEmailHtml.ts` sin enlace clicable; `InsertPendingSubscriberRecord.ts` sin
     manejo `409` en `PENDING_VERIFICATION`; ambos gateways rompen `correlationIdentifier`.
   - `libs/engines/financial-ingestion-engine` (`TransmitFinancialBatch.ts`) y
     `libs/modules/territorial-engine` (`ExecuteTerritorialUpsertAction.ts`): omiten
     `?on_conflict=...` en upsert PostgREST.
   - `libs/tools` (`AuditGoogleGeminiCognitiveProbe.ts` /
     `CloudInfrastructureAuditReport.schema.ts`): colisión de `providerIdentifier`
     (`'HUGGING_FACE_COGNITIVE_INFERENCE'`).
   - `apps/floripa-dignidade/public/`: faltan `/brand/*`, `/meta/*` y `/manifest.webmanifest` (`404`
     en navegador); `robots.txt`/`sitemap.xml` desalineados.
   - `tests/`: `tests/src/index.ts` inexistente rompe `nx build @floripa-dignidade/qa-mirror`;
     `coverageThreshold` `80%` global bloquea `--codeCoverage`.

#### Prioridad `P1` — Seguridad Media, Privacidad LGPD, Accesibilidad, i18n y Dependencias `pnpm`

- **Criptografía y Acceso CMS/Routing:** `ValidateWhatsAppHandshake.ts` usa `===` en vez de
  `timingSafeEqual`; `OrganizationsAccessPolicy`/`MediaVaultAccessPolicy` exponen `read: () => true`
  sin filtro ni validación CNPJ; `apps/content-manager-system/next.config.js` fija `hostname: '**'`
  sin `GlobalSecurityHeaders.json`; `libs/core/routing` carece de límites `(?:\/|$)` en prefijos,
  pierde query en redirección y mantiene `ValidateRouteAuthority` desconectado con
  `'INFRASTRUCTURE_SOVEREIGN_AUDITOR'`.
- **LGPD y Storage:** Masking `'CITIZEN_NAME'` sobre UUIDs (`identity`, `messaging-engine`);
  `'BRAZILIAN_DOCUMENT'` sobre E.164 (`whatsapp`, `SanitizeAndSampleTableRows`);
  `EncryptTelemetryMetadataSnapshot` inviable en cliente; `video/*`/`audio/*` rechazados por bucket
  `media-vault`; falta `./server` en `shared-utility`.
- **UI, Accesibilidad e i18n:** `MobileNavigationDrawer` sin cierre/`Escape` y `<main>` dentro de
  `<nav>`; CTAs `FrontpageHero`, `ObservatoryHeader` exportación, `GlobalSearchWidget`
  (`/api/search`), `LanguageSwitcher` y `<Footer>` desconectados; literales hardcoded en
  Observatorio/`NewsletterConversionZone`; `<html lang="pt-BR">` estático; `not-found.tsx` con
  `307`; `pnpm weaver:build` pendiente para `prensa`/`denuncia`.
- **Conformidad `pnpm`/Nx y Reportes:** Dependencias omitidas (`zod` en `contracts`/`scripts`;
  `contracts`+`shared-utility` en `identity`; `4` paquetes en `tests`) o ilegales/sin uso
  (`territorial-engine` en `data-ingestion-engine`; `shared-ui-foundry` en `messaging-engine`;
  `framer-motion` en `floripa-dignidade`); `SupabaseExpectedResourcesCatalog.ts` (`19` vs `20`
  tablas + RLS CMS); `pnpm audit:infrastructure` desactualizado (`2026-11-14`).
