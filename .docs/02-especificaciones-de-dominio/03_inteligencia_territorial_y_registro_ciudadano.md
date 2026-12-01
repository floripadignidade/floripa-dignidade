# 03. INTELIGENCIA TERRITORIAL, REGISTRO CIUDADANO Y MÓDULOS DE DOMINIO

**Código:** OEDP-V18.1 / FD-DOM-03  
**Estado de Verificación:** AUDITADO CONTRA CÓDIGO REAL  
**Ámbito de Aplicación:** `@floripa-dignidade/territorial-engine`,
`@floripa-dignidade/impact-analytics-engine`, `@floripa-dignidade/whatsapp-communication-service`,
`@floripa-dignidade/interaction-engine`, `@floripa-dignidade/messaging-engine`,
`@floripa-dignidade/newsletter`, `@floripa-dignidade/social-media`, `apps/floripa-dignidade`
(`/[locale]/denuncia`, `/api/newsletter/*`, `/api/whatsapp/webhook`, `/api/analytics/events`,
`/api/telemetry/ingest`), `database/*.sql`  
**Normas de Referencia:** ISO/IEC 11179 (Nomenclatura Técnica), ISO/IEC 25010 (Confiabilidad,
Modularidad y Exactitud), ISO/IEC 27001 / 27701 y LGPD (Lei 13.709/2018), ISO 20488 (Integridad en
Sistemas de Reputación), W3C WCAG 2.2.  
**Última Evidencia Auditada:** `2026-11-22` (`apps/floripa-dignidade/src/app/[locale]/denuncia/*`
[10 archivos], `apps/floripa-dignidade/src/app/api/{newsletter,whatsapp}/*` [18],
`apps/floripa-dignidade/src/app/api/{analytics/events,telemetry/ingest}/*` [11],
`libs/engines/impact-analytics-engine/src/*` [31], `libs/modules/territorial-engine/src/*` [16],
`libs/modules/whatsapp/communication-service/src/*` [20], `libs/modules/interaction-engine/src/*`
[12], `libs/modules/messaging-engine/src/*` [52], `libs/modules/newsletter/src/*` [22],
`libs/modules/social-media/src/*` [2], `database/*.sql` [3])

---

## 1. Propósito Arquitectónico y Alcance

Este estándar consolida la arquitectura territorial independiente de proveedores comerciales
(_Non-Google Strategy_ sobre datos abiertos del IBGE), el modelo evolutivo de ficha única ciudadana
y multi-tenancy institucional, y el inventario verificado en código de los módulos transversales de
dominio, motores analíticos y gateways Serverless del ecosistema **Floripa Dignidade**.

Se purgan las metáforas heredadas de versiones previas (como `Motor de Localización Soberano`),
separando explícitamente los flujos operativos conectados a Supabase (`[IMPLEMENTADO]`) de las
capacidades aún parciales (`[PARCIAL]`) o proyectadas (`[PROYECTADO]`).

---

## 2. Mapa Real de Implementación (Estado Verificado)

### 2.1. Inteligencia Territorial, Identidad y Multi-Tenancy

- `[IMPLEMENTADO]` **Sincronización IBGE de Distritos (`@floripa-dignidade/territorial-engine`, `16`
  archivos en `src/`, `scope:modules`, `type:logic`, `platform:isomorphic`):**
  - `SyncFlorianopolisTerritorialData`: consulta
    `https://servicodados.ibge.gov.br/api/v1/localidades/municipios/4205407/distritos`
    (`FetchIbgeDistricts`, timeout `15_000 ms`), aplica normalización toponímica NFD ASCII
    mayúsculas (`SanitizeTerritoryName`), procesa lotes con resiliencia _Process-or-Skip_
    (`ProcessTerritorialBatch` $\rightarrow$ `MapIbgeToTerritorialEntity` $\rightarrow$
    `AssembleTerritorialEntity`) y persiste en `public.territorial_master_data`
    (`PersistTerritorialEntitiesToCloud` $\rightarrow$ `ExecuteTerritorialUpsertAction`, timeout
    `10_000 ms`).
- `[IMPLEMENTADO]` **Base Multi-Tenant e Identidad Relacional (`database/` + CMS):**
  - Tablas provisionadas en `database/00_` y `02_`: `citizen_identities_ledger`,
    `territorial_master_data`, `communication_groups_ledger`, `group_memberships_ledger` y
    `organizations` (CMS `OrganizationsCollection` con aislamiento multi-tenant por
    `organizationIdentifier`).
- `[PROYECTADO]` **Inteligencia Geográfica Extendida y Ficha Ciudadana 360°:**
  - No existen aún sincronizadores de malla de sectores censitarios (_Malha de Setores
    Censitários_), validación/autocompletado abierto de códigos postales (`CEP`), cálculo de
    centroides (`geographicCentroidMetadata`) ni hashes de registro
    (`contentIntegrityHashFingerprint`).
  - La vista unificada 360° de interacciones ciudadanas y el aislamiento multi-tenant operativo
    dentro del Portal Ciudadano permanecen planificados sobre las tablas base ya creadas.

### 2.2. Inventario de Motores Analíticos, Módulos de Dominio y Gateways API

- `[IMPLEMENTADO]` **Analítica Bayesiana y Mapas de Calor
  (`@floripa-dignidade/impact-analytics-engine`, `31` archivos en `src/`, `scope:engines`,
  `type:logic`, `platform:isomorphic`):**
  - `GenerateImpactAnalyticsReport`: ejecuta promedio bayesiano (`C = 10`, `m = 0.5`; peso `0.1`
    anónimo vs `1.0` identificado) y clustering por barrio (`AggregateTerritorialSentiment`).
  - Implementa internamente `LinkPmfExpenditureToSocialImpact` y `DetectSocialAnomaly`, pero sin
    persistencia directa en Supabase.
- `[IMPLEMENTADO]` **Canal de Denuncia y Gateway WhatsApp (`/[locale]/denuncia` +
  `/api/whatsapp/webhook` + `@floripa-dignidade/whatsapp-communication-service`):**
  - `/[locale]/denuncia`: presenta salvaguardas LGPD (`DenunciaPrivacyShieldCard`), protocolos de
    preservación (`DenunciaChannelsGrid`) y aviso de despliegue (`roadmapNotice`).
  - `GET/POST /api/whatsapp/webhook` (Node.js) + `whatsapp/communication-service` (`20` archivos):
    autentica firma `X-Hub-Signature-256` en tiempo constante vía Web Crypto
    (`ValidateMetaSignature`) y realiza triaje concurrente (`Promise.allSettled`) en `5` subsistemas
    (`ClassifyWhatsAppMessagePayload`) y estados de entrega (`UpdateMessageTraceStatus`).
- `[IMPLEMENTADO]` **Reacciones Cívicas (`@floripa-dignidade/interaction-engine`, `12` archivos en
  `src/`, `scope:modules`, `type:logic`, `platform:isomorphic`):**
  - `ProcessPublicReactionTransaction` (ponderación `0.1` anónimo vs `1.0 + trustWeight`
    identificado), `ExecutePublicReactionFlow` y hook `'use client'` `usePublicReaction` (UI
    optimista con rollback).
- `[IMPLEMENTADO]` **Mensajería, Notificaciones, Presencia y Gobernanza Grupal
  (`@floripa-dignidade/messaging-engine`, `52` archivos en `src/`, `scope:modules`, `type:logic`,
  `platform:isomorphic`):**
  - Cubre `system_notifications_ledger` (`DispatchSystemNotification`, `MarkNotificationAsRead`,
    `GetUnreadNotificationsCount`), `direct_messages_ledger` (`SendDirectMessage`,
    `ArchiveMessageThread`, `GetUnifiedCitizenInbox`), `user_presence_ledger` (`UpdateUserPresence`
    con `Prefer` en `headers`), `communication_groups_ledger` (`CreateCommunicationGroup`) y
    `group_memberships_ledger` (`ManageGroupMembership` con `ValidateEnvironmentContract`,
    `DelegateVotingAuthority`), alineados con `BuildInboxQueryFilters` (`dispatched_at.desc`).
- `[IMPLEMENTADO]` **Suscripción Double Opt-In (`/api/newsletter/*` +
  `@floripa-dignidade/newsletter`, `22` archivos en `src/`):**
  - `POST /api/newsletter/subscribe` $\rightarrow$ `ProcessNewsletterSubscriptionRequest`
    (`PENDING_VERIFICATION` en `newsletter_subscribers` + correo HTML vía
    `@floripa-dignidade/resend-provider`) y `GET /api/newsletter/confirm` $\rightarrow$
    `ActivateCloudSubscription` (`ACTIVE` + redirección localizada).
- `[IMPLEMENTADO]` **Gateways Edge de Observabilidad Cliente (`/api/analytics/events` y
  `/api/telemetry/ingest`):**
  - Endpoints Edge con cuotas anti-DoS (`16 KiB` / `64 KiB`), hash SHA-256 de identidad y redacción
    recursiva PII sobre `public.system_telemetry_logs`.
- `[PARCIAL]` **Redes Sociales (`@floripa-dignidade/social-media`, `2` archivos en `src/`):**
  - Contiene únicamente `SOCIAL_MEDIA_PLATFORMS` (`FACEBOOK`, `INSTAGRAM`, `THREADS`), con carpetas
    `facebook/`, `instagram/`, `threads/` vacías y sin adaptadores de publicación ni tablas SQL.

---

## 3. Reglas de Inviolabilidad, Contratos y Límites Modulares

1. **Independencia Territorial y Normalización Toponímica:**
   - Los códigos administrativos territoriales se tipan nominalmente con
     `TerritorialTechnicalIdentifierSchema` (`Brand`) y las toponimias pasan por normalización NFD
     ASCII mayúsculas (`SanitizeTerritoryName`).
2. **Aislamiento Multi-Tenant y Privacidad LGPD:**
   - Todo registro compartido entre entidades se segrega mediante `organizationIdentifier`.
   - Ningún teléfono E.164, correo ni dato personal en denuncias o mensajería debe registrarse en
     claro en telemetría o logs operativos.
3. **Verificación Criptográfica e Idempotencia de Red:**
   - Webhooks externos (`Meta WhatsApp`) exigen verificación HMAC-SHA256 sobre bytes/cuerpo crudo
     antes del parseo JSON, y todo procesamiento por lotes emplea aislamiento de fallos
     (`Promise.allSettled` / _Process-or-Skip_).
4. **Fronteras Cliente vs Servidor y Límites Nx (`eslint.config.mjs`):**
   - Hooks `'use client'` (`usePublicReaction`, `usePresenceTransmissionConnector`) jamás deben
     invocar funciones que consuman `SUPABASE_SERVICE_ROLE_KEY` ni `ValidateEnvironmentContract()`
     en navegador; toda mutación autenticada debe cruzar por un Route Handler o Server Action.
   - Los módulos (`scope:modules`) consumen `contracts`, `core`, `shared` y `engines`, nunca
     `apps/*`.

---

## 4. Brechas Detectadas entre Código y Estándar (Deuda Activa)

1. **`[BRECHA_DETECTADA]` Brechas en `territorial-engine` y `/[locale]/denuncia`:**
   - `ExecuteTerritorialUpsertAction.ts` envía `Prefer: resolution=merge-duplicates` sin
     `?on_conflict=ibge_id`; `PersistTerritorialEntitiesToCloud.ts` (`155`) usa
     `@deprecated ValidateEnvironmentAduana()`; existe doble reporte `ReportForensicException` entre
     átomos (`FetchIbgeDistricts` `154` / `PersistTerritorialEntitiesToCloud`) y
     `SyncFlorianopolisTerritorialData` (`157`); `TerritorialEntitySchema` conserva
     `lastSovereignSyncTimestampISO` `[DEUDA_NOMENCLATURA_PARA_PURGA]`; falta `README.md`; persiste
     el directorio vacío `libs/engines/territorial/`; y `TerritorialEngineI18nSchema` omite
     `.readonly()` en subobjetos.
   - En `/[locale]/denuncia`: el formulario cifrado directo y carga S3 aún no están implementados
     (`roadmapNotice`), `denuncia/i18n/` no figura en
     `reports/internationalization-audit-report.json`, `LoadDenunciaPageDictionary.ts` (`199`) y
     `page.tsx` (`176`) superan `150` líneas, y `DenunciaChannelsGrid.tsx` duplica
     `resolveLocalizedPathnameLiteral`.
2. **`[BRECHA_DETECTADA]` Bug de Consenso Invertido y Visibilidad en `impact-analytics-engine`:**
   - `AggregateTerritorialSentiment.ts` (`239` líneas) calcula `1 - Math.abs(score - 0.5) * 2`,
     invirtiendo exactamente la definición de `CalculateCommunityConsensus.ts`
     (`Math.abs(score - 0.5) * 2`).
   - `impact-analytics-engine/src/index.ts` omite exportar `AggregateBayesianImpactMetrics` (`181`),
     `LinkPmfExpenditureToSocialImpact` (`204`), `DetectSocialAnomaly` (`211`) y los esquemas
     `EvaluationInputSchema`, `ExpenditureInputSchema`, `SocialEfficiencyReportSchema` y
     `SocialAnomalyVerdictSchema`.
   - `IdentifyTerritorialAprovalScore.ts` (typo `Aproval`) compara `targetTerritoryIdentifier`
     (código IBGE) contra `territoryIdentifierLiteral` (nombre normalizado en mayúsculas);
     `DetectSpendingAnomaly` (`100k / 0.3`) y `DetectSocialAnomaly` (`150k / 0.35`) usan umbrales
     distintos; `MapEvaluationAuthorityWeight.ts` mantiene pesos fijos (`0.1`/`1.0`); y persisten
     `BAYES_ZENITH_V1.3_FLORIPA`, `MULTIDIMENSIONAL_SWARM_V1`, `Neural Sentinel`
     `[DEUDA_NOMENCLATURA_PARA_PURGA]`.
3. **`[BRECHA_DETECTADA]` Privacidad Telefónica, Persistencia y Timing-Safe en `whatsapp` y Gateways
   API:**
   - `HandleIndividualWhatsAppMessage.ts` y `UpdateMessageTraceStatus.ts` aplican
     `MaskCitizenIdentity(..., 'BRAZILIAN_DOCUMENT')` sobre números E.164, dejando sin uso
     `MaskSensitivePhoneIdentifier.ts`; `ProcessWhatsAppChangeValue.ts` descarta silenciosamente
     estados inválidos; no existe descarga de multimedia desde Meta Graph API hacia
     `PersistMultimediaEvidence` ni persistencia en BD; persiste el stub
     `whatsapp-communication-service.ts`; y `4` archivos superan `150` líneas (`173..224`).
   - En APIs: `ValidateWhatsAppHandshake.ts` usa `===` en vez de `timingSafeEqual`;
     `/api/analytics/events` y `/api/telemetry/ingest` escriben en `system_telemetry_logs` sin Rate
     Limiting ni verificación `Origin`/`Referer`.
4. **`[BRECHA_DETECTADA]` Rotura de Estado Cliente en `interaction-engine`:**
   - `usePublicReaction.ts` (`178` líneas) pasa `calculatedImpactWeightNumeric` (`>= 1.1` para
     usuarios identificados) a `CacheImpactIndicatorAction` de `shared-state-store`, violando
     `[0..1]` de `ImpactCacheStateSchema` y provocando reseteo de rehidratación.
   - Modo offline incrementa solo el contador sin guardar payload; `ExecutePublicReactionFlow.ts`
     (`216`) exige `.url()` rechazando rutas relativas `/api/...` y duplica
     `ReportForensicException` en `ValidationException`; `TransmitPublicReactionToCloud.ts` carece
     de timeout y correlación; `BuildPublicReactionPayload.ts` fija `'FLORIANÓPOLIS_GLOBAL'`; y
     persisten nombres `*Sovereign*` / `búnker` `[DEUDA_NOMENCLATURA_PARA_PURGA]`.
5. **`[BRECHA_DETECTADA]` Frontera Rota, RBAC Incompatible y Duplicación en `messaging-engine`:**
   - **Frontera cliente/servidor rota:** `usePresenceTransmissionConnector.ts` (`152`,
     `'use client'`) llama `ExecutePresenceSyncTransaction.ts` (`159`) $\rightarrow$
     `ValidateEnvironmentAduana()` (`SUPABASE_SERVICE_ROLE_KEY`).
   - **RBAC incompatible y delegación sin verificación:** `ValidateGroupCreationAuthority.ts` exige
     `['ROOT', 'ADMINISTRATOR', 'COORDINATOR', 'SOCIAL_WORKER_LEAD']` en vez de
     `IDENTITY_ACCESS_ROLES_COLLECTION`; `DelegateVotingAuthority.ts` (`181`) acepta cualquier
     string `>= 4` chars sin validación criptográfica ni UUID.
   - **Inconsistencias de persistencia, masking y duplicación:** `ManageGroupMembership.ts` (`212`)
     y `PersistMembershipTransition.ts` (`266`) omiten `?on_conflict=citizen_id,group_id` en la URL
     PostgREST; `DispatchPushNotification.ts` (`217`) y `SendDirectMessage.ts` (`202`) enmascaran
     UUIDs con `'CITIZEN_NAME'`; la Edge Function `deliver-push-signal` no existe; coexisten
     duplicados `CalculatePresenceSovereignSignature.ts` vs `CalculatePresenceStateSignature.ts`,
     `DetermineDevicePlatform.ts` vs `IdentifyHardwarePlatform.ts` y `ManageSovereignMembership.ts`
     vs `ManageGroupMembership.ts`; `7` fetch helpers carecen de `AbortSignal.timeout`; persiste
     `'Mensagem Direta'` fijo en `MapToUnifiedCommunicationEvent.ts`; y `15+` archivos superan `150`
     líneas o usan `@deprecated` / `*Sovereign*` `[DEUDA_NOMENCLATURA_PARA_PURGA]`.
6. **`[BRECHA_DETECTADA]` Confirmación de Correo, Reintentos y Frontera en `newsletter` y
   `social-media`:**
   - **`newsletter`:** `GenerateDoubleOptInEmailHtml.ts` no incluye enlace clicable hacia
     `/api/newsletter/confirm?token=...`; `InsertPendingSubscriberRecord.ts` no maneja conflictos
     `409` / reintentos cuando el correo sigue en `PENDING_VERIFICATION`; canales `WHATSAPP_MESSAGE`
     y `SHORT_MESSAGE_SERVICE` sin implementar; paquete `platform:isomorphic` acopla
     `resend-provider` (`platform:node`); `NewsletterSubscription.schema.ts` no se usa;
     `ConfirmNewsletterSubscription` `@deprecated`; `4` archivos superan `150` líneas (`153..224`);
     y los JSON i18n + `index.ts` conservan `'verificación soberana'` / `'Zenith'` / `'Búnker'`
     `[DEUDA_NOMENCLATURA_PARA_PURGA]`.
   - **`social-media`:** Permanece como stub sin `zod`, sin adaptadores (`facebook/`, `instagram/`,
     `threads/` vacíos), sin tabla SQL conectada y con `tsconfig.lib.json` desalineado.

---

## 5. Protocolo de Verificación Terminal (`pnpm`)

```bash
pnpm exec nx run-many -t lint typecheck --projects=@floripa-dignidade/impact-analytics-engine,@floripa-dignidade/territorial-engine,@floripa-dignidade/whatsapp-communication-service,@floripa-dignidade/interaction-engine,@floripa-dignidade/messaging-engine,@floripa-dignidade/newsletter,@floripa-dignidade/social-media,@floripa-dignidade/floripa-dignidade --parallel=1
pnpm weaver:build
pnpm format:check
pnpm test:unit
```

---

## 6. Mejoras Futuras e Implementación Gradual

1. **Correcciones Críticas de Contratos e Integraciones Activas (Corto Plazo):**
   - En `newsletter`: añadir enlace clicable a `/api/newsletter/confirm?token=...&locale=...` en
     `GenerateDoubleOptInEmailHtml.ts`, implementar manejo idempotente de reintentos en
     `InsertPendingSubscriberRecord.ts` para `PENDING_VERIFICATION` y depurar
     `'verificación soberana'`.
   - En `whatsapp` y webhook: usar `MaskSensitivePhoneIdentifier.ts` en
     `HandleIndividualWhatsAppMessage` / `UpdateMessageTraceStatus`, reportar estados inválidos en
     `ProcessWhatsAppChangeValue`, y reemplazar `===` por `timingSafeEqual` en
     `ValidateWhatsAppHandshake.ts`.
   - En `impact-analytics-engine` e `interaction-engine`: unificar `AggregateTerritorialSentiment`
     con `CalculateCommunityConsensus`, exportar las funciones y esquemas faltantes en
     `impact-analytics-engine/src/index.ts`, normalizar el rango `[0..1]` en `usePublicReaction`
     (aceptando rutas `/api/...` y añadiendo timeout/correlación en
     `TransmitPublicReactionToCloud`).
2. **Saneamiento de `messaging-engine` y `territorial-engine` (Corto/Mediano Plazo):**
   - Desacoplar `usePresenceTransmissionConnector.ts` mediante un endpoint `/api/presence/sync` (sin
     tocar `ValidateEnvironmentAduana()` en cliente), alinear `ValidateGroupCreationAuthority` con
     `IDENTITY_ACCESS_ROLES_COLLECTION`, añadir `?on_conflict=citizen_id,group_id` en
     `PersistMembershipTransition.ts` y `?on_conflict=ibge_id` en
     `ExecuteTerritorialUpsertAction.ts`, añadir `AbortSignal.timeout` en los fetchers restantes,
     retirar duplicados (`CalculatePresenceSovereignSignature`, `DetermineDevicePlatform`,
     `ManageSovereignMembership`) y purgar `libs/engines/territorial/`.
3. **Endurecimiento de Gateways Públicos y Expansión Territorial / Ficha 360° (Largo Plazo):**
   - Incorporar Rate Limiting y verificación `Origin`/`Referer` en `/api/analytics/events` y
     `/api/telemetry/ingest`, desplegar el formulario cifrado de `/[locale]/denuncia` con descarga
     multimedia hacia `media-vault`, implementar la Edge Function `deliver-push-signal`, e
     incorporar malla censitaria IBGE, validación CEP, Ficha Ciudadana 360° y adaptadores
     `social-media`.
