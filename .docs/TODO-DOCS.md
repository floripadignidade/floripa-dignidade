# 04. CHECKLIST MAESTRO DE CREACIÓN, ACTUALIZACIÓN, REFACTORIZACIÓN Y PURGA (OEDP-V18.1)

**Código:** FD-DOC-TODO-04 / OEDP-V18.1  
**Estado:** ACTIVO / EN EJECUCIÓN — OLAS 1, 2, 3 Y 4 COMPLETADAS (`100%`); OLA 5 EN CURSO (`3/8`)  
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
**Última Auditoría de Consistencia:** `2026-11-30` _(Reconciliado contra snapshots granulares reales
del `2026-11-30`: Fases Documentales 0–6 al 100%, Ola 1 [contracts] 7/7, Nivelación Pre-Ola 2 8/8,
Ola 2 [6/6 paquetes: 45/45 aparatos], Ola 3 [5/5 paquetes: 20/20 aparatos], Ola 4 [8/8 paquetes:
motores algorítmicos e inferencia completados], y Ola 5 [3/8 módulos: identity 5.1,
interaction-engine 5.2 y messaging-engine 5.3 completados])_.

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
   contratos o archivos lógicos en paralelo. Cada turno audita, refactoriza y entrega un único
   aparato objetivo 100% completo, sin elisiones (`// ... resto del código ...`).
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
│ ESTADO GENERAL DE AVANCE DEL MONOREPO FLORIPA DIGNIDADE                                │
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
│     ├── [x] 2.1. @floripa-dignidade/telemetry (18/18 cerrados - 100%)                  │
│     ├── [x] 2.2. @floripa-dignidade/exceptions (5/5 cerrados - 100%)                   │
│     ├── [x] 2.3. @floripa-dignidade/environment-validator (6/6 cerrados - 100%)        │
│     ├── [x] 2.4. @floripa-dignidade/analytics (5/5 cerrados - 100%)                    │
│     ├── [x] 2.5. @floripa-dignidade/resend-provider (5/5 verificados en disco - 100%)  │
│     └── [x] 2.6. @floripa-dignidade/routing (6/6 cerrados - 100%)                      │
│ [x] OLA 3: Componentes y Utilidades Compartidas (libs/shared/ - 5 Paquetes) - 20/20    │
│     ├── [x] 3.1. @floripa-dignidade/shared-design-system (4/4 cerrados - 100%)         │
│     ├── [x] 3.2. @floripa-dignidade/shared-ui-contracts (4/4 cerrados - 100%)          │
│     ├── [x] 3.3. @floripa-dignidade/shared-ui-foundry (6/6 cerrados - 100%)            │
│     ├── [x] 3.4. @floripa-dignidade/shared-state-store (3/3 cerrados - 100%)           │
│     └── [x] 3.5. @floripa-dignidade/shared-utility (3/3 cerrados - 100%)               │
│ [x] OLA 4: Motores Algorítmicos y de Inferencia (libs/engines/ - 8 Paquetes) - 8/8     │
│     ├── [x] 4.1. @floripa-dignidade/data-ingestion-engine (100% cerrado)               │
│     ├── [x] 4.2. @floripa-dignidade/financial-ingestion-engine (100% cerrado)          │
│     ├── [x] 4.3. @floripa-dignidade/impact-analytics-engine (100% cerrado)             │
│     ├── [x] 4.4. @floripa-dignidade/health-analysis-engine (100% cerrado)              │
│     ├── [x] 4.5. @floripa-dignidade/health-monitor (100% cerrado)                      │
│     ├── [x] 4.6. @floripa-dignidade/search-engine (100% cerrado)                       │
│     ├── [x] 4.7. @floripa-dignidade/adversarial-simulation-engine (100% cerrado)       │
│     └── [x] 4.8. @floripa-dignidade/context-snapshot-engine (100% cerrado)             │
│ [►] OLA 5: Módulos de Dominio Cívico y Territorial (libs/modules/ - 8 Paquetes) - 3/8  │
│     ├── [x] 5.1. @floripa-dignidade/identity (100% cerrado)                            │
│     ├── [x] 5.2. @floripa-dignidade/interaction-engine (100% cerrado)                  │
│     ├── [x] 5.3. @floripa-dignidade/messaging-engine (100% cerrado)                    │
│     ├── [►] 5.4. @floripa-dignidade/reputation-engine (PRÓXIMO TURNO INMEDIATO)        │
│     ├── [ ] 5.5. @floripa-dignidade/territorial-engine                                 │
│     ├── [ ] 5.6. @floripa-dignidade/newsletter                                         │
│     ├── [ ] 5.7. @floripa-dignidade/whatsapp-communication-service                      │
│     └── [ ] 5.8. @floripa-dignidade/social-media                                        │
│ [ ] OLA 6: Aplicaciones, Gateways Edge y Red Espejo (apps/*, tests/, raíz)             │
│ [ ] PRE-VUELO CLOUD & PERSISTENCIA (Supabase PostgreSQL 17, Secretos, Vercel)          │
└────────────────────────────────────────────────────────────────────────────────────────┘
SECCIÓN I: NIVELACIÓN DOCUMENTAL Y GOBERNANZA (.docs/ y .docs-projects/)
FASE 0: CIMIENTOS Y ARCHIVOS RESTAURADOS (COMPLETADA — 5/5)

0.1. .docs/05-prompts-actualizacion-ia/00_prompt_maestro_auditoria_documental.md
(Orquestador documental con mapa de 3 niveles y cierre sintáctico verificado).

0.2.
.docs/01-arquitectura-tecnica/nucleo-monorepo/02_arquitectura_contexto_granular_y_consolidacion.md
(Restaurado desde ex-09 y nivelado).

0.3. .docs/04-registro-historico/session-ledger.jsonl (Restaurado, purgado de 66 rutas
efímeras Jest y trasladado físicamente a 04-registro-historico/).

0.4. .docs/04-registro-historico/BITACORA_HIDRATACION.md (Sincronizado 1:1 con
session-ledger y trasladado a 04-registro-historico/).

0.5. .docs/TODO-DOCS.md (Tablero maestro consolidado y actualizado a 2026-11-30).
FASE 1: PROMPTS GRANULARES DE AUDITORÍA (.docs/05-prompts-actualizacion-ia/) (COMPLETADA — 7/7)

1.1. 01_prompt_actualizar_gobernanza_y_calidad.md (Gobernanza, Husky, ESLint, Commitlint,
ISO/IEC 11179 y Zod).

1.2. 02_prompt_actualizar_nucleo_monorepo_y_contexto.md (Source-First, límites Nx,
contexto granular y bitácora).

1.3. 03_prompt_actualizar_infraestructura_telemetria_y_persistencia.md (Capa 0, telemetría
SRE, PostgreSQL 17 y resiliencia cliente).

1.4. 04_prompt_actualizar_seguridad_autenticacion_y_cookies.md (Payload CMS, sesiones
HttpOnly, RFC 6265bis y RBAC).

1.5. 05_prompt_actualizar_frontend_i18n_branding_y_seo.md (Compilador Weaver BCP 47,
design system, UI accesible y activos públicos).

1.6. 06_prompt_actualizar_dominio_editorial_transparencia_y_territorial.md (Prensa,
transparencia, Observatorio, IBGE y módulos de dominio).

1.7. 07_prompt_actualizar_estrategia_backlogs_y_bitacora.md (MROSC, financiamiento,
provisión SQL, QA-Mirror y BITACORA.md).
FASE 2: GOBERNANZA, CO-CREACIÓN IA Y CALIDAD DE ENTREGAS (.docs/00-gobernanza-y-calidad/) (COMPLETADA — 4/4)

2.1. 00_directiva_maestra_gobernanza_documental.md (Pirámide de verdad técnica, ciclo de
vida de ADRs y taxonomía canónica).

2.2. 01_manual_co_creacion_y_prompt_operativo_ia.md (Protocolo de interacción IA, reglas
de no omisión y prompt operativo estándar).

2.3. 02_estandar_calidad_entregas_y_auditoria_git.md (Absorbió
ai-interaction-protocol.md, trace-refactoring-manifesto.md, git-hooks-quality-shield.md
y reemplazó _NOTAS.MD por pnpm purge:emissions).

2.4. 03_estandar_nomenclatura_iso_atomicidad_y_contratos_zod.md (Absorbió
engineering-nomenclature-manual.md, standard-naming-iso.md,
convenciones-codigo-proyecto.md, functional-atomicity.md, zod-soberano.md).
FASE 3: ARQUITECTURA TÉCNICA TRANSVERSAL (.docs/01-arquitectura-tecnica/) (COMPLETADA — 8/8)

3.1.1. nucleo-monorepo/01_arquitectura_monorepo_source_first_y_limites_nx.md (Absorbió
_manifiesto-de-resolucion-y-simplificacion.md, modern-typescript-resolution-standard.md,
module-boundaries.md; desautorizó zenith-architecture-standard.md y architecture.md).

3.1.2. nucleo-monorepo/02_arquitectura_contexto_granular_y_consolidacion.md (Verificó
context-snapshot-engine, scripts/ y qa-mirror).

3.2.1.
infraestructura-y-observabilidad/01_observabilidad_telemetria_e_infraestructura_cloud.md
(Absorbió telemetry-observability.md y cloud-sovereign-infrastructure.md; desautorizó
neural-sentinel.md).

3.2.2.
infraestructura-y-observabilidad/02_persistencia_cliente_y_sincronizacion_tanstack.md
(Absorbió manifiesto-de-persistencia.md y manifiesto-implementacion-gradual-tanstack.md).

3.3.1. seguridad-y-acceso/01_autenticacion_sesiones_y_gobernanza_cms.md (Auditó CMS, RBAC,
routing Edge y perfiles).

3.3.2. seguridad-y-acceso/02_aislamiento_cookies_y_dominios_seguridad.md (Reconcilió
cookies __Host-fd_cms-token y __Host-fd_portal_session).

3.4.1.
frontend-e-internacionalizacion/01_internacionalizacion_universal_y_compilador_weaver.md
(Absorbió internationalization-i18n.md y internationalization-weaver-engine.md).

3.4.2.
frontend-e-internacionalizacion/02_identidad_visual_activos_publicos_responsivo_y_seo.md
(Absorbió branding-and-visual-identity-manifesto.md, graphic-assets-and-public-vault.md,
mobile-first-responsive.md, frontend-portal-strategy.md, seo-performance.md).
FASE 4: ESPECIFICACIONES FUNCIONALES Y DE DOMINIO (.docs/02-especificaciones-de-dominio/) (COMPLETADA — 3/3)

4.1. 01_arquitectura_editorial_blog_cms_y_portal.md (Reclasificado a
[PARCIAL]/[PROYECTADO] contra código real del CMS y rutas del portal).

4.2. 02_periodico_transparencia_secretarias_y_carrusel_hero.md (Auditó Carrusel Hero WCAG
2.2 SC 2.2.2, Observatorio e ingesta fiscal).

4.3. 03_inteligencia_territorial_y_registro_ciudadano.md (Auditó IBGE territorial, módulos
transversales y gateways API).
FASE 5: ESTRATEGIA INSTITUCIONAL, BACKLOGS Y REGISTRO HISTÓRICO (COMPLETADA — 8/8)

5.1.1. institucional/01_evolucion_institucional_osc_mrosc.md (Nivelado a Ley Federal
13.019/2014 MROSC).

5.1.2. institucional/02_requerimientos_tecnicos_y_financiamiento.md (Ingesta municipal
Tier 1 y roadmap).

5.1.3. institucional/03_integracion_oidc_gov_br.md (OIDC PKCE + Cookies __Host- y
niveles Bronze/Prata/Ouro).

5.2.1. backlogs-y-evolucion/01_backlog_operativo_pre_vuelo.md (Reconstruido sin elisiones
con inventario de deudas P0/P1).

5.2.2. backlogs-y-evolucion/02_plan_provisionamiento_base_de_datos_supabase.md
(Certificados 15/17 pasos en PostgreSQL 17 y catálogo SSOT).

5.2.3. backlogs-y-evolucion/03_mejoras_evolutivas_futuras.md (Filtro anti-sobreingeniería
P0–P3).

5.3.1. 04-registro-historico/BITACORA.md (Saneada duplicación histórica e incorporados
Hitos 17 a 19).

5.3.2. Cierre y migración coordinada de Bitácora de Hidratación (SnapshotIgnoreCatalog.ts,
NodeContextEnvironmentAdapter.ts, VerboseJournalManager.ts, traslado físico de
session-ledger.jsonl y BITACORA_HIDRATACION.md en 04-registro-historico/,
BuildGranularContextSnapshot.spec.ts, scripts/src/record-verbose-journal.ts, cierre de
00_prompt_maestro_auditoria_documental.md y sesión 6c04a24c).
FASE 6: RECONCILIACIÓN DE MEMORIA CONCEPTUAL Y QA (COMPLETADA — 2/2)

6.1. Reconciliación 34/34 de .docs-projects/: Reconciliados contra código real y SQL los
34 bloques (CONTEXT-*.md + updates/2026-11-24_reconciliation-fase-6-1.md), saneado
INDEX-ECOSYSTEM.md y actualizado PROMPT-USO-DATA-CONCEPTUAL.md a
FD-GRANULAR-SNAPSHOT-PROTOCOL-02.

6.2. Auditoría y Consolidación de tests/ (@floripa-dignidade/qa-mirror): Cobertura
espejo real de 6 suites / 34 casos verificados en CONTEXT-tests.md y
01_backlog_operativo_pre_vuelo.md.
FASE 7: PURGA CONTROLADA DE CUARENTENA (HABILITADA — 1/27 EJECUTADO)

7.27. Carpeta raíz heredada _docs/ (43 archivos): Verificado físicamente en el árbol
vivo que _docs/ ya no existe en la raíz del proyecto.

7.1. .docs/99-archivo-legado-para-purga/notas-obsoletas/_NOTAS.MD (Absorbido en
00-gobernanza-y-calidad/02_).

7.2.
.docs/99-archivo-legado-para-purga/manifestos-deprecados/_manifiesto-de-resolucion-y-simplificacion.md
(Absorbido en nucleo-monorepo/01_).

7.3.
.docs/99-archivo-legado-para-purga/manifestos-deprecados/modern-typescript-resolution-standard.md
(Absorbido en nucleo-monorepo/01_).

7.4. .docs/99-archivo-legado-para-purga/manifestos-deprecados/module-boundaries.md
(Absorbido en nucleo-monorepo/01_).

7.5.
.docs/99-archivo-legado-para-purga/manifestos-deprecados/zenith-architecture-standard.md
(Desautorizado explícitamente en nucleo-monorepo/01_).

7.6. .docs/99-archivo-legado-para-purga/manifestos-deprecados/architecture.md
(Desautorizado explícitamente en nucleo-monorepo/01_).

7.7. .docs/99-archivo-legado-para-purga/manifestos-deprecados/ai-interaction-protocol.md
(Absorbido en 00-gobernanza-y-calidad/02_).

7.8.
.docs/99-archivo-legado-para-purga/manifestos-deprecados/trace-refactoring-manifesto.md
(Absorbido en 00-gobernanza-y-calidad/02_).

7.9. .docs/99-archivo-legado-para-purga/manifestos-deprecados/git-hooks-quality-shield.md
(Absorbido en 00-gobernanza-y-calidad/02_).

7.10.
.docs/99-archivo-legado-para-purga/manifestos-deprecados/engineering-nomenclature-manual.md
(Absorbido en 00-gobernanza-y-calidad/03_).

7.11. .docs/99-archivo-legado-para-purga/manifestos-deprecados/standard-naming-iso.md
(Absorbido en 00-gobernanza-y-calidad/03_).

7.12.
.docs/99-archivo-legado-para-purga/manifestos-deprecados/convenciones-codigo-proyecto.md
(Absorbido en 00-gobernanza-y-calidad/03_).

7.13. .docs/99-archivo-legado-para-purga/manifestos-deprecados/functional-atomicity.md
(Absorbido en 00-gobernanza-y-calidad/03_).

7.14. .docs/99-archivo-legado-para-purga/manifestos-deprecados/zod-soberano.md (Absorbido
en 00-gobernanza-y-calidad/03_).

7.15. .docs/99-archivo-legado-para-purga/manifestos-deprecados/telemetry-observability.md
(Absorbido en infraestructura-y-observabilidad/01_).

7.16.
.docs/99-archivo-legado-para-purga/manifestos-deprecados/cloud-sovereign-infrastructure.md
(Absorbido en infraestructura-y-observabilidad/01_).

7.17. .docs/99-archivo-legado-para-purga/manifestos-deprecados/neural-sentinel.md
(Desautorizado explícitamente en infraestructura-y-observabilidad/01_).

7.18.
.docs/99-archivo-legado-para-purga/manifestos-deprecados/manifiesto-de-persistencia.md
(Absorbido en infraestructura-y-observabilidad/02_).

7.19.
.docs/99-archivo-legado-para-purga/manifestos-deprecados/manifiesto-implementacion-gradual-tanstack.md
(Absorbido en infraestructura-y-observabilidad/02_).

7.20.
.docs/99-archivo-legado-para-purga/manifestos-deprecados/internationalization-i18n.md
(Absorbido en frontend-e-internacionalizacion/01_).

7.21.
.docs/99-archivo-legado-para-purga/manifestos-deprecados/internationalization-weaver-engine.md
(Absorbido en frontend-e-internacionalizacion/01_).

7.22.
.docs/99-archivo-legado-para-purga/manifestos-deprecados/branding-and-visual-identity-manifesto.md
(Absorbido en frontend-e-internacionalizacion/02_).

7.23.
.docs/99-archivo-legado-para-purga/manifestos-deprecados/graphic-assets-and-public-vault.md
(Absorbido en frontend-e-internacionalizacion/02_).

7.24. .docs/99-archivo-legado-para-purga/manifestos-deprecados/mobile-first-responsive.md
(Absorbido en frontend-e-internacionalizacion/02_).

7.25. .docs/99-archivo-legado-para-purga/manifestos-deprecados/frontend-portal-strategy.md
(Absorbido en frontend-e-internacionalizacion/02_).

7.26. .docs/99-archivo-legado-para-purga/manifestos-deprecados/seo-performance.md
(Absorbido en frontend-e-internacionalizacion/02_).
SECCIÓN II: PLAN "RELOJ SUIZO" — REFACTORIZACIÓN SERIAL DE CÓDIGO (NIVEL 1)
OLA 1: CIMIENTOS Y CONTRATOS SSOT (libs/contracts) (COMPLETADA — 7/7)

1.1. libs/contracts/package.json: Declarados "zod": "^3.25.76", "sideEffects": false y
bloque "nx".

1.2. ProfileSessionPolicy.schema.ts: Resuelto TS2322 con
z.object({...}).strict().readonly() en ProfileSessionPolicyRegistrySchema.

1.3. IdentityAccessRole.schema.ts & UserAccessRole.schema.ts: Unificado puente nominal
hacia UserAccessRole.schema.ts y purgado léxico informal.

1.4. identity/i18n/ (IdentityLinguistic.schema.ts + 3 JSON): Sincronizada clave
INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR.

1.5. PublicExpenditure.schema.ts: Reutilizado TerritorialTechnicalIdentifierSchema
(.min(3)) y migrado a .brand<'ProviderTaxIdentifier'>().

1.6. IdentityAuthorityAudit.schema.ts & IdentityOperations.schema.ts: Unificado
IdentityIdentifierSchema y re-exportación acíclica de SocialIdentityProviderSchema.

1.7. tsconfig.json & README.md: Incluido "./src/**/*.json" y reescrito README.md
bajo ISO/IEC 11179.
NIVELACIÓN PRE-OLA 2 DE BUILD (COMPLETADA — 8/8)

2.0.1. libs/contracts/src/index.ts (Dominio 3): Retiradas re-exportaciones inexistentes
(LocaleRegistryContractSchema, ILocaleRegistryContract, ILocalesRegistryCollection).

2.0.2. IdentityDocument.schema.ts: Exportado nominalmente
validateModulo11CheckDigitAction (TS2459 resuelto).

2.0.3. libs/contracts/src/index.ts (Dominio 1): Re-exportados UserIdentitySchema e
IUserIdentity desde ./lib/identity/UserIdentity.schema (TS2305/ESM resuelto).

2.0.4. IdentityOperations.schema.ts: Corregido sort-imports y reconciliados
EvaluateIdentityAuthoritySchema y SynchronizeIdentityAuthoritySchema contra identity.

2.0.5. VerifyPortalSessionToken.ts (libs/modules/identity): Atomizado en 6 funciones
puras (complexity <= 5) y corregido cálculo de sessionMaxAgeInSecondsQuantity restante
(expiresAt - currentEpoch).

2.0.6. LogTransportDriver.ts (libs/core/telemetry): Sustituido acceso a window por
IWindowEventTargetBridge sobre globalThis, registro perezoso idempotente (WeakSet) y
expuesto ResetTelemetryTransportStateAction.

2.0.7. AnalyticsEventIngestRequest.schema.ts (apps/floripa-dignidade): Aplicado
.unwrap(), exportada MAXIMUM_RAW_ANALYTICS_BODY_BYTES_QUANTITY = 16_384 (+ alias
MAXIMUM_PAYLOAD_BYTES_QUANTITY) y Prettier.

2.0.8. LogTransportDriver.spec.ts (tests/): Migrado a importación estática nominal desde
@floripa-dignidade/telemetry, ResetTelemetryTransportStateAction() en hooks y
MockTelemetryWorker aislado por caso.
OLA 2: NÚCLEO TRANSVERSAL (libs/core/, 6 PAQUETES) — (COMPLETADA — 45/45)
Paquete 2.1: @floripa-dignidade/telemetry (COMPLETADA — 18/18)

2.1.1. DetermineServerRuntime.ts: Detección isomórfica de window y WorkerGlobalScope
vía IRuntimeGlobalBridge.

2.1.2. GetLocalStorageSafeReference.ts: Guardia !DetermineServerRuntime(), try/catch y
predicado isValidStorageBridgeAction.

2.1.3. PersistTelemetrySignalsToLocalStorage.ts: Conectado PruneTelemetryCacheStrategy,
validación Zod y cuota 5 MiB.

2.1.4. PruneTelemetryCacheStrategy.ts: Corregido edge case slice(-0) (length === 150),
pasada única con ReadonlySet y protección Date.parse.

2.1.5. EncryptTelemetryMetadataSnapshot.ts: Restringido a servidor
(DetermineServerRuntime()), HKDF-SHA256 y Base64 por bloques (8192).

2.1.6. TelemetryBackgroundProcessor.worker.ts: Desacoplado de cifrado servidor (Worker
puro PERFORM_FORENSIC_HASH).

2.1.7. IdentifyComputationRuntime.ts: Unificado delegando en DetermineServerRuntime().

2.1.8. libs/core/telemetry/package.json: "version": "1.6.2" y purga de "Bunker Core".

2.1.9. libs/core/telemetry/tsconfig.json: Purgado "references" preservando "include".

2.1.10. PrimaryStorageConfiguration.ts: Creada constante canónica
PRIMARY_STORAGE_CONFIGURATION (VAULT_KEY, 5 MiB, 100).

2.1.11. ClearPrimaryTelemetryVaultAction.ts: Creada acción canónica con
PRIMARY_STORAGE_CONFIGURATION y try/catch.

2.1.12. RegisterClientVisibilityFlushSensor.ts: Creado sensor canónico con guardia en
addEventListener.

2.1.13. PersistTelemetrySignalsToLocalStorage.ts: Migrado a
PRIMARY_STORAGE_CONFIGURATION.

2.1.14. RetrieveTelemetryBatchFromLocalStorage.ts: Migrado a
PRIMARY_STORAGE_CONFIGURATION, try/catch en getItem y pasada única.

2.1.15. SynchronizeTelemetryBufferAction.ts: Migrado a ClearPrimaryTelemetryVaultAction
y atomizado (complexity <= 4).

2.1.16. LogTransportDriver.ts: Migrado a RegisterClientVisibilityFlushSensor y atomizado
(complexity <= 3).

2.1.17. libs/core/telemetry/src/index.ts: Exposición nominal directa de
ClearPrimaryTelemetryVaultAction y alias transicional
@deprecated ClearSovereignTelemetryVaultAction.

2.1.18. Cierre físico y purga de telemetry: Eliminación física ejecutada de
ClearSovereignTelemetryVaultAction.ts, SovereignStorageConfiguration.ts y
RegisterSovereignLastBreathSensor.ts, y reescritura íntegra de README.md bajo
OEDP-V18.1.
Paquete 2.2: @floripa-dignidade/exceptions (COMPLETADA — 5/5)

2.2.1. libs/core/exceptions/src/index.ts: Exportación nominal de
TExtendedHttpErrorCategoryLiteral y limpieza de comentarios heredados.

2.2.2. src/lib/i18n/ (ExceptionsI18n.schema.ts + 3 JSONs): Cobertura completa 10/10 de
los códigos de ErrorCodeSchema, eliminación de "Neural Sentinel" y TSDoc saneado.

2.2.3. libs/core/exceptions/package.json: Sincronizada "version": "1.3.2" y descripción
purgada bajo ISO/IEC 11179 & 25010.

2.2.4. tsconfig.json & tsconfig.lib.json: Retirado "references" en tsconfig.json
manteniendo "include" para Project Service; corregido "../../../../dist" ->
"../../../dist" e incluido "src/**/*.json" en tsconfig.lib.json.

2.2.5. libs/core/exceptions/README.md: Reescrito íntegramente bajo OEDP-V18.1 e
ISO/IEC 11179.
Paquete 2.3: @floripa-dignidade/environment-validator (COMPLETADA — 6/6)

2.3.1. GatherEnvironmentMetadata.ts: Unificado parámetro opcional
correlationIdentifier?: string vía ResolveCorrelationIdentifier, reemplazados casteos as
por .parse(), sellado Object.freeze y purgado Zenith.

2.3.2. ValidateEnvironmentContract.ts & puente ValidateEnvironmentAduana.ts: Extraído
orquestador canónico ValidateEnvironmentContract.ts propagando correlationIdentifier,
sellando Object.freeze y convirtiendo ValidateEnvironmentAduana.ts en puente nominal
@deprecated.

2.3.3. EnvironmentTokens.schema.ts & Environment.schema.ts: Mensajes genéricos en
PostgresUniformResourceLocatorSchema, .describe() en ResendApiKeySecretSchema y
transición dual determinista EMERGENCY_SECURITY_TOKEN /
@deprecated SOVEREIGN_EMERGENCY_TOKEN.

2.3.4. libs/core/environment-validator/src/index.ts: Exportación directa de
ValidateEnvironmentContract manteniendo @deprecated ValidateEnvironmentAduana y purga de
"almas lingüísticas".

2.3.5. ReportEnvironmentIntegrityViolation.ts & src/lib/i18n/: Reemplazo de casteos as
por .parse(), Object.freeze, ResolveCorrelationIdentifier y purga de metáforas en
EnvironmentLinguisticDictionary.schema.ts y los 3 JSONs (pt-BR, es-ES, en-US).

2.3.6. Cierre de paquete: package.json (1.3.1, sin "Bunker Core"), project.json
(--noEmit sin dist/out-tsc/), tsconfig*.json (Source-First puro) y README.md
reescrito bajo OEDP-V18.1 con diagrama mermaid.
Paquete 2.4: @floripa-dignidade/analytics (COMPLETADA — 5/5)

2.4.1. EmitAnalyticsSignal.ts: Identificadores validados con
ModuleIdentifierSchema.parse / OperationCodeSchema.parse, SIGNAL_CATALOG_MAPPING sellado
con Object.freeze y purga de "Neural Sentinel".

2.4.2. TransmitAnalyticsBeacon.ts & captureAnalyticsEvent.ts: Envío con Blob
application/json en sendBeacon, guardia AbortSignal.timeout(5000), evaluación del
retorno boolean (emitiendo FAILED), ResolveCorrelationIdentifier y purga de metáforas.

2.4.3. AnalyticsEvent.schema.ts & AnalyticsI18n.schema.ts: capturedAtMilliseconds con
.finite().nonnegative() + .describe() preservando .unwrap() para
/api/analytics/events, .readonly() en subobjetos errors/logs y purga léxica.

2.4.4. libs/core/analytics/src/index.ts: Reemplazado export * por exportaciones
nominales explícitas bajo OEDP-V18.1.

2.4.5. Cierre de paquete: package.json, project.json (--noEmit), tsconfig*.json
(Source-First puro) y README.md (type:logic, OEDP-V18.1).
Paquete 2.5: @floripa-dignidade/resend-provider (COMPLETADA — 5/5 VERIFICADOS EN DISCO)

2.5.1. ResendEmail.schema.ts: Validación validateResendSenderAddressAction (correo puro
y formato RFC "Nombre <correo@dominio>"), .trim() + .min(10) en securityApiKeySecret,
emailSubjectLiteral ampliado a max(200), .describe() completos y purga léxica.

2.5.2. AuditResendHealthProbe.ts: .safeParse() contenido (emite CRITICAL y retorna
false sin fugar secretos), ResolveCorrelationIdentifier, .parse() sin casteos as y
timeout SRE explícito (8_000 ms con clearTimeout).

2.5.3. SendTransactionalEmail.ts: .safeParse()
→
→
 ValidationException,
ResolveCorrelationIdentifier, .parse() sin casteos as, timeout SRE explícito
(10_000 ms con clearTimeout), maskEmailAddressLiteral y purga léxica.

2.5.4. libs/core/communication-providers/resend/src/index.ts: Exportaciones nominales
explícitas, CORE_RESEND_PROVIDER_VERSION = '1.1.0' y cabecera OEDP-V18.1.

2.5.5. Cierre de paquete: package.json (1.1.0 sin "Bunker Core"), project.json
(--noEmit), tsconfig*.json (Source-First puro con "src/**/*.json"), README.md bajo
OEDP-V18.1, CONTEXT-communication-providers.md + updates/ sellados (nota: el directorio
vacío libs/core/communication-providers/others/ permanece en árbol para limpieza menor de
carpetas vacías).
Paquete 2.6: @floripa-dignidade/routing (COMPLETADA — 6/6)

2.6.1. CalculateRouteRedirection.ts: Límites (?:\/|$), normalización de raíz sin barra
final y preservación de search (query params) y hash.

2.6.2. ValidateRouteAuthority.ts: Límites (?:\/|$), retiro de rol legado
'INFRASTRUCTURE_SOVEREIGN_AUDITOR', evaluación jerárquica ordinal RBAC (100..0
Fail-Closed) y ResolveCorrelationIdentifier.

2.6.3. GlobalRequestOrchestrator.ts: Supresión de doble emisión CRITICAL en bloque
catch mediante reporte único ReportForensicException.

2.6.4. libs/core/routing/src/index.ts: Exportaciones nominales explícitas y
CORE_ROUTING_VERSION = '1.1.2'.

2.6.5. RoutingSensorRegistry.ts, ApplyLinguisticRedirection.ts,
RouteAuthorityManifesto.ts, RoutingGlobalConfiguration.ts, DetermineDeviceLocale.ts &
ValidateLinguisticContract.ts: Purgados SWARM_SENSORS_PIPELINE
(EDGE_ROUTING_SENSORS_PIPELINE), LINGUISTIC_SOVEREIGNTY (BCP47_LOCALE_PREFIX_ENFORCED),
aliases @deprecated, casteos as, y sellados .parse() + Object.freeze.

2.6.6. Cierre de paquete: .readonly() en clientMetadata (RoutingContext.schema.ts),
validación RoutingContextSchema en InitializeRoutingContext.ts, Object.freeze en
AnalyzeRequestMetadata.ts, MiddlewareHandler.schema.ts, package.json, project.json
(--noEmit), tsconfig*.json (Source-First puro) y README.md (src/proxy.ts bajo
OEDP-V18.1).
OLA 3: COMPONENTES Y UTILIDADES COMPARTIDAS (libs/shared/, 5 PAQUETES — COMPLETADA 5/5)

3.1. @floripa-dignidade/shared-design-system (4/4): DesignSystem.schema.ts
(schemaVersion: '1.3.1', .readonly() en tokens), ColorPalette.tokens.ts (13 tokens
oficiales ADR 0029 validados con ColorHexSchema.parse + Object.freeze), src/index.ts
(congelamiento profundo + nominales), package.json (1.3.1), project.json (lint +
cache: true + --noEmit), tsconfig*.json (Source-First puro), README.md
(OEDP-V18.1) y CONTEXT-design-system.md + updates/.

3.2. @floripa-dignidade/shared-ui-contracts (4/4): .readonly() y .describe() en
AriaContract, UiPrimitives, GlobalBrandLogo, NewsletterForm, CompositeUi,
MainNavigationHeader y NewsletterFormI18n; defaults pt-BR +
IGlobalSearchWidgetPropertiesInput en GlobalSearchWidget.schema.ts; src/index.ts nominal
(1.3.1); package.json (1.3.1), project.json (--noEmit + cache: true),
tsconfig*.json (Source-First sin React/DOM + "src/**/*.json"), README.md y
CONTEXT-ui-contracts.md + updates/.

3.3. @floripa-dignidade/shared-ui-foundry (6/6):
Aparatos 1–3B: GlobalBrandLogo (ruta localizada + memoización + .parse),
GlobalSearchWidget (queryLengthQuantity + IGlobalSearchWidgetPropertiesInput +
SearchFeedbackPanel 'use client'), MainNavigationHeader + MobileNavigationDrawer (cierre
por enlaces/backdrop/Escape, <div> semántico, telemetría false -> true, etiquetas
localizadas) y átomos/hooks de header con .parse() + Object.freeze.
Aparato 4: NewsletterSubscriptionForm.tsx y newsletter-form/* (.parse() sin casteos as,
memoización directa en useMemo, timeout 10s + abort NEWSLETTER_GATEWAY_TIMEOUT,
'use client' en línea 1 de NewsletterInfrastructureAlert.tsx, externalClassName en
GlobalActionButton, purga léxica y accesibilidad WCAG).
Aparato 5: src/index.ts (1.2.0 purgado), package.json ("1.2.0", retiradas dependencias
sin uso directo @floripa-dignidade/shared-state-store, clsx, tailwind-merge),
tsconfig*.json ("module": "Preserve", "src/**/*.json", cero outDir), README.md y
CONTEXT-ui-foundry.md + updates/.

3.4. @floripa-dignidade/shared-state-store (3/3):
Aparato 1: Paridad 9/9 entre PersistedStateSnapshotSchema y StatePersistenceFilter
(excluyendo isNetworkOnlineBoolean), migración interna hacia IGlobalInfrastructureStore,
.parse() y Object.freeze en emisores/migrador.
Aparato 2: Validación UUID/int en createGovernanceSlice (DelegateVotingMandateAction /
RevokeVotingMandateAction + aliases @deprecated), validación/acotado [0, 1] con
advertencia SRE en createReputationSlice, timestamp inicial determinista en
createPresenceSlice y .parse() + Object.freeze en createSyncSentrySlice.
Aparato 3: PersistenceGuardian y usePresenceSentry endurecidos
(IGlobalInfrastructureStore, { passive: true }), src/index.ts nominal (1.1.0),
package.json, project.json (--noEmit), tsconfig*.json (Source-First con
"src/**/*.json"), README.md y CONTEXT-state-store.md + updates/.

3.5. @floripa-dignidade/shared-utility (3/3):
Aparato 1: Retiradas X-Powered-By y X-XSS-Protection en GlobalSecurityHeaders.json,
.trim() defensivo en ApplyCitizenNameMask / ApplyElectronicMailMask, .parse() +
ResolveCorrelationIdentifier + Object.freeze en MaskSovereignIdentity.ts y purga léxica.
Aparato 2: Eliminado doble reporte CRITICAL / ReportForensicException y atomizados
PersistMultimediaEvidence y ExecuteCloudStorageUpload (<= 150 líneas); soporte
PUBLIC/AUTHENTICATED en BuildStorageAccessUrl y guardas/purga en storage/.
Aparato 3: Creado entrypoint servidor src/server.ts
(@floripa-dignidade/shared-utility/server en package.json, tsconfig.base.json y
apps/*/tsconfig.app.json), dejado src/index.ts isomórfico (1.3.0), project.json
(--noEmit), tsconfig*.json (Source-First), redactado README.md y actualizada
CONTEXT-utility.md + updates/.
OLA 4: MOTORES ALGORÍTMICOS Y COGNITIVOS (libs/engines/, 8 PAQUETES — COMPLETADA 8/8)

4.1. @floripa-dignidade/data-ingestion-engine (100% cerrado): Retiradas
@floripa-dignidade/territorial-engine y environment-validator de package.json,
normalizada cabecera X-Floripa-Correlation-ID en FetchRemoteFiscalRecordsAction.ts,
adoptado ResolveCorrelationIdentifier en SyncMunicipalityExpenditure.ts, purgados
comentarios heredados, sellado .readonly() en periodRange, alineado project.json
(--noEmit) / tsconfig*.json y creado README.md.

4.2. @floripa-dignidade/financial-ingestion-engine (100% cerrado): Añadido
?on_conflict=... en TransmitFinancialBatch.ts, migrado ValidateEnvironmentAduana() ->
ValidateEnvironmentContract(), protegido BrazilianCurrencyParserSchema ante decimales con
punto, parametrizada entidad/proyecto y alineado v1.2.0.

4.3. @floripa-dignidade/impact-analytics-engine (100% cerrado): Corregida fórmula de
consenso en AggregateTerritorialSentiment.ts (CalculateCommunityConsensus), exportados
sub-motores y esquemas en src/index.ts, unificados umbrales de anomalía y corregida búsqueda
territorial.

4.4. @floripa-dignidade/health-analysis-engine (100% cerrado): Propagados
correlationIdentifier y opciones en IntelligenceProviderFactory, activado failover
automático con ExecuteInferenceWithFailover, unificada factoría i18n
CreateBaseLanguageDictionaryResolver y soportada salida estructurada JSON.

4.5. @floripa-dignidade/health-monitor (100% cerrado): Saneado ResolveHealthMonitorDictionary,
añadido AbortSignal opcional en ExecuteProbeWithTimeoutGuard y consolidada señal única SRE
en estado DOWN.

4.6. @floripa-dignidade/search-engine (100% cerrado): Propagado correlationIdentifier
en FilterSearchIndexByAuthority, validado maximumResultsLimitQuantity en entrada, conectada
ponderación con discoveryRelevanceWeightScore y actualizado README.md.

4.7. @floripa-dignidade/adversarial-simulation-engine (100% cerrado): Fuzzing estructural
de propiedades internas en ZodObject (FuzzZodObjectProperties.ts), reprobación ante
brechas HIGH_RISK y validación temprana de outputDirectoryLiteral.

4.8. @floripa-dignidade/context-snapshot-engine (100% cerrado): Retirada dependencia sin
uso @floripa-dignidade/contracts, preview ampliado de .docs-projects/, soporte
multi-declaradores en AST y atomización <= 150 líneas en todos los aparatos.
OLA 5: MÓDULOS DE DOMINIO CÍVICO Y TERRITORIAL (libs/modules/, 8 PAQUETES — 3/8)

5.1. @floripa-dignidade/identity (100% cerrado): Declarado @floripa-dignidade/contracts
en package.json, migrado ValidateInfrastructureAdministrativeAuthority a Web Crypto
subtle y EMERGENCY_SECURITY_TOKEN, corregido masking LGPD de UUID en
SynchronizeIdentityAuthority, retirado MapAuthorityToLedgerRecord.ts y creada suite espejo
tests/src/lib/modules/identity/IdentityModule.spec.ts.

5.2. @floripa-dignidade/interaction-engine (100% cerrado): Acotado score [0..1] hacia
shared-state-store en usePublicReaction (NormalizeOptimisticImpactScore), migrado a
IGlobalInfrastructureStore, admitidas rutas relativas /api/..., timeout 8s y correlación
en TransmitPublicReactionToCloud, persistida cola offline y creada suite espejo
tests/src/lib/modules/interaction-engine/usePublicReaction.spec.ts.

5.3. @floripa-dignidade/messaging-engine (100% cerrado): Consultas y agregadores
endurecidos con AbortSignal.timeout(8000), ValidateEnvironmentContract y reporte forense
único; hook usePresenceTransmissionConnector nivelado con IGlobalInfrastructureStore y
CalculatePresenceStateSignature; src/index.ts nivelado a v1.8.0 con exportaciones
nominales explícitas; package.json sincronizado sin dependencia espuria de
shared-ui-foundry; README.md reescrito bajo OEDP-V18.1.
[►] 5.4. @floripa-dignidade/reputation-engine (PRÓXIMO TURNO INMEDIATO): Corregir parseo de
observation JSON estructurado en AnalyzeEvaluationVeracity (eliminando lectura de
metadata['veracityAuditOutput']), exportar PublicEvaluationSubmissionResultSchema en
src/index.ts y purgar ValidatePublicEvaluationAduana.

5.5. @floripa-dignidade/territorial-engine: Añadir ?on_conflict=ibge_id en
ExecuteTerritorialUpsertAction.ts, preservar GlobalBaseException en orquestador, purgar
lastSovereignSyncTimestampISO, crear README.md y eliminar directorio stub vacío
libs/engines/territorial/.

5.6. @floripa-dignidade/newsletter: Añadir hipervínculo clicable de activación en
GenerateDoubleOptInEmailHtml.ts, manejo idempotente 409 en
InsertPendingSubscriberRecord.ts para correos en PENDING_VERIFICATION y purgar
'verificación soberana'.

5.7. @floripa-dignidade/whatsapp-communication-service: Usar
MaskSensitivePhoneIdentifier en lugar de 'BRAZILIAN_DOCUMENT' para teléfonos E.164,
reportar estados inválidos en ProcessWhatsAppChangeValue y propagar correlationIdentifier
a NormalizeWhatsAppDeliveryStatus.

5.8. @floripa-dignidade/social-media: Implementar esquemas Zod (SocialMediaPostSchema),
alinear tsconfig.lib.json (Source-First puro), o definir su conservación como stub
documentado.
OLA 6: APLICACIONES, GATEWAYS EDGE, QA-MIRROR Y RAÍZ (0/4)

6.1. apps/floripa-dignidade:
Conectar ValidateObservatoryAccess.ts a la verificación de cookie __Host-fd_portal_session
(VerifyPortalSessionToken).
Añadir Rate Limiting y validación Origin/Referer en POST /api/analytics/events y
POST /api/telemetry/ingest.
Sustituir comparación === por crypto.timingSafeEqual en ValidateWhatsAppHandshake.ts.
Propagar correlationIdentifier en newsletter/subscribe, newsletter/confirm y
whatsapp/webhook.
Ejecutar pnpm weaver:build para incorporar prensa y denuncia (30 silos en total).
Materializar activos gráficos en public/ (/brand/*, /meta/*, /manifest.webmanifest),
alinear robots.txt a rutas reales, crear src/app/sitemap.ts, sincronizar <html lang>
dinámico por [locale] y montar <Footer> global.
Conectar CTAs de FrontpageHero, botones de donación (HEADER_DONATE_CTA,
MOBILE_DRAWER_DONATE_CTA), LanguageSwitcher con ACTIVE_LOCALES_ENTRIES_COLLECTION,
exportación en ObservatoryHeader y búsqueda real /api/search en GlobalSearchWidget, y
consolidar cargadores i18n duplicados mediante función genérica simple.

6.2. apps/content-manager-system:
Filtrar OrganizationsAccessPolicy.read a operationalStatusLiteral === 'ACTIVE' para
visitantes anónimos y revisar MediaVaultAccessPolicy.read.
Restringir images.remotePatterns (hostname: '**') a hosts HTTPS autorizados y aplicar
GlobalSecurityHeaders.json en next.config.js.
Proveer activos gráficos faltantes en public/ (/brand/favicon*, /meta/opengraph-image.png)
y parametrizar URL del portal en CmsAuthenticatedDashboard.tsx.
Limpiar package.json (identity sin uso), tsconfig.app.json (purgar dist/out-tsc/) y
tsconfig.json.

6.3. tests/ (@floripa-dignidade/qa-mirror):
Resolver el build roto retirando el target build de project.json y main/exports de
package.json (sin stub artificial).
Declarar dependencias omitidas en package.json (telemetry, context-snapshot-engine,
identity, interaction-engine, messaging-engine, typescript, identity-obj-proxy).
Alinear coverageDirectory con project.json (coverage/tests/qa-mirror) y acotar
temporalmente collectCoverageFrom mientras crecen las suites espejo hacia los 33 workspaces.
Reubicar ExtractTelemetryIngestBatch.spec.ts bajo tests/src/apps/floripa-dignidade/
(eliminando disable de límites Nx).
Validar tsconfig.spec.json --noEmit en typecheck y reparar bloque Markdown en
tests/README.md.

6.4. Gobernanza en Raíz (.github/, .husky/, .lintstagedrc.json, eslint.config.mjs):
Retirar archivo ajeno .github/workflows/articulo-discursos-odio.md, migrar
SOVEREIGN_EMERGENCY_TOKEN -> EMERGENCY_SECURITY_TOKEN en ci.yml / .env.example y
actualizar rótulo (33/33) en ci.yml.
Purgar carga deprecada _/husky.sh en .husky/commit-msg y pre-push, consolidar
verificaciones de .husky/*.md bajo bandera configurable y migrar .lintstagedrc.json a
pnpm exec.
Depurar scripts/src/purge-rogue-emissions.ts ([ZENITH SENTRY]) y build-auditor
(dist/out-tsc obsoleto).
Retirar directorios vacíos sin uso en libs/ (libs/core/communication-providers/others/,
libs/engines/territorial/, libs/contracts/src/lib/{pmf,social}/, etc.).
Reducir progresivamente max-lines en eslint.config.mjs desde 1000 hacia 300.
Ejecutar Fase 7 (purga física de los 26 archivos en
.docs/99-archivo-legado-para-purga/).
PRE-VUELO CLOUD, AUDITORÍA ACTIVA Y CERTIFICACIÓN EN PRODUCCIÓN

Migraciones maestras 00_migration_master_schema.sql, 02_ecosystem_operational_ledgers.sql
y 03_payload_cms_schema.sql aplicadas en Supabase PostgreSQL 17 (sa-east-1).

Añadir 'GOOGLE_GEMINI_COGNITIVE_INFERENCE' a InfrastructureProviderIdentifierSchema y
soportar SUPABASE_DB_ROOT_CERT_PEM en ExecutePostgresSocketHandshake.ts.

Renovar credenciales cloud en .env y Vercel (GOOGLE_GEMINI_API_KEY, HUGGING_FACE_ROUTER)
y re-certificar pnpm audit:infrastructure en verde.

Actualizar SupabaseExpectedResourcesCatalog.ts a 20 tablas (citizen_users_sessions,
payload_kv + isRlsRequiredBoolean: true en CMS), ejecutar bootstrap del primer
administrador en CMS y re-certificar pnpm db:audit:resources.

Ejecutar preflight estricto en local:
Bash
pnpm purge:emissions:ci
pnpm audit:workspace
pnpm format:check
pnpm weaver:build
pnpm prepush:check
pnpm preflight
pnpm build:portal
pnpm build:cms

Desplegar en Vercel con builds verdes en ambos proyectos (floripa-dignidade-portal y
content-manager-system).

Ejecutar smoke testing funcional en producción (rutas en 3 idiomas, formulario newsletter,
confirmación por correo Resend, Observatorio enmascarado, login y subida S3 en CMS, handshake
WhatsApp).
PROTOCOLO DE CONTINUIDAD PARA EL SIGUIENTE TURNO
Estado Exacto Actual:
Fases Documentales 0–6 al 100%; Ola 1 (contracts), Nivelación Pre-Ola 2, Ola 2
(libs/core/ 6/6 paquetes, 45/45 aparatos), Ola 3 (libs/shared/ 5/5 paquetes,
20/20 aparatos) y Ola 4 (libs/engines/ 8/8 paquetes) completadas al 100%.
Ola 5 en curso: 5.1. identity [x], 5.2. interaction-engine [x], 5.3. messaging-engine
[x].
Próxima tarea inmediata serial:
Ola 5.4 — @floripa-dignidade/reputation-engine
(libs/modules/reputation-engine/):
Corregir en AnalyzeEvaluationVeracity.ts el parseo de observation JSON estructurado desde
BrainOrchestrator (health-analysis-engine), eliminando la lectura de la clave inexistente
metadata['veracityAuditOutput'] (que causaba que el 100% de las evaluaciones cayeran en
FLAG_FOR_REVIEW).
Exportar PublicEvaluationSubmissionResultSchema e IPublicEvaluationSubmissionResult en
src/index.ts.
Purgar el término y archivo @deprecated ValidatePublicEvaluationAduana.ts migrando hacia el
validador canónico ValidatePublicEvaluationContract.ts.
Sellar .readonly() integral en esquemas e i18n/, reducir archivos > 150 líneas, alinear
package.json, project.json (--noEmit) y tsconfig*.json (Source-First puro), crear
README.md bajo OEDP-V18.1 y actualizar CONTEXT-reputation-engine.md + updates/.
```
