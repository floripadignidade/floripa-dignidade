# 07. PROMPT GRANULAR: ACTUALIZACIÓN DE ESTRATEGIA INSTITUCIONAL, BACKLOGS, BASE DE DATOS, QA Y BITÁCORA HISTÓRICA

**Identificador:** FD-PROMPT-GRANULAR-07  
**Protocolo:** OEDP-V18.1  
**Prompt Maestro Padre:**
`.docs/05-prompts-actualizacion-ia/00_prompt_maestro_auditoria_documental.md`  
**Raíz Oficial del Monorepo:**
`C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade`

---

## 1. OBJETIVO Y ALCANCE DOCUMENTAL

Auditar, depurar y nivelar **uno a uno** los artefactos estratégicos, operativos e históricos
residentes en `.docs/03-estrategia-y-planificacion/` y `.docs/04-registro-historico/`, así como
coordinar las compuertas cruzadas de Fase 6 (`tests/`, `.docs-projects/`) y Fase 7 (purga controlada
de `.docs/99-archivo-legado-para-purga/`):

1. `.docs/03-estrategia-y-planificacion/institucional/01_evolucion_institucional_osc_mrosc.md`
   _(Actualizar)_
   - Estandarizar a la plantilla de 6 secciones, enlazar la gobernanza multi-tenant real
     (`OrganizationsCollection` en CMS e `identidad/page.tsx`) y clasificar `[IMPLEMENTADO]` /
     `[PARCIAL]` / `[PROYECTADO]`.
2. `.docs/03-estrategia-y-planificacion/institucional/02_requerimientos_tecnicos_y_financiamiento.md`
   _(Actualizar)_
   - Estandarizar a la plantilla de 6 secciones y alinear Tier 1 (`data-ingestion-engine` +
     `financial-ingestion-engine`), `impact-analytics-engine`, `health-analysis` y brechas
     pendientes de ingesta genérica/multi-tenant.
3. `.docs/03-estrategia-y-planificacion/institucional/03_integracion_oidc_gov_br.md` _(Actualizar)_
   - Mantener estado `[PROYECTADO]` enlazándolo explícitamente con `@floripa-dignidade/identity`
     (`SignPortalSessionToken`, `VerifyPortalSessionToken`, `IdentityTrustLevelEnum`) y
     `ValidateObservatoryAccess.ts`.
4. `.docs/03-estrategia-y-planificacion/backlogs-y-evolucion/01_backlog_operativo_pre_vuelo.md`
   _(Reconstruir)_
   - Purgar tareas ya ejecutadas (`database/00..03`, `/error`, `/unauthorized`, `/identidad`,
     `/transparencia`, `/prensa`, `/denuncia`, `/api/analytics/events`, `/api/telemetry/ingest`,
     `33/33` workspaces) y reflejar únicamente las brechas reales verificadas en producción,
     `public/`, secretos, `tests/` y código.
5. `.docs/03-estrategia-y-planificacion/backlogs-y-evolucion/02_plan_provisionamiento_base_de_datos_supabase.md`
   _(Actualizar)_
   - Marcar como ejecutados los pasos ya certificados en `reports/supabase/` (`2026-11-18`: `3/3`
     migraciones aplicadas, `isFullyProvisionedBoolean: true`), conservando únicamente las brechas
     reales de `SupabaseExpectedResourcesCatalog.ts` y futuras tablas de dominio.
6. `.docs/03-estrategia-y-planificacion/backlogs-y-evolucion/03_mejoras_evolutivas_futuras.md`
   _(Actualizar)_
   - Purgar metáforas (`Búnker`, `Aduana de ADN`, `Neural Sentinel`, `SovereignReportGenerator`) del
     roadmap de `visual-text-engine`, consolidar el plan evolutivo técnico del ecosistema y alinear
     al formato de 6 secciones.
7. `.docs/04-registro-historico/BITACORA.md` _(Sanear y Actualizar)_
   - Eliminar la duplicación íntegra de `HITO 01` a `HITO 04`, formatear el bloque crudo insertado
     entre `HITO 09` y `HITO 10`, e incorporar los hitos posteriores al `2026-11-17` (provisión SQL
     `2026-11-18`, `context-snapshot-engine`, endpoints `telemetry/ingest` + `analytics/events`,
     rutas `/prensa` + `/denuncia`, suites espejo `tests/` y reorganización `.docs/`).

---

## 2. PRECONDICIÓN DE EVIDENCIA (SNAPSHOT GRANULAR OBLIGATORIO)

Antes de editar cualquiera de los 7 documentos anteriores, verifica que dispongas en tu sesión
activa del snapshot granular (`_granular-snapshoots/targets-list.txt`) con estas rutas exactas:

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\database
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\reports\conformance\workspace-conformance-audit-report.json
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\reports\infrastructure\infrastructure-secrets-audit-report.json
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\reports\supabase\connection-diagnostic-report.json
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\reports\supabase\provisioning-report.json
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\reports\supabase\database-dump-snapshot-report.json
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\reports\supabase\resources-audit-report.json
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\tests
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\tools\src\lib\supabase-auditor
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\tools\src\lib\infrastructure-auditor
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\tools\src\lib\workspace-conformance
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\tools\src\lib\build-auditor
```

_(Solicita adicionalmente `.docs/03-estrategia-y-planificacion/`,
`.docs/04-registro-historico/BITACORA.md` y `.docs-projects/` si no se encuentran en el contexto
activo)._

---

## 3. LÍNEA BASE DE VERDAD Y BRECHAS VERIFICADAS EN CÓDIGO (OBLIGATORIO DOCUMENTAR)

Al redactar cada documento de `.docs/03-estrategia-y-planificacion/` y
`.docs/04-registro-historico/`, contrasta la documentación previa contra estos hechos reales
observados:

### 3.1. Base de Datos (`database/*.sql`) y Reportes Supabase (`reports/supabase/*`)

- `[IMPLEMENTADO]` **Esquemas SQL Idempotentes Aplicados (`provisioning-report.json`
  `2026-11-18T02:16:16Z`):**
  - `00_migration_master_schema.sql`: extensiones `uuid-ossp` y `pgcrypto` en `extensions`,
    `public.ecosystem_schema_migrations`, `public.citizen_identities_ledger` (RLS Fail-Closed +
    trigger `trg_citizen_identity_update_timestamp` `SECURITY INVOKER`).
  - `02_ecosystem_operational_ledgers.sql`: los `9` ledgers operacionales (`newsletter_subscribers`,
    `system_telemetry_logs`, `system_notifications_ledger`, `direct_messages_ledger`,
    `user_presence_ledger`, `communication_groups_ledger`, `group_memberships_ledger`,
    `territorial_master_data`, `project_financial_ledger`) + RLS Fail-Closed + bucket `media-vault`
    (público, `15 MiB`, MIME allowlist).
  - `03_payload_cms_schema.sql`: las `10` tablas de Payload CMS (`organizations`, `citizen_users`,
    `citizen_users_sessions`, `media_vault`, `payload_kv`, `payload_locked_documents*`,
    `payload_preferences*`, `payload_migrations`), `2` enums, `REVOKE ALL` de `anon`/`authenticated`
    y `RLS` habilitado en todas.
- `[IMPLEMENTADO]` **Estado Vivo Certificado (`2026-11-18`):**
  - `connection-diagnostic-report.json`: `isOverallConnectionHealthyBoolean: true`
    (`PostgreSQL 17.11` pooler `aws-0-sa-east-1.pooler.supabase.com:6543` 298ms; PostgREST 200;
    Storage 200).
  - `resources-audit-report.json`: `isFullyProvisionedBoolean: true` (`20` tablas en `public`, `0`
    faltantes, `0` alertas RLS).
  - `database-dump-snapshot-report.json`: `isLgpdPiiMaskingAppliedBoolean: true`, `3` filas en
    `ecosystem_schema_migrations`, `6` filas en `system_telemetry_logs` (hashes `[OMITTED_SECRET]`)
    y `0` filas en el resto de tablas (incluyendo `citizen_users = 0`, aún sin bootstrap de primer
    administrador).
- `[BRECHA_DETECTADA]` **Desajuste en `SupabaseExpectedResourcesCatalog.ts`:** Lista `19` tablas
  esperadas omitiendo `citizen_users_sessions` y `payload_kv` (sí creadas por
  `03_payload_cms_schema.sql` y presentes en `resources-audit-report.json`), y marca
  `isRlsRequiredBoolean: false` para las tablas CMS pese a que `03_` sí habilita RLS en todas ellas.
- `[PROYECTADO]` **Tablas y Triggers aún sin DDL:** Faltan tablas para `reputation-engine`
  (`citizen_reputation_ledgers`), `interaction-engine`, `impact-analytics-engine`, denuncias
  cívicas, colecciones editoriales CMS (ADR 0034: `municipal_secretariats`, `news_articles`) y
  `social-media` (`social_media_campaigns`), así como políticas `storage.objects` y triggers
  `BEFORE UPDATE` en `direct_messages_ledger` / `group_memberships_ledger`.

### 3.2. Auditorías de Conformidad, Infraestructura y Build (`reports/` + `libs/tools/`)

- `[IMPLEMENTADO]` **`workspace-conformance-audit-report.json` (`2026-11-19`):** `33/33` workspaces
  conformantes (`isMonorepoFullyAlignedBoolean: true`, `0` violaciones).
  - `[BRECHA_DETECTADA]` `AuditWorkspaceConformance.ts` usa `process.cwd()` en lugar de
    `ResolveWorkspaceRootDirectory()`, y no inspecciona drift de `dependencies` omitidas en
    `package.json` ni duplicación de `paths` en `tsconfig.app.json`.
- `[BRECHA_DETECTADA]` **Reporte de Secretos Cloud Desactualizado
  (`reports/infrastructure/infrastructure-secrets-audit-report.json` `2026-11-14`):**
  - Refleja sondas anteriores (`isInfrastructureFullyOperationalBoolean: false`, `gemini-1.5-flash`
    400, `Phi-3-mini-4k-instruct` 400, Resend 401), aunque el código de sondas ya evolucionó a
    `gemini-3.8-flash`, `Qwen/Qwen2.5-7B-Instruct` en `router.huggingface.co/v1/chat/completions` y
    `TriageResendProbeResponse.ts` (`restricted_api_key`). Requiere re-ejecutar
    `pnpm audit:infrastructure` en entorno con `.env` actualizado.
  - Además, `InfrastructureProviderIdentifierSchema` (`CloudInfrastructureAuditReport.schema.ts`) no
    incluye `'GOOGLE_GEMINI_COGNITIVE_INFERENCE'`, causando que `AuditGoogleGeminiCognitiveProbe.ts`
    y `TriageGeminiProbeResponse.ts` emitan
    `providerIdentifier: 'HUGGING_FACE_COGNITIVE_INFERENCE'`.
  - `ExecutePostgresSocketHandshake.ts` usa `rejectUnauthorized: false` fijo sin considerar
    `SUPABASE_DB_ROOT_CERT_PEM`; `AuditCloudInfrastructureSecrets.ts` usa `process.cwd()`.
- `[BRECHA_DETECTADA]` **`build-auditor` (`AuditExceptionsBuildArtifacts.ts`):** Mantiene silo
  `build-auditor/i18n/` (`BuildAuditorI18n.schema.ts` + 3 JSON) sin uso en tiempo de ejecución y
  sigue buscando `dist/out-tsc/libs/core/exceptions` pese al modelo _Source-First_ (`noEmit: true`);
  `BuildAuditReport.schema.ts` y `AuditExceptionsBuildArtifacts.ts` conservan `*Zenith*` /
  `*Bunker*` `[DEUDA_NOMENCLATURA_PARA_PURGA]`.

### 3.3. Aseguramiento de Calidad Espejo (`tests/` — `@floripa-dignidade/qa-mirror`)

- `[IMPLEMENTADO]` **Infraestructura Jest 30 + `@swc/jest` (`tests/jest.config.ts`):**
  `swcrc: false`, `configFile: false`, mapeo dinámico de alias `@floripa-dignidade/*` desde
  `tsconfig.base.json` mediante parser oficial `typescript`, soporte `jsdom` +
  `@testing-library/jest-dom` + pragma `@jest-environment node`.
- `[IMPLEMENTADO]` **6 Suites Espejo (`34` tests totales):** `GlobalBaseException.spec.ts` (4),
  `ExtractTelemetryIngestBatch.spec.ts` (6), `LogTransportDriver.spec.ts` (5),
  `ResolveCorrelationIdentifier.spec.ts` (7), `TransmitClientTelemetryBatch.spec.ts` (7) y
  `BuildGranularContextSnapshot.spec.ts` (5).
- `[BRECHA_DETECTADA]` **Build Roto y Cobertura Bloqueada:**
  - `tests/package.json` (`main`/`exports`) y `tests/project.json` (`build.options.main`) apuntan a
    `tests/src/index.ts`, **inexistente en disco** (`nx build @floripa-dignidade/qa-mirror` falla).
  - `tests/jest.config.ts` fija umbral global `80%` sobre todo `libs/**/*.{ts,tsx}` contando solo
    con 6 suites espejo; `coverageDirectory` (`coverage/tests`) difiere de `project.json` `outputs`
    (`coverage/tests/qa-mirror`); y `jest.config.ts` usa CommonJS (`require`/`module.exports`) bajo
    `"type": "module"`.
  - `tests/package.json` omite `@floripa-dignidade/telemetry`,
    `@floripa-dignidade/context-snapshot-engine`, `typescript` e `identity-obj-proxy`;
    `ExtractTelemetryIngestBatch.spec.ts` importa `apps/floripa-dignidade` saltando
    `@nx/enforce-module-boundaries`; `project.json` `typecheck` valida `tsconfig.lib.json` sin
    `--noEmit` y deja sin ejecutar `tests/tsconfig.spec.json`.

### 3.4. Estado de Estrategia, Backlogs, Bitácora e Higiene `.docs/` vs `_docs/`

- `[BRECHA_DETECTADA]` `01_backlog_operativo_pre_vuelo.md` y
  `02_plan_provisionamiento_base_de_datos_supabase.md` están desfasados frente al código y reportes
  (`18-Nov` / `19-Nov`).
- `[BRECHA_DETECTADA]` `03_mejoras_evolutivas_futuras.md` conserva terminología heredada y solo
  cubre `visual-text-engine` (excluyendo la hoja evolutiva consolidada del ecosistema).
- `[BRECHA_DETECTADA]` `.docs/04-registro-historico/BITACORA.md` duplica `HITO 01..04`, tiene bloque
  sin formato entre HITO 09 y HITO 10 y finaliza el `2026-11-17`.
- `[BRECHA_DETECTADA]` En la raíz del repositorio persiste el directorio heredado `_docs/` (`43`
  archivos) coexistiendo con `.docs/` (`59` archivos), y el tablero `.docs/TODO-DOCS.md` figura aún
  en raíz `.docs/` en vez de
  `03-estrategia-y-planificacion/backlogs-y-evolucion/04_checklist_nivelacion_documental_docs.md`.

---

## 4. INSTRUCCIONES DE EJECUCIÓN PARA LA IA CONSUMIDORA

1. **Procesamiento Serial:** Redacta y entrega **un solo documento por turno** siguiendo el orden de
   la Sección 1 (`institucional/01..03` $\rightarrow$ `backlogs-y-evolucion/01..03` $\rightarrow$
   `04-registro-historico/BITACORA.md`).
2. **Estructura Obligatoria:** Aplica la plantilla de 6 secciones de
   `00_prompt_maestro_auditoria_documental.md` (y formato cronológico limpio en `BITACORA.md`)
   usando `[IMPLEMENTADO]`, `[PARCIAL]`, `[PROYECTADO]` y `[BRECHA_DETECTADA]`.
3. **Veracidad de Backlogs:** En `01_backlog_operativo_pre_vuelo.md` y
   `02_plan_provisionamiento_base_de_datos_supabase.md`, elimina o marca `[x]` todo lo ya
   certificado en `database/`, `apps/` y `reports/supabase/`, dejando abiertos solo los bloqueantes
   y deudas reales vigentes.
4. **Cierre de Fases 6 y 7:** Antes de autorizar la purga de `.docs/99-archivo-legado-para-purga/`
   (o de `_docs/`), verifica que cada archivo receptor en `.docs/00-gobernanza-y-calidad/` y
   `.docs/01-arquitectura-tecnica/` haya sido marcado `[x]` en `.docs/TODO-DOCS.md`.

---

## 5. PROTOCOLO DE VERIFICACIÓN TERMINAL (`pnpm`)

```bash
pnpm audit:workspace
pnpm db:audit:connection
pnpm db:audit:resources
pnpm db:dump:snapshot
pnpm audit:infrastructure
pnpm test:unit
pnpm format:check
```

---

## 6. MEJORAS FUTURAS E IMPLEMENTACIÓN GRADUAL

1. **Alineación de `SupabaseExpectedResourcesCatalog.ts` y Próxima Migración `04_` (Corto Plazo):**
   Incorporar `citizen_users_sessions`, `payload_kv` y validación de `isRlsRequiredBoolean` en las
   tablas CMS; planificar `04_*.sql` para `citizen_reputation_ledgers`, denuncias, colecciones
   editoriales (ADR 0034), `storage.objects` y triggers `updated_at`.
2. **Saneamiento de `tests/` (`@floripa-dignidade/qa-mirror`) (Corto Plazo):** Resolver el
   entrypoint `tests/src/index.ts` (o retirar `build`), declarar dependencias faltantes en
   `tests/package.json`, alinear `coverageDirectory` / `tsconfig.spec.json` y modularizar el umbral
   de cobertura 80% mientras crecen las suites espejo hacia los otros `27` workspaces.
3. **Re-certificación de Infraestructura Cloud y `InfrastructureProviderIdentifierSchema` (Corto
   Plazo):** Añadir `'GOOGLE_GEMINI_COGNITIVE_INFERENCE'` en
   `CloudInfrastructureAuditReport.schema.ts`, soportar `SUPABASE_DB_ROOT_CERT_PEM` en
   `ExecutePostgresSocketHandshake.ts` y ejecutar `pnpm audit:infrastructure` con credenciales
   vigentes.
4. **Consolidación Documental Final y Retiro de `_docs/` / Cuarentena (Mediano Plazo):** Ejecutar
   Fases 2 a 7 de `.docs/TODO-DOCS.md`, actualizar los `CONTEXT-*.md` antiguos en `.docs-projects/`
   (sincronizando los hallazgos de `data-ingestion-engine`, `financial-ingestion-engine`,
   `database/` y APIs ya resueltos) y retirar `_docs/` y `.docs/99-archivo-legado-para-purga/` una
   vez verificada la cobertura al 100%.

---
