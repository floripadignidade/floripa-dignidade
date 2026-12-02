# 04. CHECKLIST MAESTRO DE CREACIÓN, ACTUALIZACIÓN, REFACTORIZACIÓN Y PURGA (OEDP-V18.1)

**Código:** FD-DOC-TODO-04 / OEDP-V18.1  
**Estado:** CIERRE FINAL DE OLA 6 Y PRE-VUELO CLOUD — OLAS 1 A 5 COMPLETADAS (`100%`)  
**Ubicación Física Canónica:** `.docs/TODO-DOCS.md`  
**Ámbito de Aplicación:** Todo el ecosistema `floripa-dignidade` (`.docs/`, `.docs-projects/`,
`database/`, `libs/`, `apps/`, `tests/`, `scripts/`, `.github/`, `.husky/`)  
**Raíz Oficial del Monorepo:**
`C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade`  
**Herramienta Oficial de Captura:**
`C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\_granular-snapshoots`
(`pnpm run granular`)  
**Normas de Referencia:** ISO/IEC/IEEE 42010, ISO/IEC 11179, ISO/IEC 25010, ISO/IEC 27001 / 27701,
LGPD (Lei 13.709/2018), RFC 6265bis, RFC 9110, BCP 47 (RFC 5646), W3C WCAG 2.2 AAA.  
**Última Auditoría de Consistencia:** `2026-12-01` _(Reconciliado contra snapshots granulares y
salida real de `pnpm preflight`: Fases Documentales 0–6 al 100%, Olas 1–5 al 100%, `audit:workspace`
33/33, `format:check` verde, `weaver:build` 30 módulos, `lint` 33/33 verde y `typecheck` 30/33 con
últimos 3 fixes entregados para `LanguageSwitcher.tsx`, `ObservatoryFallbackDictionaries.ts` y
`LexicalRichTextEditor.ts`)_.

---

## REGLAS CONSTITUCIONALES DE OPERACIÓN E INVARIANTES DE CONTINUIDAD

1. **Pirámide Inmutable de Precedencia Técnica:**
   - **Nivel 1:** Código fuente ejecutable y esquemas SQL en snapshot granular activo (`src/**`,
     `database/*.sql`, `project.json`, `package.json`, `tsconfig*.json`).
   - **Nivel 2:** Estándares canónicos vigentes en `.docs/` (`00-` a `03-`).
   - **Nivel 3:** Protocolos operativos (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02` y directivas de
     gobernanza).
   - **Nivel 4:** Memoria conceptual reconciliada en `.docs-projects/` (`INDEX-ECOSYSTEM.md`,
     `CONTEXT-*.md` y notas en `updates/`).
   - **Nivel 5 (Sin Autoridad / Descartado):** Archivos en cuarentena
     (`.docs/99-archivo-legado-para-purga/`) y carpeta heredada eliminada `_docs/`.
2. **Pacing Serial Inviolable (1 Aparato = 1 Turno):** Prohibido intervenir múltiples componentes,
   contratos o archivos lógicos en paralelo sin inspección previa. Toda entrega debe ser 100%
   íntegra, sin elisiones (`// ... resto del código ...`).
3. **Precondición de Evidencia Física (Cero Asunciones):** Antes de modificar cualquier archivo, la
   IA debe solicitar y recibir su snapshot granular físico vigente vía
   `_granular-snapshoots/targets-list.txt` (`pnpm run granular`).
4. **Doctrina _Source-First_ (`ADR 0003` / `ADR 0018`):** Compilación y verificación directa desde
   fuentes TypeScript (`noEmit: true`, `composite: false`, `declaration: false`,
   `verbatimModuleSyntax: true`, prohibido `baseUrl` en cualquier `tsconfig*.json` y rutas relativas
   limpias sin extensión sintética `.js` o `.ts`).
5. **Nomenclatura Técnica ISO/IEC 11179 & Purga Léxica:** Cero abreviaturas (`req`, `res`, `err`,
   `btn`, `msg`, `qty`, `ctx`, `nav`, `auth`). Cero metáforas informales (`Zenith`, `Sovereign`,
   `Bunker`, `Aduana`, `Lego`, `Neural Sentinel`, `Swarm`, `Blood Flow`, `God Tier`, `Handshake`).
   Reemplazar obligatoriamente por prosa de ingeniería (`Standard`, `Core/Enterprise/Primary`,
   `Module/Library`, `Validator/Guard`, `Atomic`, `HealthMonitor/AnalysisEngine`, `EventStream`,
   `Orchestrated`, `Global/Root`, `Verification/Sync`).
6. **Filtro Anti-Sobreingeniería:** Prohibido crear capas abstractas, factorías o sub-paquetes sin
   consumidores reales verificados; perfeccionar los átomos existentes con complejidad `<= 5`
   (límite ESLint `10`) y objetivo `<= 150` líneas.
7. **Regla de Marcas Temporales en Memoria Conceptual:** Toda nueva nota incremental emitida en
   `.docs-projects/<workspace>/updates/` debe titularse con fecha y hora local `America/Sao_Paulo`
   sin dos puntos: `updates/YYYY-MM-DD_HH-mm_<tema>.md`.

---

## TABLERO DE CONTROL MAESTRO DE FASES Y OLAS

```text
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ ESTADO GENERAL DE AVANCE DEL MONOREPO FLORIPA DIGNIDADE (2026-12-01)                   │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ [x] FASE 0: Cimientos y Tableros Maestros (5/5 completadas)                            │
│ [x] FASE 1: Prompts Granulares de Auditoría (7/7 completadas)                          │
│ [x] FASE 2: Gobernanza y Calidad Documental (4/4 completadas)                          │
│ [x] FASE 3: Arquitectura Técnica Transversal (8/8 completadas)                         │
│ [x] FASE 4: Especificaciones Funcionales de Dominio (3/3 completadas)                  │
│ [x] FASE 5: Estrategia Institucional, Backlogs y Registro Histórico (8/8 completadas) │
│ [x] FASE 6: Reconciliación 34/34 de .docs-projects/ y tests/ (2/2 completadas)        │
│ [ ] FASE 7: Purga Física de Cuarentena (1/27 ejecutado; 26 en .docs/99-* pendientes)   │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ REFACTORIZACIÓN TÉCNICA Y NIVELACIÓN DEL CÓDIGO FUENTE (PLAN RELOJ SUIZO)              │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ [x] OLA 1: Cimientos y Contratos SSOT (@floripa-dignidade/contracts) - 7/7 (100%)      │
│ [x] NIVELACIÓN PRE-OLA 2: Desbloqueo Integral de Build y Typecheck - 8/8 (100%)        │
│ [x] OLA 2: Núcleo Transversal (libs/core/ - 6 Paquetes) - 45/45 APARATOS (100%)        │
│ [x] OLA 3: Componentes y Utilidades Compartidas (libs/shared/ - 5 Paquetes) - 20/20    │
│ [x] OLA 4: Motores Algorítmicos y de Inferencia (libs/engines/ - 8 Paquetes) - 8/8     │
│ [x] OLA 5: Módulos de Dominio Cívico y Territorial (libs/modules/ - 8 Paquetes) - 8/8  │
│     ├── [x] 5.1. @floripa-dignidade/identity (100% cerrado + spec)                     │
│     ├── [x] 5.2. @floripa-dignidade/interaction-engine (100% cerrado + spec)           │
│     ├── [x] 5.3. @floripa-dignidade/messaging-engine (100% cerrado + spec)             │
│     ├── [x] 5.4. @floripa-dignidade/reputation-engine (100% cerrado + spec)            │
│     ├── [x] 5.5. @floripa-dignidade/territorial-engine (100% cerrado + spec)           │
│     ├── [x] 5.6. @floripa-dignidade/newsletter (100% cerrado + spec)                   │
│     ├── [x] 5.7. @floripa-dignidade/whatsapp-communication-service (100% + spec)       │
│     └── [x] 5.8. @floripa-dignidade/social-media (100% cerrado)                        │
│ [►] OLA 6: Aplicaciones, Gateways Edge, QA-Mirror y Raíz (Cierre Final en Curso)       │
│     ├── [►] 6.1. apps/floripa-dignidade (lint 100%; cerrar typecheck + verificar UX)   │
│     ├── [►] 6.2. apps/content-manager-system (lint 100%; guardar LexicalRichTextEditor)│
│     ├── [►] 6.3. tests/ (@floripa-dignidade/qa-mirror: lint+ts ok; borrar spec dupl.) │
│     └── [►] 6.4. Gobernanza Raíz, Herramientas y Fase 7 (en cierre final)              │
│ [ ] PRE-VUELO CLOUD & PERSISTENCIA (Preflight 100%, Supabase 21 tablas, Vercel Deploy) │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## SECCIÓN I: NIVELACIÓN DOCUMENTAL Y GOBERNANZA (`.docs/` y `.docs-projects/`)

### FASE 0: CIMIENTOS Y ARCHIVOS RESTAURADOS (COMPLETADA — 5/5)

- [x] `0.1.` `.docs/05-prompts-actualizacion-ia/00_prompt_maestro_auditoria_documental.md`
- [x] `0.2.`
      `.docs/01-arquitectura-tecnica/nucleo-monorepo/02_arquitectura_contexto_granular_y_consolidacion.md`
- [x] `0.3.` `.docs/04-registro-historico/session-ledger.jsonl`
- [x] `0.4.` `.docs/04-registro-historico/BITACORA_HIDRATACION.md`
- [x] `0.5.` `.docs/TODO-DOCS.md` (reparados fences Markdown y sincronizado a `2026-12-01`)

### FASE 1: PROMPTS GRANULARES DE AUDITORÍA (`.docs/05-prompts-actualizacion-ia/`) (COMPLETADA — 7/7)

- [x] `1.1.` `01_prompt_actualizar_gobernanza_y_calidad.md`
- [x] `1.2.` `02_prompt_actualizar_nucleo_monorepo_y_contexto.md`
- [x] `1.3.` `03_prompt_actualizar_infraestructura_telemetria_y_persistencia.md`
- [x] `1.4.` `04_prompt_actualizar_seguridad_autenticacion_y_cookies.md`
- [x] `1.5.` `05_prompt_actualizar_frontend_i18n_branding_y_seo.md`
- [x] `1.6.` `06_prompt_actualizar_dominio_editorial_transparencia_y_territorial.md`
- [x] `1.7.` `07_prompt_actualizar_estrategia_backlogs_y_bitacora.md`

### FASE 2: GOBERNANZA, CO-CREACIÓN IA Y CALIDAD DE ENTREGAS (`.docs/00-gobernanza-y-calidad/`) (COMPLETADA — 4/4)

- [x] `2.1.` `00_directiva_maestra_gobernanza_documental.md`
- [x] `2.2.` `01_manual_co_creacion_y_prompt_operativo_ia.md`
- [x] `2.3.` `02_estandar_calidad_entregas_y_auditoria_git.md`
- [x] `2.4.` `03_estandar_nomenclatura_iso_atomicidad_y_contratos_zod.md`

### FASE 3: ARQUITECTURA TÉCNICA TRANSVERSAL (`.docs/01-arquitectura-tecnica/`) (COMPLETADA — 8/8)

- [x] `3.1.1.` `nucleo-monorepo/01_arquitectura_monorepo_source_first_y_limites_nx.md`
- [x] `3.1.2.` `nucleo-monorepo/02_arquitectura_contexto_granular_y_consolidacion.md`
- [x] `3.2.1.`
      `infraestructura-y-observabilidad/01_observabilidad_telemetria_e_infraestructura_cloud.md`
- [x] `3.2.2.`
      `infraestructura-y-observabilidad/02_persistencia_cliente_y_sincronizacion_tanstack.md`
- [x] `3.3.1.` `seguridad-y-acceso/01_autenticacion_sesiones_y_gobernanza_cms.md`
- [x] `3.3.2.` `seguridad-y-acceso/02_aislamiento_cookies_y_dominios_seguridad.md`
- [x] `3.4.1.`
      `frontend-e-internacionalizacion/01_internacionalizacion_universal_y_compilador_weaver.md`
- [x] `3.4.2.`
      `frontend-e-internacionalizacion/02_identidad_visual_activos_publicos_responsivo_y_seo.md`

### FASE 4: ESPECIFICACIONES FUNCIONALES Y DE DOMINIO (`.docs/02-especificaciones-de-dominio/`) (COMPLETADA — 3/3)

- [x] `4.1.` `01_arquitectura_editorial_blog_cms_y_portal.md`
- [x] `4.2.` `02_periodico_transparencia_secretarias_y_carrusel_hero.md`
- [x] `4.3.` `03_inteligencia_territorial_y_registro_ciudadano.md`

### FASE 5: ESTRATEGIA INSTITUCIONAL, BACKLOGS Y REGISTRO HISTÓRICO (COMPLETADA — 8/8)

- [x] `5.1.1.` `institucional/01_evolucion_institucional_osc_mrosc.md`
- [x] `5.1.2.` `institucional/02_requerimientos_tecnicos_y_financiamiento.md`
- [x] `5.1.3.` `institucional/03_integracion_oidc_gov_br.md`
- [x] `5.2.1.` `backlogs-y-evolucion/01_backlog_operativo_pre_vuelo.md`
- [x] `5.2.2.` `backlogs-y-evolucion/02_plan_provisionamiento_base_de_datos_supabase.md`
- [x] `5.2.3.` `backlogs-y-evolucion/03_mejoras_evolutivas_futuras.md`
- [x] `5.3.1.` `04-registro-historico/BITACORA.md`
- [x] `5.3.2.` Cierre y migración coordinada de Bitácora de Hidratación +
      `CONTINUIDAD_NUEVO_HILO_FASE_6.md`

### FASE 6: RECONCILIACIÓN DE MEMORIA CONCEPTUAL Y QA (COMPLETADA — 2/2)

- [x] `6.1.` Reconciliación `34/34` de `.docs-projects/` (`INDEX-ECOSYSTEM.md` + `CONTEXT-*.md` +
      `updates/`, incluyendo reparación de fences en `CONTEXT-reputation-engine.md` y
      `CONTEXT-social-media.md`).
- [x] `6.2.` Auditoría y consolidación base de `tests/` (`@floripa-dignidade/qa-mirror`).

### FASE 7: PURGA CONTROLADA DE CUARENTENA (HABILITADA — 1/27 EJECUTADO)

- [x] `7.27.` Carpeta raíz heredada `_docs/` (`43` archivos) retirada físicamente del árbol.
- [ ] `7.1.` Eliminar `.docs/99-archivo-legado-para-purga/notas-obsoletas/_NOTAS.MD`
- [ ] `7.2.` Eliminar
      `.docs/99-archivo-legado-para-purga/manifestos-deprecados/_manifiesto-de-resolucion-y-simplificacion.md`
- [ ] `7.3.` Eliminar
      `.docs/99-archivo-legado-para-purga/manifestos-deprecados/modern-typescript-resolution-standard.md`
- [ ] `7.4.` Eliminar
      `.docs/99-archivo-legado-para-purga/manifestos-deprecados/module-boundaries.md`
- [ ] `7.5.` Eliminar
      `.docs/99-archivo-legado-para-purga/manifestos-deprecados/zenith-architecture-standard.md`
- [ ] `7.6.` Eliminar `.docs/99-archivo-legado-para-purga/manifestos-deprecados/architecture.md`
- [ ] `7.7.` Eliminar
      `.docs/99-archivo-legado-para-purga/manifestos-deprecados/ai-interaction-protocol.md`
- [ ] `7.8.` Eliminar
      `.docs/99-archivo-legado-para-purga/manifestos-deprecados/trace-refactoring-manifesto.md`
- [ ] `7.9.` Eliminar
      `.docs/99-archivo-legado-para-purga/manifestos-deprecados/git-hooks-quality-shield.md`
- [ ] `7.10.` Eliminar
      `.docs/99-archivo-legado-para-purga/manifestos-deprecados/engineering-nomenclature-manual.md`
- [ ] `7.11.` Eliminar
      `.docs/99-archivo-legado-para-purga/manifestos-deprecados/standard-naming-iso.md`
- [ ] `7.12.` Eliminar
      `.docs/99-archivo-legado-para-purga/manifestos-deprecados/convenciones-codigo-proyecto.md`
- [ ] `7.13.` Eliminar
      `.docs/99-archivo-legado-para-purga/manifestos-deprecados/functional-atomicity.md`
- [ ] `7.14.` Eliminar `.docs/99-archivo-legado-para-purga/manifestos-deprecados/zod-soberano.md`
- [ ] `7.15.` Eliminar
      `.docs/99-archivo-legado-para-purga/manifestos-deprecados/telemetry-observability.md`
- [ ] `7.16.` Eliminar
      `.docs/99-archivo-legado-para-purga/manifestos-deprecados/cloud-sovereign-infrastructure.md`
- [ ] `7.17.` Eliminar `.docs/99-archivo-legado-para-purga/manifestos-deprecados/neural-sentinel.md`
- [ ] `7.18.` Eliminar
      `.docs/99-archivo-legado-para-purga/manifestos-deprecados/manifiesto-de-persistencia.md`
- [ ] `7.19.` Eliminar
      `.docs/99-archivo-legado-para-purga/manifestos-deprecados/manifiesto-implementacion-gradual-tanstack.md`
- [ ] `7.20.` Eliminar
      `.docs/99-archivo-legado-para-purga/manifestos-deprecados/internationalization-i18n.md`
- [ ] `7.21.` Eliminar
      `.docs/99-archivo-legado-para-purga/manifestos-deprecados/internationalization-weaver-engine.md`
- [ ] `7.22.` Eliminar
      `.docs/99-archivo-legado-para-purga/manifestos-deprecados/branding-and-visual-identity-manifesto.md`
- [ ] `7.23.` Eliminar
      `.docs/99-archivo-legado-para-purga/manifestos-deprecados/graphic-assets-and-public-vault.md`
- [ ] `7.24.` Eliminar
      `.docs/99-archivo-legado-para-purga/manifestos-deprecados/mobile-first-responsive.md`
- [ ] `7.25.` Eliminar
      `.docs/99-archivo-legado-para-purga/manifestos-deprecados/frontend-portal-strategy.md`
- [ ] `7.26.` Eliminar `.docs/99-archivo-legado-para-purga/manifestos-deprecados/seo-performance.md`
- [ ] `7.28.` Eliminar nota temporal `.docs/hacer-y-borrar.md`

---

## SECCIÓN II: PLAN "RELOJ SUIZO" — REFACTORIZACIÓN SERIAL DE CÓDIGO (NIVEL 1)

### OLA 1: CIMIENTOS Y CONTRATOS SSOT (`libs/contracts`) (COMPLETADA — 7/7)

- [x] `1.1.` `libs/contracts/package.json` (`zod`, `sideEffects: false`, `nx.tags`)
- [x] `1.2.` `ProfileSessionPolicy.schema.ts`
- [x] `1.3.` `IdentityAccessRole.schema.ts` & `UserAccessRole.schema.ts`
- [x] `1.4.` `identity/i18n/` (`INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR`)
- [x] `1.5.` `PublicExpenditure.schema.ts` (`ProviderTaxIdentifier`)
- [x] `1.6.` `IdentityAuthorityAudit.schema.ts` & `IdentityOperations.schema.ts`
- [x] `1.7.` `tsconfig.json` & `README.md`

### NIVELACIÓN PRE-OLA 2 DE BUILD (COMPLETADA — 8/8)

- [x] `2.0.1` – `2.0.8`: Limpieza de barriles `contracts`, `VerifyPortalSessionToken`,
      `LogTransportDriver`, `AnalyticsEventIngestRequest.schema.ts` y `LogTransportDriver.spec.ts`.

### OLA 2: NÚCLEO TRANSVERSAL (`libs/core/`, 6 PAQUETES) (COMPLETADA — 45/45)

- [x] `2.1.` `@floripa-dignidade/telemetry` (`18/18`)
- [x] `2.2.` `@floripa-dignidade/exceptions` (`5/5`)
- [x] `2.3.` `@floripa-dignidade/environment-validator` (`6/6`)
- [x] `2.4.` `@floripa-dignidade/analytics` (`5/5`)
- [x] `2.5.` `@floripa-dignidade/resend-provider` (`5/5` — `.safeParse()` $\rightarrow$
      `ValidationException`, timeouts SRE, `README.md` y barril nominal `v1.1.0`)
- [x] `2.6.` `@floripa-dignidade/routing` (`6/6`)

### OLA 3: COMPONENTES Y UTILIDADES COMPARTIDAS (`libs/shared/`, 5 PAQUETES) (COMPLETADA — 20/20)

- [x] `3.1.` `@floripa-dignidade/shared-design-system` (`4/4`)
- [x] `3.2.` `@floripa-dignidade/shared-ui-contracts` (`4/4`)
- [x] `3.3.` `@floripa-dignidade/shared-ui-foundry` (`6/6` — cierre de `LanguageSwitcher.tsx`
      entregado)
- [x] `3.4.` `@floripa-dignidade/shared-state-store` (`3/3`)
- [x] `3.5.` `@floripa-dignidade/shared-utility` (`3/3`, incluye entrypoint `./server`)

### OLA 4: MOTORES ALGORÍTMICOS Y COGNITIVOS (`libs/engines/`, 8 PAQUETES) (COMPLETADA — 8/8)

- [x] `4.1.` `@floripa-dignidade/data-ingestion-engine` (exportado
      `GetCertifiedBaselineFiscalRecords` en `src/index.ts`)
- [x] `4.2.` `@floripa-dignidade/financial-ingestion-engine`
- [x] `4.3.` `@floripa-dignidade/impact-analytics-engine`
- [x] `4.4.` `@floripa-dignidade/health-analysis-engine`
- [x] `4.5.` `@floripa-dignidade/health-monitor`
- [x] `4.6.` `@floripa-dignidade/search-engine`
- [x] `4.7.` `@floripa-dignidade/adversarial-simulation-engine`
- [x] `4.8.` `@floripa-dignidade/context-snapshot-engine`

### OLA 5: MÓDULOS DE DOMINIO CÍVICO Y TERRITORIAL (`libs/modules/`, 8 PAQUETES) (COMPLETADA — 8/8)

- [x] `5.1.` `@floripa-dignidade/identity` (cerrado + `IdentityModule.spec.ts`)
- [x] `5.2.` `@floripa-dignidade/interaction-engine` (cerrado + `usePublicReaction.spec.ts`)
- [x] `5.3.` `@floripa-dignidade/messaging-engine` (cerrado + `MessagingEngineModule.spec.ts`)
- [x] `5.4.` `@floripa-dignidade/reputation-engine` (cerrado + `ReputationEngineModule.spec.ts`)
- [x] `5.5.` `@floripa-dignidade/territorial-engine` (cerrado + `TerritorialEngineModule.spec.ts`)
- [x] `5.6.` `@floripa-dignidade/newsletter` (cerrado + `NewsletterModule.spec.ts`)
- [x] `5.7.` `@floripa-dignidade/whatsapp-communication-service` (cerrado +
      `WhatsAppCommunicationServiceModule.spec.ts`)
- [x] `5.8.` `@floripa-dignidade/social-media` (cerrado como stub contractual `v1.1.0`)

### OLA 6: APLICACIONES, GATEWAYS EDGE, QA-MIRROR Y RAÍZ (EN CIERRE FINAL)

#### 6.1. `apps/floripa-dignidade`

- [x] `ValidateObservatoryAccess.ts`: Verificación `__Host-fd_portal_session`
      (`VerifyPortalSessionToken`).
- [x] Gateways Edge (`/api/analytics/events`, `/api/telemetry/ingest`, `/api/search`):
      `EdgeIngestSecurityGuard` + `BuildPortalSearchIndex.ts` + `route.ts` alineados.
- [x] `ValidateWhatsAppHandshake.ts` + propagación de correlación en `/api/newsletter/*` y WhatsApp.
- [x] `pnpm weaver:build`: **`30` módulos consolidados** (`prensa` y `denuncia` integrados).
- [x] `ObservatoryInteractiveHeader.tsx`, `ObservatoryMetricsGrid.tsx`, `ExpenditureTable.tsx`,
      `ExpenditureTableRow.tsx`, `CalculateObservatoryMetrics.ts`, `page.tsx`, `sitemap.ts`,
      `manifest.webmanifest`, `GlobalPortalFooter.tsx`, `CreateResilientDictionaryLoader.ts`.
- [ ] Persistir `ObservatoryFallbackDictionaries.ts` y `LanguageSwitcher.tsx` en disco y confirmar
      `typecheck` verde en `@floripa-dignidade/floripa-dignidade`.
- [ ] Verificar en snapshot/árbol los ítems de portada y activos estáticos (`<html lang>` dinámico
      en `src/app/layout.tsx`, CTAs de `FrontpageHero.tsx`, botones de donación en
      `NavigationActionsSwarm.tsx`, activos binarios en `apps/floripa-dignidade/public/brand/` y
      `public/meta/`).

#### 6.2. `apps/content-manager-system`

- [x] Seguridad RBAC y políticas (`OrganizationsAccessPolicy.ts` filtrado `ACTIVE`,
      `OrganizationsValidators.ts` Módulo 11 CNPJ, `CitizenUsersForensicHooks.ts`,
      `MediaVaultAccessPolicy.ts`).
- [x] Hardening HTTP (`next.config.js` con `GlobalSecurityHeaders.json` y whitelist HTTPS),
      `PostgresDatabaseAdapter.ts`, `payload.config.ts`, `CmsAuthenticatedDashboard.tsx`,
      `ResolveCmsSessionSnapshot.ts` y `lint` en verde.
- [ ] Persistir `apps/content-manager-system/src/infrastructure/LexicalRichTextEditor.ts` en disco y
      confirmar `typecheck` verde en `@floripa-dignidade/content-manager-system`.
- [ ] Verificar activos rasterizados en `apps/content-manager-system/public/` (`/brand/favicon*`,
      `/meta/opengraph-image.png`).

#### 6.3. `tests/` (`@floripa-dignidade/qa-mirror`)

- [x] Retirado target `build` de `tests/project.json` y `main`/`types`/`exports` de
      `tests/package.json`.
- [x] Declaradas todas las dependencias faltantes en `tests/package.json` (`shared-state-store`,
      `typescript`, `identity-obj-proxy`, etc.).
- [x] Alineado `coverageDirectory` (`coverage/tests/qa-mirror`) y acotado `collectCoverageFrom` en
      `tests/jest.config.ts`.
- [x] Conectado `tsc -p tests/tsconfig.spec.json --noEmit` en `typecheck` y reparado
      `tests/README.md`.
- [x] `IdentityModule.spec.ts`, `MessagingEngineModule.spec.ts` y
      `WhatsAppCommunicationServiceModule.spec.ts` en verde (`33/33` `lint` y `typecheck`).
- [ ] **Eliminar el duplicado antiguo**
      `tests/src/lib/core/telemetry/ExtractTelemetryIngestBatch.spec.ts` (ya existe el reubicado en
      `tests/src/apps/floripa-dignidade/api/telemetry/ExtractTelemetryIngestBatch.spec.ts`).
- [ ] Ejecutar y verificar `pnpm test:unit` en verde sin duplicidad.

#### 6.4. Gobernanza en Raíz y Herramientas (`.github/`, `.husky/`, `.lintstagedrc.json`, `scripts/`, `libs/tools/`)

- [x] `.github/workflows/ci.yml` actualizado (`33/33`, `EMERGENCY_SECURITY_TOKEN`, `step.if`
      válido).
- [x] Purgado `_/husky.sh` en `.husky/commit-msg` y `.husky/pre-push`; migrado `.lintstagedrc.json`
      a `pnpm exec` sin `$schema` roto.
- [x] Depurados `scripts/src/purge-rogue-emissions.ts` (`[MAINTENANCE_SENTRY]`),
      `scripts/src/audit-exceptions.ts`, `scripts/package.json` (`zod`), `libs/tools/src/index.ts` y
      `build-auditor/` (Source-First sin `dist/out-tsc/`).
- [x] Reparados fences Markdown en `CONTEXT-reputation-engine.md`, `CONTEXT-social-media.md`,
      `CONTINUIDAD_NUEVO_HILO_FASE_6.md` y `.docs/TODO-DOCS.md`.
- [ ] Confirmar eliminación física de `.github/workflows/articulo-discursos-odio.md` y carpetas
      vacías sin uso en `libs/` (`libs/engines/territorial/`,
      `libs/core/communication-providers/others/`, `libs/contracts/src/lib/{pmf,social}/`).
- [ ] Ejecutar **Fase 7** (eliminar `26` archivos en `.docs/99-archivo-legado-para-purga/` y
      `.docs/hacer-y-borrar.md`).
- [ ] _(Mejora gradual post-deploy)_ Reducir `max-lines` en `eslint.config.mjs` solo sobre código
      productivo `libs/`/`apps/` preservando override en `tests/**/*.spec.ts*` (donde algunos specs
      legítimos tienen `344–424` líneas).

---

## PRE-VUELO CLOUD, AUDITORÍA ACTIVA Y CERTIFICACIÓN EN PRODUCCIÓN

- [x] Migraciones maestras `00_migration_master_schema.sql`, `02_ecosystem_operational_ledgers.sql`
      y `03_payload_cms_schema.sql` aplicadas en Supabase PostgreSQL 17 (`sa-east-1`).
- [x] Añadido `'GOOGLE_GEMINI_COGNITIVE_INFERENCE'` a `CloudInfrastructureAuditReport.schema.ts`,
      `AuditGoogleGeminiCognitiveProbe.ts` y `TriageGeminiProbeResponse.ts`.
- [x] Actualizado `SupabaseExpectedResourcesCatalog.ts` a **`21` tablas** (`11` operacionales + `10`
      CMS con `isRlsRequiredBoolean: true`).
- [ ] Verificar `ExecutePostgresSocketHandshake.ts` (`SUPABASE_DB_ROOT_CERT_PEM`) y `.env.example`
      (`EMERGENCY_SECURITY_TOKEN`, `S3_REGION=sa-east-1`, `router.huggingface.co`).
- [ ] Renovar/verificar credenciales en `.env` y Vercel (`GOOGLE_GEMINI_API_KEY`,
      `HUGGING_FACE_ROUTER`) y certificar `pnpm audit:infrastructure`, `pnpm db:audit:connection` y
      `pnpm db:audit:resources` (con bootstrap del primer administrador CMS en `citizen_users`).
- [ ] Ejecutar batería completa local en verde absoluto:

```bat
pnpm format:write
pnpm preflight
pnpm build:portal
pnpm build:cms
```

- [ ] Sellar sesión final de cierre mediante `pnpm journal:log`.
- [ ] Desplegar en Vercel con builds verdes (`floripa-dignidade-portal` y `content-manager-system`)
      y ejecutar smoke testing funcional en producción (`pt-BR`, `es-ES`, `en-US`, newsletter +
      Resend, Observatorio, CMS `/admin` + S3, handshake WhatsApp).

SECCIÓN I: NIVELACIÓN DOCUMENTAL Y GOBERNANZA (.docs/ y .docs-projects/) FASE 0: CIMIENTOS Y
ARCHIVOS RESTAURADOS (COMPLETADA — 5/5)

0.1. .docs/05-prompts-actualizacion-ia/00_prompt_maestro_auditoria_documental.md

0.2.
.docs/01-arquitectura-tecnica/nucleo-monorepo/02_arquitectura_contexto_granular_y_consolidacion.md

0.3. .docs/04-registro-historico/session-ledger.jsonl

0.4. .docs/04-registro-historico/BITACORA_HIDRATACION.md

0.5. .docs/TODO-DOCS.md FASE 1: PROMPTS GRANULARES DE AUDITORÍA (.docs/05-prompts-actualizacion-ia/)
(COMPLETADA — 7/7)

1.1. 01_prompt_actualizar_gobernanza_y_calidad.md

1.2. 02_prompt_actualizar_nucleo_monorepo_y_contexto.md

1.3. 03_prompt_actualizar_infraestructura_telemetria_y_persistencia.md

1.4. 04_prompt_actualizar_seguridad_autenticacion_y_cookies.md

1.5. 05_prompt_actualizar_frontend_i18n_branding_y_seo.md

1.6. 06_prompt_actualizar_dominio_editorial_transparencia_y_territorial.md

1.7. 07_prompt_actualizar_estrategia_backlogs_y_bitacora.md FASE 2: GOBERNANZA, CO-CREACIÓN IA Y
CALIDAD DE ENTREGAS (.docs/00-gobernanza-y-calidad/) (COMPLETADA — 4/4)

2.1. 00_directiva_maestra_gobernanza_documental.md

2.2. 01_manual_co_creacion_y_prompt_operativo_ia.md

2.3. 02_estandar_calidad_entregas_y_auditoria_git.md

2.4. 03_estandar_nomenclatura_iso_atomicidad_y_contratos_zod.md FASE 3: ARQUITECTURA TÉCNICA
TRANSVERSAL (.docs/01-arquitectura-tecnica/) (COMPLETADA — 8/8)

3.1.1. nucleo-monorepo/01_arquitectura_monorepo_source_first_y_limites_nx.md

3.1.2. nucleo-monorepo/02_arquitectura_contexto_granular_y_consolidacion.md

3.2.1. infraestructura-y-observabilidad/01_observabilidad_telemetria_e_infraestructura_cloud.md

3.2.2. infraestructura-y-observabilidad/02_persistencia_cliente_y_sincronizacion_tanstack.md

3.3.1. seguridad-y-acceso/01_autenticacion_sesiones_y_gobernanza_cms.md

3.3.2. seguridad-y-acceso/02_aislamiento_cookies_y_dominios_seguridad.md

3.4.1. frontend-e-internacionalizacion/01_internacionalizacion_universal_y_compilador_weaver.md

3.4.2. frontend-e-internacionalizacion/02_identidad_visual_activos_publicos_responsivo_y_seo.md FASE
4: ESPECIFICACIONES FUNCIONALES Y DE DOMINIO (.docs/02-especificaciones-de-dominio/) (COMPLETADA —
3/3)

4.1. 01_arquitectura_editorial_blog_cms_y_portal.md

4.2. 02_periodico_transparencia_secretarias_y_carrusel_hero.md

4.3. 03_inteligencia_territorial_y_registro_ciudadano.md FASE 5: ESTRATEGIA INSTITUCIONAL, BACKLOGS
Y REGISTRO HISTÓRICO (COMPLETADA — 8/8)

5.1.1. institucional/01_evolucion_institucional_osc_mrosc.md

5.1.2. institucional/02_requerimientos_tecnicos_y_financiamiento.md

5.1.3. institucional/03_integracion_oidc_gov_br.md

5.2.1. backlogs-y-evolucion/01_backlog_operativo_pre_vuelo.md

5.2.2. backlogs-y-evolucion/02_plan_provisionamiento_base_de_datos_supabase.md

5.2.3. backlogs-y-evolucion/03_mejoras_evolutivas_futuras.md

5.3.1. 04-registro-historico/BITACORA.md

5.3.2. Cierre y migración coordinada de Bitácora de Hidratación + CONTINUIDAD_NUEVO_HILO_FASE_6.md
FASE 6: RECONCILIACIÓN DE MEMORIA CONCEPTUAL Y QA (COMPLETADA — 2/2)

6.1. Reconciliación 34/34 de .docs-projects/ (INDEX-ECOSYSTEM.md + CONTEXT-\*.md + updates/).

6.2. Consolidación de tests/ (@floripa-dignidade/qa-mirror, 13 specs / 69 casos). FASE 7: PURGA
FÍSICA DE CUARENTENA (COMPLETADA — 27/27)

7.1. a 7.26. Eliminados físicamente los 26 archivos de .docs/99-archivo-legado-para-purga/.

7.27. Eliminada físicamente la carpeta raíz heredada \_docs/ (43 archivos).

7.28. Eliminada físicamente la nota temporal .docs/hacer-y-borrar.md. SECCIÓN II: PLAN "RELOJ SUIZO"
— REFACTORIZACIÓN SERIAL DE CÓDIGO (NIVEL 1) OLA 1: CIMIENTOS Y CONTRATOS SSOT (libs/contracts)
(COMPLETADA — 7/7)

1.1. libs/contracts/package.json (zod, sideEffects: false, nx.tags)

1.2. ProfileSessionPolicy.schema.ts

1.3. IdentityAccessRole.schema.ts & UserAccessRole.schema.ts

1.4. identity/i18n/ (INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR)

1.5. PublicExpenditure.schema.ts (ProviderTaxIdentifier)

1.6. IdentityAuthorityAudit.schema.ts & IdentityOperations.schema.ts

1.7. tsconfig.json & README.md NIVELACIÓN PRE-OLA 2 DE BUILD (COMPLETADA — 8/8)

2.0.1 – 2.0.8: Limpieza de barriles contracts, VerifyPortalSessionToken, LogTransportDriver,
AnalyticsEventIngestRequest.schema.ts y LogTransportDriver.spec.ts. OLA 2: NÚCLEO TRANSVERSAL
(libs/core/, 6 PAQUETES) (COMPLETADA — 45/45)

2.1. @floripa-dignidade/telemetry (18/18)

2.2. @floripa-dignidade/exceptions (5/5)

2.3. @floripa-dignidade/environment-validator (6/6)

2.4. @floripa-dignidade/analytics (5/5)

2.5. @floripa-dignidade/resend-provider (5/5)

2.6. @floripa-dignidade/routing (6/6) OLA 3: COMPONENTES Y UTILIDADES COMPARTIDAS (libs/shared/, 5
PAQUETES) (COMPLETADA — 20/20)

3.1. @floripa-dignidade/shared-design-system (4/4)

3.2. @floripa-dignidade/shared-ui-contracts (4/4)

3.3. @floripa-dignidade/shared-ui-foundry (6/6)

3.4. @floripa-dignidade/shared-state-store (3/3)

3.5. @floripa-dignidade/shared-utility (3/3, incluye entrypoint ./server) OLA 4: MOTORES
ALGORÍTMICOS Y COGNITIVOS (libs/engines/, 8 PAQUETES) (COMPLETADA — 8/8)

4.1. @floripa-dignidade/data-ingestion-engine

4.2. @floripa-dignidade/financial-ingestion-engine

4.3. @floripa-dignidade/impact-analytics-engine

4.4. @floripa-dignidade/health-analysis-engine

4.5. @floripa-dignidade/health-monitor

4.6. @floripa-dignidade/search-engine

4.7. @floripa-dignidade/adversarial-simulation-engine

4.8. @floripa-dignidade/context-snapshot-engine OLA 5: MÓDULOS DE DOMINIO CÍVICO Y TERRITORIAL
(libs/modules/, 8 PAQUETES) (COMPLETADA — 8/8)

5.1. @floripa-dignidade/identity

5.2. @floripa-dignidade/interaction-engine

5.3. @floripa-dignidade/messaging-engine

5.4. @floripa-dignidade/reputation-engine

5.5. @floripa-dignidade/territorial-engine

5.6. @floripa-dignidade/newsletter

5.7. @floripa-dignidade/whatsapp-communication-service

5.8. @floripa-dignidade/social-media OLA 6: APLICACIONES, GATEWAYS EDGE, QA-MIRROR Y RAÍZ
(COMPLETADA — 100%) 6.1. apps/floripa-dignidade

ValidateObservatoryAccess.ts: Verificación \_\_Host-fd_portal_session.

Gateways Edge (analytics/events, telemetry/ingest, presence/sync, search,
newsletter/{subscribe,confirm}, whatsapp/webhook): EdgeIngestSecurityGuard + ReadBoundedJsonBody +
X-Floripa-Correlation-ID.

pnpm weaver:build: 30 módulos consolidados (prensa y denuncia integrados).

ObservatoryInteractiveHeader.tsx, ObservatoryMetricsGrid.tsx, ExpenditureTable.tsx,
ExpenditureTableRow.tsx, CalculateObservatoryMetrics.ts, page.tsx, sitemap.ts, manifest.webmanifest,
GlobalPortalFooter.tsx, CreateResilientDictionaryLoader.ts, ObservatoryFallbackDictionaries.ts y
LanguageSwitcher.tsx.

typecheck y lint en verde (exit code 0). 6.2. apps/content-manager-system

Seguridad RBAC y políticas (OrganizationsAccessPolicy.ts filtrado ACTIVE, OrganizationsValidators.ts
Módulo 11 CNPJ, CitizenUsersForensicHooks.ts, MediaVaultAccessPolicy.ts).

Hardening HTTP (next.config.js con GlobalSecurityHeaders.json y whitelist HTTPS),
PostgresDatabaseAdapter.ts, payload.config.ts, CmsAuthenticatedDashboard.tsx,
ResolveCmsSessionSnapshot.ts, LexicalRichTextEditor.ts y typecheck + lint en verde. 6.3. tests/
(@floripa-dignidade/qa-mirror)

Eliminado target build y alineado typecheck (tests/tsconfig.spec.json --noEmit).

13 suites espejo en verde (69 casos unitarios e integración pasando nominalmente).

Eliminado el duplicado antiguo de ExtractTelemetryIngestBatch.spec.ts. 6.4. Gobernanza en Raíz y
Herramientas

.github/workflows/ci.yml actualizado (33/33, EMERGENCY_SECURITY_TOKEN, step.if válido).

Purgado \_/husky.sh en .husky/; migrado .lintstagedrc.json a pnpm exec.

Eliminado físicamente .github/workflows/articulo-discursos-odio.md y las 4 carpetas antiguas vacías
(territorial, communication-providers/others, contracts/src/lib/{pmf,social}).

Saneados scripts/src/purge-rogue-emissions.ts ([MAINTENANCE_SENTRY]), audit-exceptions.ts y
libs/tools/src/index.ts. PRE-VUELO CLOUD, AUDITORÍA ACTIVA Y CERTIFICACIÓN EN PRODUCCIÓN (100%
VERDE)

Migraciones maestras 00_migration_master_schema.sql, 02_ecosystem_operational_ledgers.sql y
03_payload_cms_schema.sql aplicadas en Supabase PostgreSQL 17 (sa-east-1).

Catálogo SupabaseExpectedResourcesCatalog.ts actualizado a 21 tablas con RLS Fail-Closed.

Capas 1–3 de IA Multi-Proveedor integradas: Groq Cloud (openai/gpt-oss-120b, 780 ms,
NOMINAL_OPERATIONAL), OpenRouter, Google Gemini y Hugging Face Router.

Sonda de infraestructura en vivo certificada (pnpm audit:infrastructure, exit code 0, 0 servicios
comprometidos).

Batería completa de verificación local certificada:

pnpm format:check pnpm preflight

Sellar sesión final mediante pnpm journal:log.

Desplegar en Vercel (git push origin main), bootstrap en CMS /admin y smoke testing HTTP en vivo.
