# 01. BACKLOG OPERATIVO PRE-VUELO & DEPLOY TOTAL: FLORIPA DIGNIDADE

**Código:** FD-EST-BACKLOG-01 / OEDP-V18.1  
**Estado de Verificación:** AUDITADO CONTRA CÓDIGO REAL (SIN ELISIONES DE TAREAS)  
**Ámbito de Aplicación:** Todo el monorepo `floripa-dignidade` (`apps/`, `libs/`, `database/`,
`tests/`, `scripts/`, `.github/`, `.husky/`, `reports/`, `.env.example`)  
**Normas de Referencia:** ISO/IEC 25010 (Confiabilidad, Seguridad y Mantenibilidad), ISO/IEC 27001 /
27701 y LGPD (Lei 13.709/2018), ISO/IEC 11179 (Nomenclatura Técnica), RFC 6265bis (Cookies
`__Host-`), W3C WCAG 2.2 AAA, Conventional Commits v1.0.0.  
**Última Evidencia Auditada:** `2026-11-22` (`.env.example`,
`reports/conformance/workspace-conformance-audit-report.json`,
`reports/infrastructure/infrastructure-secrets-audit-report.json`,
`reports/supabase/{connection-diagnostic,provisioning}-report.json`,
`libs/tools/src/lib/{supabase-auditor/constants/SupabaseExpectedResourcesCatalog.ts,build-auditor/*}`,
`apps/{floripa-dignidade,content-manager-system}/public/*`, `tests/*` [13 archivos], árbol
`2026-11-21-15-15-55` y auditorías Fases 2–5.1 en `.docs/`)

---

## 1. Propósito Arquitectónico y Alcance

Este documento es el tablero maestro pre-vuelo para llevar a operación estable, segura y libre de
regresiones el **Portal Ciudadano** (`apps/floripa-dignidade`), el **Content Manager System**
(`apps/content-manager-system`), las **APIs Serverless** y la **Suite QA** (`tests/`).

Conserva íntegramente las cinco fases históricas del checklist —marcando explícitamente `[x]` los
hitos ya certificados en disco y reportes— e incorpora las refactorizaciones críticas, brechas de
seguridad, errores de contrato y saneamiento de `qa-mirror` descubiertos en las auditorías de código
de noviembre de `2026`.

---

## 2. Mapa Real de Implementación (Cimientos Certificados)

- `[IMPLEMENTADO]` **Conformidad de Workspaces
  (`reports/conformance/workspace-conformance-audit-report.json`, `2026-11-19`):** `33/33`
  workspaces alineados (`isMonorepoFullyAlignedBoolean: true`, `0` violaciones).
- `[IMPLEMENTADO]` **Infraestructura SQL Base en Supabase (`2026-11-18`):** `PostgreSQL 17.11`
  (`sa-east-1`), PostgREST (`200`), Storage (`200`), `3/3` migraciones aplicadas (`00_`, `02_`,
  `03_`), `20` tablas en `public` y bucket `media-vault`.
- `[IMPLEMENTADO]` **Superficie Ciudadana y CMS Base:** `8` rutas localizadas + `5` API Gateways en
  el Portal; arquitectura dual `(app)/` + `(payload)/` con `3` colecciones en el CMS; `6` suites
  espejo (`34` casos unitarios) en `@floripa-dignidade/qa-mirror`.
- `[PARCIAL]` **Certificación Cloud, Activos `public/`, Seguridad Perimetral y Contratos:**
  Persisten bloqueantes `P0`/`P1` detallados en la Sección 4 antes de habilitar tráfico ciudadano
  pleno.
- `[PROYECTADO]` **Integración Editorial CMS $\leftrightarrow$ Portal (ADR 0034), OIDC `gov.br` y
  TanStack Query v5 (`ADR 0026`).**

---

## 3. Reglas de Inviolabilidad, Contratos y Límites Modulares

1. **Visión Hiper-Holística y Cero Regresiones:** Ninguna refactorización se ejecuta aislada; antes
   de modificar contratos o firmas compartidas se verifica el grafo de consumidores en
   `@nx/enforce-module-boundaries` (`eslint.config.mjs`), el compilador _Source-First_
   (`tsc --noEmit`) y las pruebas espejo en `tests/`.
2. **Despliegue Standalone en Vercel:** Mantener proyectos independientes para Portal y CMS
   (`regions: ["gru1"]`).
3. **Disciplina `pnpm` y Evidencia Física:** Todo comando usa `pnpm` / `pnpm exec` (prohibido `npx`
   y `--no-verify`). Ningún ítem `[ ]` pasa a `[x]` sin evidencia directa en código, reporte
   regenerado en `reports/` o validación HTTP.

---

## 4. Backlog Operativo por Fases y Refactorizaciones Necesarias

### FASE 1: Secretos Cloud, Migraciones SQL y Provisionamiento de Datos (`P0` — Bloqueante Prod)

#### 1.1. Secretos y Sonda de Infraestructura (`pnpm audit:infrastructure`)

- [ ] **`GOOGLE_GEMINI_API_KEY`:** Generar clave válida en Google AI Studio
      (`aistudio.google.com/apikey`), actualizar `.env` local y ambos proyectos en Vercel
      (**Portal** y **CMS**). _(Último reporte `2026-11-14` registró `HTTP 400 API_KEY_INVALID`)._
- [ ] **`HUGGING_FACE_ROUTER` (Parcialmente nivelado en código):**
  - _Evidencia:_ `HuggingFaceInferenceDriver.ts` y `ResolveHuggingFaceProbeConfiguration.ts` ya
    operan sobre `https://router.huggingface.co/v1/chat/completions` (`Qwen/Qwen2.5-7B-Instruct`),
    pero falta decidir y alinear configuración en `.env` + Vercel (Opción A:
    `HUGGING_FACE_MODEL_URL=https://router.huggingface.co/v1/chat/completions`; Opción B: retirar
    `HUGGING_FACE_*` si solo se usará Gemini).
- [ ] **Refactorización en `infrastructure-auditor` y `.env.example`:**
  - _Por qué:_ `InfrastructureProviderIdentifierSchema` (`CloudInfrastructureAuditReport.schema.ts`)
    omite `'GOOGLE_GEMINI_COGNITIVE_INFERENCE'`, haciendo que `AuditGoogleGeminiCognitiveProbe.ts` y
    `TriageGeminiProbeResponse.ts` colisionen reportando `'HUGGING_FACE_COGNITIVE_INFERENCE'`.
    Además `ExecutePostgresSocketHandshake.ts` fija `rejectUnauthorized: false` sin soportar
    `SUPABASE_DB_ROOT_CERT_PEM`, y `.env.example` conserva `Zenith V17.0`, `SOVEREIGN_*`,
    `S3_REGION=us-east-1` (real: `sa-east-1`), `api-inference.huggingface.co` (deprecado) y omite
    `GOOGLE_GEMINI_API_KEY`, `DIRECT_DATABASE_URL` y `SUPABASE_DB_ROOT_CERT_PEM`.
  - _Acción:_ Añadir la variante Gemini al schema y sonda, soportar CA PEM en socket Postgres y
    actualizar `.env.example`.
- [ ] **Re-certificar en vivo `pnpm audit:infrastructure`:** Re-ejecutar con `.env` actualizado (el
      reporte en disco data del `2026-11-14` con `isInfrastructureFullyOperationalBoolean: false` y
      `3` servicios comprometidos previos) hasta certificar `NOMINAL_OPERATIONAL` /
      `DEGRADED_LATENCY` en todos los proveedores activos.
- [ ] **Sincronizar Variables en Vercel Dashboard:** Verificar en ambos proyectos (**Portal** y
      **CMS**) el 100% de variables exigidas por `Environment.schema.ts` (`RESEND_*`, `SUPABASE_*`,
      `DATABASE_URL`, `DIRECT_DATABASE_URL?`, `SUPABASE_DB_ROOT_CERT_PEM?`, `S3_*` con `sa-east-1`,
      `PAYLOAD_SECRET`, `SOVEREIGN_EMERGENCY_TOKEN`, `WHATSAPP_*`, `NEXT_PUBLIC_SITE_URL`,
      `GOOGLE_GEMINI_API_KEY` / `HUGGING_FACE_*`).

#### 1.2. Persistencia Relacional en Supabase (`sa-east-1` / Proyecto `vekjuwrdeozvvnqyweox`)

- [x] **Ejecutar `database/00_migration_master_schema.sql`** _(Verificado `2026-11-18` en
      `provisioning-report.json`: aplicada con checksum `31ea9db...`; `citizen_identities_ledger` y
      `ecosystem_schema_migrations` activas)._
- [x] **Crear y ejecutar `database/02_ecosystem_operational_ledgers.sql`** _(Verificado `2026-11-18`
      en `provisioning-report.json`: las `9` tablas operacionales —`newsletter_subscribers`,
      `system_telemetry_logs`, `system_notifications_ledger`, `direct_messages_ledger`,
      `user_presence_ledger`, `communication_groups_ledger`, `group_memberships_ledger`,
      `territorial_master_data`, `project_financial_ledger`— más `media-vault` aplicadas)._
- [x] **Deprecar y retirar `database/01_identity_identities_ledger.sql`** _(Verificado en árbol
      `2026-11-21`: archivo eliminado de `database/`)._
- [x] **Provisionar esquema SQL de Payload CMS 3.84** _(Verificado `2026-11-18`:
      `database/03_payload_cms_schema.sql` aplicado con `10` tablas CMS + `2` enums + `push: false`
      en `PostgresDatabaseAdapter.ts`)._
- [ ] **Bootstrap Inicial del CMS y Ajuste de `SupabaseExpectedResourcesCatalog.ts`:**
  - _Por qué:_ `database-dump-snapshot-report.json` reporta `0` filas en `citizen_users`, y
    `SupabaseExpectedResourcesCatalog.ts` lista `19` tablas (omitiendo `citizen_users_sessions` y
    `payload_kv` sí existentes en `public`, y marcando `isRlsRequiredBoolean: false` en tablas CMS
    que sí tienen RLS habilitado en `03_`).
  - _Acción:_ Completar creación del primer `INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR` en `/admin`,
    actualizar `SupabaseExpectedResourcesCatalog.ts` a las `20` tablas con
    `isRlsRequiredBoolean: true` y re-ejecutar `pnpm db:audit:resources`.

---

### FASE 2: Cero 404, Activos Públicos, Seguridad Perimetral y Consistencia UI Pre-Deploy

#### 2.1. Páginas Destino, Gateways y Blindaje Perimetral (`Portal` + `CMS`)

- [x] `apps/floripa-dignidade/src/app/[locale]/error/page.tsx` (+ silo `i18n/<locale>/error.json` y
      esquema Zod).
- [x] `apps/floripa-dignidade/src/app/[locale]/unauthorized/page.tsx` (+ silo
      `i18n/<locale>/unauthorized.json` y alerta forense `403`).
- [x] Rutas principales del Portal implementadas: `/[locale]/identidad/page.tsx`,
      `/[locale]/transparencia/page.tsx`, `/[locale]/prensa/page.tsx`,
      `/[locale]/denuncia/page.tsx`.
- [x] Route Handlers implementados: `/api/analytics/events/route.ts` (Edge `16 KiB` + SHA-256 +
      redacción PII) y `/api/telemetry/ingest/route.ts` (Edge `64 KiB` + lote `<= 25` señales).
- [ ] **Endurecimiento `P0` de Seguridad en Portal, Routing y CMS (Refactorización obligatoria sin
      regresiones):**
  - _`ValidateObservatoryAccess.ts`:_ Reemplazar rol hardcoded
    (`INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR`) leyendo `__Host-fd_portal_session` vía
    `VerifyPortalSessionToken` (corrigiendo primero en `VerifyPortalSessionToken.ts` el cálculo de
    `sessionMaxAgeInSecondsQuantity` restante `expiresAt - now`), o delimitar explícitamente vistas
    públicas vs administrativas.
  - _`/api/analytics/events` y `/api/telemetry/ingest`:_ Añadir Rate Limiting y validación de
    `Origin`/`Referer` para proteger escrituras con `SUPABASE_SERVICE_ROLE_KEY` sin romper
    `navigator.sendBeacon`.
  - _`ValidateWhatsAppHandshake.ts`:_ Sustituir comparación `===` por `crypto.timingSafeEqual`.
  - _`libs/core/routing`:_ Añadir límites de segmento `(?:\/|$)` en `CalculateRouteRedirection.ts` y
    `ValidateRouteAuthority.ts`, retirar `'INFRASTRUCTURE_SOVEREIGN_AUDITOR'`, conectar evaluación
    jerárquica RBAC y suprimir doble alerta crítica en `GlobalRequestOrchestrator.ts`.
  - _`apps/content-manager-system`:_ Filtrar `OrganizationsAccessPolicy.read` a
    `operationalStatusLiteral === 'ACTIVE'` para visitantes anónimos, revisar alcance de
    `MediaVaultAccessPolicy.read`, restringir `images.remotePatterns` (`hostname: '**'`) y añadir
    `poweredByHeader: false` + `GlobalSecurityHeaders.json` en
    `apps/content-manager-system/next.config.js`.
- [ ] **Cierre Funcional en UI del Portal (`apps/floripa-dignidade`):**
  - Ejecutar `pnpm weaver:build` para consolidar `denuncia` y `prensa` (`30` silos) en
    `dictionaries/*.json` y `reports/internationalization-audit-report.json`.
  - Conectar enlaces `<Link>` en los `2` CTAs de `FrontpageHero.tsx`, `onExportAction` en
    `ObservatoryHeader.tsx`, ruta localizada en `GlobalBrandLogo.tsx`, búsqueda real `/api/search`
    en `GlobalSearchWidget`, y añadir `<Footer>` global en `[locale]/layout.tsx`.
  - Llevar a diccionarios Zod los literales fijos en `Observatorio` (`'12/12'`, `'100%'`,
    `'Zenith Engine'` `[DEUDA_NOMENCLATURA_PARA_PURGA]`, `'Identificador Soberano'`,
    `'Nominal'`/`'Audit Required'`, `'DATA_INDISPONÍVEL'`) y `NewsletterConversionZone.tsx`
    (`"Transparência em tempo real"`), convirtiendo `observatorio/i18n/` y
    `newsletter/welcome/i18n/` en `FOLDER_PER_LOCALE`.

#### 2.2. Activos Estáticos y SEO/PWA (`ADR 0028`)

- [ ] **Portal (`apps/floripa-dignidade/public/`):** _(En disco solo existen hoy `.gitkeep`,
      `/favicon.ico` raíz y `robots.txt` desactualizado)._
  - [ ] Incorporar `/brand/floripa-dignidade-logo-color.png`,
        `/brand/floripa-dignidade-logo-white.png` _(referenciados en cada render por
        `GlobalBrandLogo.tsx`)_, `/brand/favicon.ico` _(referenciado en `layout.tsx`)_,
        `/brand/favicon/favicon.svg`, `/brand/favicon/favicon-16x16.png`,
        `/brand/favicon/favicon-32x32.png` y `/brand/icon-192x192.png`.
  - [ ] Incorporar logotipos vectoriales en `/brand/logos/` (`horizontal`, `vertical`, `symbol`).
  - [ ] Incorporar iconos PWA en `/brand/pwa/` (`apple-touch-icon.png`, `icon-192x192.png`,
        `maskable-icon-192x192.png`, `maskable-icon-512x512.png`) y `public/manifest.webmanifest`.
  - [ ] Incorporar `/meta/opengraph-image.png` (`1200x630 px`) y `/meta/twitter-image.png`.
  - [ ] Actualizar `public/robots.txt` (retirar rutas inexistentes `/ecosistema-solidario` y
        `/denuncia-ciudadana/`; alinear a `/identidad`, `/transparencia`, `/prensa`, `/denuncia`,
        `/observatorio/gastos-publicos`), implementar `src/app/sitemap.ts` dinámico por idioma BCP
        47, sincronizar `<html lang>` dinámico por `[locale]` y añadir JSON-LD (`Organization`,
        `NewsArticle`).
- [ ] **CMS (`apps/content-manager-system/public/`):** _(En disco solo existen `.gitkeep` y
      `/favicon.ico` raíz)._
  - [ ] Incorporar `/brand/favicon.ico`, `/brand/favicon/favicon.svg` y `/meta/opengraph-image.png`
        referenciados en `(app)/layout.tsx` y `payload.config.ts`.
- [x] **Verificar artefacto fantasma en CMS `(payload)/api/rest/^[[...segments^]]/`:** _(Verificado
      en árbol `2026-11-21`: no existe en `apps/content-manager-system/src/app/(payload)/api/`)._

#### 2.3. Correcciones Puntuales de UI, Accesibilidad y Manifiestos

- [~] **Prop `className` vs `externalClassName` en `GlobalActionButton` (`[PARCIAL]` /
  `[VERIFICAR_EN_CODIGO]`):**
  - _Evidencia:_ `ResolveActionButtonPresentation.ts` ya fusiona `externalClassName` y `className`
    sin sobrescritura destructiva, pero queda pendiente inspeccionar directamente los `4`
    consumidores históricos para homogeneizar la prop canónica `externalClassName`:
    - `apps/floripa-dignidade/src/app/[locale]/newsletter/welcome/page.tsx` `[VERIFICAR_EN_CODIGO]`
    - `libs/shared/ui-foundry/src/lib/organisms/navigation-header/molecules/MobileNavigationDrawer.tsx`
      `[VERIFICAR_EN_CODIGO]`
    - `libs/shared/ui-foundry/src/lib/organisms/navigation-header/molecules/NavigationActionsSwarm.tsx`
      `[VERIFICAR_EN_CODIGO]`
    - `libs/shared/ui-foundry/src/lib/organisms/newsletter-form/components/SubscriptionInputGroup.tsx`
      `[VERIFICAR_EN_CODIGO]`
- [ ] **Accesibilidad y Cierre de `MobileNavigationDrawer` + `LanguageSwitcher`:**
  - Propagar `closeMobileMenuAction` hacia `MobileNavigationDrawer` y `MobileNavigationLinkList`
    (cierre al pulsar enlaces, backdrop y tecla `Escape`), reemplazar `<main>` interno de
    `<motion.nav>` por `<div>`, corregir la re-emisión de visibilidad por transición `false`
    $\rightarrow$ `true`, llevar textos ARIA/placeholder hardcoded a `shared-ui-contracts`, añadir
    `'use client'` en `SearchFeedbackPanel.tsx` y añadir selector `LanguageSwitcher` en
    `MainNavigationHeader.tsx` consumiendo `ACTIVE_LOCALES_ENTRIES_COLLECTION`.
- [ ] **Alinear dependencias en `package.json` (paridad estricta `pnpm` y fronteras Nx):**
  - Verificar en código si ya figuran o añadir en `libs/engines/health-analysis/package.json`
    (`@floripa-dignidade/contracts`, `@floripa-dignidade/environment-validator`)
    `[VERIFICAR_EN_CODIGO]` y en `libs/engines/health-monitor/package.json`
    (`@floripa-dignidade/contracts`) `[VERIFICAR_EN_CODIGO]`.
  - Declarar faltantes verificadas: `zod` en `libs/contracts/package.json` y `scripts/package.json`;
    `@floripa-dignidade/contracts` + `@floripa-dignidade/shared-utility` en
    `libs/modules/identity/package.json`; `@floripa-dignidade/telemetry`,
    `@floripa-dignidade/context-snapshot-engine`, `typescript` e `identity-obj-proxy` en
    `tests/package.json`.
  - Retirar dependencias sin uso/cruce potencial verificadas:
    `@floripa-dignidade/territorial-engine` y `environment-validator` de
    `data-ingestion-engine/package.json`; `@floripa-dignidade/shared-ui-foundry` de
    `messaging-engine/package.json`; `@floripa-dignidade/shared-state-store` de
    `ui-foundry/package.json`; `@floripa-dignidade/contracts` de
    `context-snapshot-engine/package.json`; `@floripa-dignidade/shared-utility` de
    `interaction-engine/package.json`.

---

### FASE 3: Nivelación de Telemetría SRE, Corrección de Contratos y Limpieza de Deuda en `libs/`

> _(Los ítems heredados marcados `[VERIFICAR_EN_CODIGO]` no han tenido su archivo fuente abierto
> línea a línea en este hilo; deben verificarse antes de editar para no introducir regresiones. Los
> ítems marcados `[REFACTORIZAR — EVIDENCIA VERIFICADA]` cuentan con diagnóstico confirmado en esta
> sesión o en los estándares Fases 2–5.1)._

#### 3.1. `libs/shared/*` y `libs/core/*`

- [ ] `ui-foundry` (`occurrenceTimestampISO` `[VERIFICAR_EN_CODIGO]`): `DesktopNavigationMenu.tsx`,
      `useSearchHardwareSentry.ts`, `NewsletterInfrastructureAlert.tsx`.
- [ ] `design-system` `[REFACTORIZAR — EVIDENCIA VERIFICADA]`: Añadir target `lint` +
      `"cache": true` en `project.json` y enlazar tokens con
      `apps/floripa-dignidade/tailwind.config.js`.
- [ ] `shared-utility` `[REFACTORIZAR — EVIDENCIA VERIFICADA]`: Retirar
      `X-Powered-By: Floripa-Dignidade-Zenith-Engine` y `X-XSS-Protection` de
      `GlobalSecurityHeaders.json`; separar entrypoint `./server` para `PersistMultimediaEvidence`
      (URLs firmadas para evidencias privadas); añadir `.trim()` en `ApplyCitizenNameMask.ts`;
      poblar `README.md` (`0` bytes).
- [ ] `core/telemetry` `[REFACTORIZAR — EVIDENCIA VERIFICADA]`: Desacoplar
      `EncryptTelemetryMetadataSnapshot.ts` de `SUPABASE_SERVICE_ROLE_KEY` en Worker navegador y
      conectar `PruneTelemetryCacheStrategy.ts` dentro de
      `PersistTelemetrySignalsToLocalStorage.ts`.
- [ ] `core/communication-providers/resend` `[REFACTORIZAR — EVIDENCIA VERIFICADA]`: Reemplazar
      `.parse()` fuera de `try/catch` por `.safeParse()` en `AuditResendHealthProbe.ts` y
      `SendTransactionalEmail.ts`.

#### 3.2. `libs/modules/*`

- [ ] **`interaction-engine`:**
  - `ProcessPublicReactionTransaction.ts`, `ExecutePublicReactionFlow.ts`, `usePublicReaction.ts`:
    verificar `TelemetrySignalSchema` + migración `IUserIdentity` `[VERIFICAR_EN_CODIGO]`, **y
    ejecutar refactorización verificada**: en `usePublicReaction.ts`, acotar el peso cacheado hacia
    `shared-state-store` (`CacheImpactIndicatorAction`) al rango `[0..1]` para no corromper
    rehidratación; en `ExecutePublicReactionFlow.ts`, permitir rutas `/api/...` y evitar doble
    reporte; en `TransmitPublicReactionToCloud.ts`, añadir `AbortSignal.timeout` y correlación.
- [ ] **`messaging-engine`:**
  - Archivos listados para verificación de `TelemetrySignalSchema` y retiro de `@deprecated`
    (`ValidateEnvironmentAduana` $\rightarrow$ `ValidateEnvironmentContract`,
    `MaskSovereignIdentity` $\rightarrow$ `MaskCitizenIdentity`, `CreateSovereignDatabaseHeaders`
    $\rightarrow$ `CreatePrimaryDatabaseHeaders`): `DispatchPushNotification.ts`,
    `DispatchSystemNotification.ts`, `SendDirectMessage.ts`, `usePresenceTransmissionConnector.ts`,
    `ExecutePresenceSyncTransaction.ts`, `ArchiveMessageThread.ts`, `CreateCommunicationGroup.ts`,
    `DelegateVotingAuthority.ts`, `ManageGroupMembership.ts`, `MarkNotificationAsRead.ts`,
    `UpdateMessageThreadStatus.ts`, `UpdateUserPresence.ts`, `GetUnifiedCitizenInbox.ts`,
    `GetUnreadNotificationsCount.ts` `[VERIFICAR_EN_CODIGO]`.
  - **Refactorización crítica verificada (`P0`):** Desacoplar `usePresenceTransmissionConnector.ts`
    (`'use client'`) mediante endpoint `/api/presence/sync` (eliminando uso de
    `SUPABASE_SERVICE_ROLE_KEY` en cliente); actualizar `ValidateGroupCreationAuthority.ts` hacia
    `IDENTITY_ACCESS_ROLES_COLLECTION`; añadir `?on_conflict=citizen_id,group_id` en
    `PersistMembershipTransition.ts`; reemplazar masking `'CITIZEN_NAME'` sobre UUIDs; añadir
    `AbortSignal.timeout` en los `7` fetchers; retirar duplicados
    (`CalculatePresenceSovereignSignature.ts`, `DetermineDevicePlatform.ts`,
    `ManageSovereignMembership.ts`).
- [ ] **`reputation-engine`:**
  - `ReportReputationSubmissionOutcome.ts`, `ValidateCognitiveVeracityAdn.ts`,
    `ValidatePublicEvaluationAduana.ts` `[VERIFICAR_EN_CODIGO]`.
  - **Refactorización crítica verificada (`P0`):** Corregir `AnalyzeEvaluationVeracity.ts` para
    parsear JSON estructurado desde `observation` de `BrainOrchestrator` (eliminando lectura de
    `metadata['veracityAuditOutput']`), exportar `PublicEvaluationSubmissionResultSchema` en
    `src/index.ts`, eliminar clave literal `'REPUTATION.LOGS.*'` en telemetría y purgar
    `ValidatePublicEvaluationAduana`.
- [ ] **`territorial-engine`:**
  - `FetchIbgeDistricts.ts`, `PersistTerritorialEntitiesToCloud.ts`, `ProcessTerritorialBatch.ts`,
    `SyncFlorianopolisTerritorialData.ts` `[VERIFICAR_EN_CODIGO]`.
  - **Refactorización verificada (`P0`/`P2`):** Añadir `?on_conflict=ibge_id` en
    `ExecuteTerritorialUpsertAction.ts`, migrar `ValidateEnvironmentAduana` $\rightarrow$
    `ValidateEnvironmentContract`, evitar doble `ReportForensicException`, purgar
    `lastSovereignSyncTimestampISO` y eliminar el directorio stub vacío `libs/engines/territorial/`.
- [ ] **`newsletter` y `whatsapp/communication-service` (`[REFACTORIZAR — EVIDENCIA VERIFICADA]`):**
  - `newsletter`: añadir enlace clicable a `/api/newsletter/confirm?token=...` en
    `GenerateDoubleOptInEmailHtml.ts`, manejo idempotente `409` en
    `InsertPendingSubscriberRecord.ts` para `PENDING_VERIFICATION`, desacoplar `platform:isomorphic`
    frente a `resend-provider` y depurar `'verificación soberana'`.
  - `whatsapp`: reemplazar `'BRAZILIAN_DOCUMENT'` por `MaskSensitivePhoneIdentifier` en
    `HandleIndividualWhatsAppMessage.ts` y `UpdateMessageTraceStatus.ts`, y reportar estados
    inválidos en `ProcessWhatsAppChangeValue.ts`.
- [ ] **`identity` (`[REFACTORIZAR — EVIDENCIA VERIFICADA]`):**
  - Corregir truncamiento/hash de UUID en `SynchronizeIdentityAuthority.ts` (en vez de
    `'CITIZEN_NAME'`), eliminar `MapAuthorityToLedgerRecord.ts` duplicado y migrar
    `ValidateInfrastructureAdministrativeAuthority.ts` a Web Crypto `subtle` (o entrypoint
    servidor).

#### 3.3. `libs/engines/*`, `libs/tools` y `.husky/` / `.github/`

- [ ] **`impact-analytics-engine`:**
  - `AggregateTerritorialSentiment.ts`, `DetectSocialAnomaly.ts`,
    `AggregateBayesianImpactMetrics.ts`, `GenerateImpactAnalyticsReport.ts`,
    `LinkPmfExpenditureToSocialImpact.ts` `[VERIFICAR_EN_CODIGO]`.
  - **Refactorización crítica verificada (`P0`):** Corregir fórmula invertida de consenso
    (`1 - |score - 0.5| * 2`) en `AggregateTerritorialSentiment.ts` unificando con
    `CalculateCommunityConsensus.ts`; exportar `AggregateBayesianImpactMetrics`,
    `LinkPmfExpenditureToSocialImpact`, `DetectSocialAnomaly` y esquemas de entrada en
    `src/index.ts`; unificar umbrales `100k/0.3` vs `150k/0.35` en `BayesianAlgorithm.config.ts` y
    corregir `IdentifyTerritorialAprovalScore`.
- [ ] **`financial-ingestion-engine` (`[REFACTORIZAR — EVIDENCIA VERIFICADA]`):**
  - `MapFinancialRecordsToLedger.ts`, `TransmitFinancialBatch.ts`, `ExtractWorkbookData.ts`,
    `PersistFinancialLedgerToCloud.ts`: añadir
    `?on_conflict=organization_name_literal,project_name_literal,specification_category_literal,reference_month_year_literal`
    en `TransmitFinancialBatch.ts`, reemplazar `ValidateEnvironmentAduana()` en
    `PersistFinancialLedgerToCloud.ts`, eliminar señal duplicada `SYNC_SUCCESS`, parametrizar
    entidad/proyecto en `ExtractWorkbookData.ts`, proteger `BrazilianCurrencyParserSchema` ante
    decimales con punto y purgar `finalSovereignBatchSnapshot` / `Aduana` / `Zenith`.
- [ ] **`adversarial-simulation-engine`:** `ExecuteAdversarialFuzzing.ts`,
      `ExecuteSecurityAuditPipeline.ts`, `EvaluateAuditIntegrityVerdict.ts`,
      `ExportShannonForensicReport.ts` `[VERIFICAR_EN_CODIGO]`.
- [ ] **`health-analysis`, `health-monitor` y `context-snapshot-engine`
      (`[REFACTORIZAR — EVIDENCIA VERIFICADA]`):**
  - Propagar `correlationIdentifier` y activar failover ante `isFaultyBoolean` en
    `IntelligenceProviderFactory.ts` / `BrainOrchestrator.ts`; extraer factoría única para los `4`
    resolvedores i18n duplicados; pasar `AbortSignal` opcional en `ExecuteProbeWithTimeoutGuard.ts`.
  - Preservar espacio inicial de `git status --porcelain` en `NodeContextEnvironmentAdapter.ts`
    (quitar `stdout.trim()`) y filtrar `.cache/`, `cache/`, `dist/`, `.next/`, `*.tsbuildinfo` en
    `record-verbose-journal.ts`.
- [ ] **`tools` (`build-auditor`):**
  - **`AuditExceptionsBuildArtifacts.ts` (`[x]` telemetría / `[ ]` refactorización funcional):**
    Confirmado en código que ya incluye `occurrenceTimestampISO`, pero requiere retirar o modernizar
    la inspección obsoleta de `dist/out-tsc/libs/core/exceptions` (incompatible con _Source-First_
    `noEmit: true`), eliminar `buildAuditor.json` si no se consume y purgar
    `isBuildCompliantWithZenithStandardBoolean` / `targetBunkerIdentifier`.
- [ ] **Higiene en raíz (`.github/`, `.husky/`, `.lintstagedrc.json`, `eslint.config.mjs`):**
  - Retirar `.github/workflows/articulo-discursos-odio.md`, corregir etiqueta `33/33` en
    `.github/workflows/ci.yml`, eliminar `_/husky.sh` y consolidar `.husky/*.md`, migrar
    `.lintstagedrc.json` a `pnpm exec`, y reducir gradualmente `max-lines` (`1000` $\rightarrow$
    `300`).

---

### FASE 4: Saneamiento de `qa-mirror` (`tests/`), Certificación Pre-Vuelo y Despliegue en Vivo

- [ ] **Saneamiento obligatorio de `tests/` (`@floripa-dignidade/qa-mirror` — Evidencia directa
      `2026-11-22`):**
  - Resolver el build roto: crear `tests/src/index.ts` mínimo o retirar el target `build` de
    `tests/project.json` (y `main`/`exports` de `tests/package.json`).
  - Alinear `coverageDirectory` (`<rootDir>/coverage/tests` en `tests/jest.config.ts` vs
    `coverage/tests/qa-mirror` en `tests/project.json`), y acotar `collectCoverageFrom` / umbral
    `80%` gradualmente por módulo para que `pnpm test:unit --codeCoverage` no bloquee CI mientras
    existan solo `6` suites (`34` tests).
  - Actualizar `tests/project.json` `typecheck` para validar `tests/tsconfig.spec.json --noEmit`
    (hoy ignora `tsconfig.spec.json`), reubicar `ExtractTelemetryIngestBatch.spec.ts` bajo
    `tests/src/apps/floripa-dignidade/...` (eliminando
    `eslint-disable @nx/enforce-module-boundaries`) y purgar `Bunker`/`Zenith`/`Sovereign` de
    `tests/README.md` y `tests/tsconfig*.json`.
- [ ] **Ejecutar batería completa local (`pnpm` estricto, ADR 0027):**
  - `pnpm format:write` (si hubo ediciones) y `pnpm preflight` (`purge:emissions:ci` +
    `audit:workspace` + `format:check` + `weaver:build` + `lint` + `typecheck` + `test:unit`).
  - `pnpm build:portal` y `pnpm build:cms` (validar compilación en producción con Turbopack/Next.js
    16 y Payload 3.84 sin errores ni warnings bloqueantes).
- [ ] **Despliegue y Monitoreo en Vercel (`git push` a `main`):**
  - [ ] Verificar build verde de `@floripa-dignidade/floripa-dignidade`
        (`floripa-dignidade-portal`).
  - [ ] Verificar build verde de `@floripa-dignidade/content-manager-system`.
- [ ] **Smoke Testing HTTP y Funcional en Producción (Manual + Script Automatizable Ligero):**
  - [ ] Portal: `/pt-BR`, `/es-ES`, `/en-US` (imágenes `/brand/*` sin `404`, `LanguageSwitcher`
        operativo, formulario newsletter enviando `202 Accepted` + correo Resend con enlace
        clicable + confirmación `/api/newsletter/confirm` $\rightarrow$ `/newsletter/welcome` y
        fallback `/newsletter/invalid-token` / `/error`).
  - [ ] Observatorio: `/pt-BR/observatorio/gastos-publicos` cargando datos, enmascarando CNPJ y
        protegiendo acceso según política de sesión.
  - [ ] CMS: `/admin` cargando login, bootstrap de primer `INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR` y
        subida de prueba a `MediaVault` (Supabase S3 `media-vault`).
  - [ ] Webhook WhatsApp: validar handshake `GET /api/whatsapp/webhook` con `timingSafeEqual`.

---

### FASE 5: Evolución Arquitectónica Post-Deploy (Sin Bloquear Salida Inicial)

- [ ] **Sesión Real, RBAC y Federación `gov.br` OIDC:** Conectar `ValidateObservatoryAccess.ts` a
      `__Host-fd_portal_session` (`VerifyPortalSessionToken`) e implementar Login Único `gov.br`
      Niveles `Prata`/`Ouro` conforme a
      `.docs/03-estrategia-y-planificacion/institucional/03_integracion_oidc_gov_br.md`.
- [ ] **Integración Editorial CMS $\leftrightarrow$ Portal (ADR 0034) y Carrusel S3 (ADR 0035):**
      Crear colecciones `municipal-secretariats` y `news-articles` en CMS, contratos en
      `libs/contracts`, `POST /api/cms/revalidate`, `/[locale]/prensa/[slug]` y transición GPU
      `translateX` con portadas `media-vault`.
- [ ] **TanStack Query (`ADR 0026`):** Declarar `@tanstack/react-query` en `apps/floripa-dignidade`,
      habilitar _pre-fetching_ en el Observatorio y cola física de mutaciones offline conectada a
      `useGlobalStateStore` (`session` / `preferences` / `sync`).
- [ ] **Migración Gradual de `13` Silos `i18n/` (`ADR 0030`):** Convertir los `13` silos aún en
      `LEGACY_FLAT_FILE` (`apps/.../newsletter/welcome`, `apps/.../observatorio` y librerías
      restantes) al formato canónico `i18n/<locale>/<namespace>.json` manteniendo
      `isFailFastOnParityViolationBoolean: true`.
- [ ] **Cobertura QA Mirror (`tests/`):** Ampliar especificaciones `.spec.ts` en `tests/` para
      cubrir los `27+` workspaces restantes (`contracts`, `routing`, `identity`, `newsletter`,
      `ui-foundry`, `tools`, gateways API, drivers IA) hacia el umbral del `80%` en
      `tests/jest.config.ts`.

---

## 5. Protocolo de Verificación Terminal (`pnpm`)

```bash
pnpm purge:emissions:ci
pnpm audit:workspace
pnpm format:check
pnpm weaver:build
pnpm audit:infrastructure
pnpm db:audit:connection
pnpm db:audit:resources
pnpm preflight
pnpm build:portal
pnpm build:cms
```

---

## 6. Mejoras Futuras e Implementación Gradual

1. **Verificación Quirúrgica de los Ítems `[VERIFICAR_EN_CODIGO]` de Fase 3 (Corto Plazo):** Antes
   de intervenir los archivos de `ui-foundry`, `interaction-engine`, `messaging-engine`,
   `reputation-engine`, `territorial-engine`, `adversarial-simulation-engine` y
   `impact-analytics-engine`, inspeccionarlos en lotes focalizados vía `_granular-snapshoots` para
   confirmar cuáles ya cumplen `TelemetrySignalSchema` y cuáles requieren actualización.
2. **Runbook Operativo y Endurecimiento Gradual (Corto/Mediano Plazo):** Incorporar
   `Content-Security-Policy-Report-Only` en `GlobalSecurityHeaders.json` antes de pasar a _Enforce_,
   formalizar política de retención/purga de `public.system_telemetry_logs` y documentar
   procedimiento de rotación de secretos (`PAYLOAD_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`,
   `WHATSAPP_APP_SECRET`).
