# 02. PLAN DE PROVISIONAMIENTO IDEMPOTENTE Y AUDITORÍA DE BASE DE DATOS SUPABASE

**Código:** FD-EST-DB-02 / OEDP-V18.1  
**Estado de Verificación:** AUDITADO CONTRA CÓDIGO REAL (`[IMPLEMENTADO]` en motor SQL y provisión
base `00_`/`02_`/`03_` · `[PARCIAL]` en catálogo SSOT y futuras tablas `04_`)  
**Ámbito de Aplicación:** `database/`, `package.json`, `scripts/src/provision-supabase-database.ts`,
`libs/tools/src/lib/supabase-auditor/`,
`libs/core/environment-validator/src/lib/schemas/Environment.schema.ts`,
`libs/modules/messaging-engine/`,
`apps/content-manager-system/src/infrastructure/PostgresDatabaseAdapter.ts`, `reports/supabase/`  
**Normas de Referencia:** ISO/IEC 11179 (Nomenclatura Técnica), ISO/IEC 25010 (Confiabilidad e
Idempotencia), ISO/IEC 27001 / 27701 y LGPD (Lei 13.709/2018), ADR 0015 (Cloud-Primary), ADR 0027
(`pnpm`), ADR 0031 (Aislamiento CMS vs. Ledgers).  
**Última Evidencia Auditada:** `2026-11-22` (`package.json`,
`libs/core/environment-validator/src/lib/schemas/Environment.schema.ts`,
`libs/tools/src/lib/supabase-auditor/{ProvisionInitialSupabaseDatabase,atoms/CreateSanitizedPostgresClient,probes/FetchPostgresTablesGranularAudit,constants/SupabaseExpectedResourcesCatalog}.ts`,
`scripts/src/provision-supabase-database.ts`,
`libs/modules/messaging-engine/src/lib/logic/{queries/atoms/BuildInboxQueryFilters,mutators/UpdateUserPresence,mutators/ManageGroupMembership}.ts`,
`apps/content-manager-system/src/infrastructure/PostgresDatabaseAdapter.ts`, `database/*.sql`,
`reports/supabase/*.json`)

---

## 1. Propósito Arquitectónico y Alcance

Este plan consolida la estrategia de **provisionamiento único e idempotente**, diagnóstico de solo
lectura y volcado saneado LGPD sobre **Supabase PostgreSQL 17 (`sa-east-1`)** para **Floripa
Dignidade**.

Su finalidad es garantizar que cualquier ambiente en blanco pueda inicializarse de forma
transaccional (`pg_advisory_xact_lock`, control por checksum SHA-256 en
`public.ecosystem_schema_migrations` y modo seguro `DRY_RUN` por defecto) sin colisiones entre los
ledgers operacionales (`database/*.sql`) y el motor Drizzle de Payload CMS
(`apps/content-manager-system`).

---

## 2. Mapa Real de Implementación (Estado Verificado de los 17 Pasos)

### 2.1. Fase 1: Scripts, Entorno y Diagnóstico Supabase

- [x] **Paso 01 — `package.json`:** Scripts `db:audit:connection`, `db:audit:resources`,
      `db:dump:snapshot`, `audit:infrastructure`, `db:provision:initial` (`DRY_RUN`) y
      `db:provision:apply` (`--apply`) configurados con `--env-file-if-exists=.env`.
- [x] **Paso 02 — `Environment.schema.ts`:** Incorporados `DIRECT_DATABASE_URL` y
      `SUPABASE_DB_ROOT_CERT_PEM` opcionales para conexiones DDL y verificación TLS estricta.
- [x] **Paso 03 — `CreateSanitizedPostgresClient.ts`:** Soporta
      `{ preferDirectMigrationConnectionBoolean }`, limpieza de parámetros `sslmode`/`sslrootcert`
      conflictivos, carga de CA PEM y timeouts SRE.
- [~] **Paso 04 — `SupabaseExpectedResourcesCatalog.ts` (`[PARCIAL]`):** Incluye
  `public.ecosystem_schema_migrations`, pero aún omite `citizen_users_sessions` y `payload_kv`,
  marca `isRlsRequiredBoolean: false` en tablas CMS y no incluye las futuras colecciones
  editoriales/dominio de `04_*.sql`.
- [x] **Paso 05 — `FetchPostgresTablesGranularAudit.ts`:** Implementado y verificado contra
      PostgreSQL 17.11 (`roles::text[]`, `policiesCollection`, `indexesCollection`,
      `roleGrantsCollection`).

### 2.2. Fase 2: Alineación de Consumidores TypeScript antes del DDL

- [x] **Paso 06 — `BuildInboxQueryFilters.ts`:** Ambas consultas (`system_notifications_ledger` y
      `direct_messages_ledger`) corregidas a `order=dispatched_at.desc`.
- [x] **Paso 07 — `UpdateUserPresence.ts`:** `Prefer: 'return=minimal, resolution=merge-duplicates'`
      dentro de `headers`, migrado a `ValidateEnvironmentContract()` y alineado con
      `TelemetrySignalSchema` (`occurrenceTimestampISO`).
- [x] **Paso 08 — `ManageGroupMembership.ts`:** Envía
      `Prefer: 'return=minimal, resolution=merge-duplicates'` vía `PersistMembershipTransition`
      _(pendiente añadir `?on_conflict=citizen_id,group_id` en la URL dentro de
      `PersistMembershipTransition.ts`)_.

### 2.3. Fase 3: Arquitectura SQL Idempotente en `database/`

- [x] **Paso 09 — Retiro de `database/01_identity_identities_ledger.sql`:** Archivo obsoleto
      eliminado del árbol.
- [x] **Paso 10 — `database/00_migration_master_schema.sql`:** Nivelado a PostgreSQL 17
      (`gen_random_uuid()`, `WITH SCHEMA extensions`, `public.ecosystem_schema_migrations`,
      políticas RLS idempotentes) y aplicado (`2026-11-17T23:53:15Z`).
- [x] **Paso 11 — `database/02_ecosystem_operational_ledgers.sql`:** Creados y aplicados
      (`2026-11-17T23:53:15Z`) los `9` ledgers operacionales (`newsletter_subscribers`,
      `system_telemetry_logs`, `system_notifications_ledger`, `direct_messages_ledger`,
      `user_presence_ledger`, `communication_groups_ledger`, `group_memberships_ledger`,
      `territorial_master_data`, `project_financial_ledger`) con índices, RLS _Fail-Closed_ y
      restricciones de `media-vault` (`15 MiB`).

### 2.4. Fase 4: Motor de Provisionamiento Idempotente

- [x] **Paso 12 — `SupabaseProvisioningReport.schema.ts`:** Contrato Zod `.readonly()` implementado.
- [x] **Paso 13 — `ProvisionInitialSupabaseDatabase.ts`:** Orquestador transaccional implementado
      con `pg_advisory_xact_lock(842900171)`, SHA-256 determinista, `BEGIN ... COMMIT` /
      `BEGIN READ ONLY` y detección de deriva de checksum (`MIGRATION_CHECKSUM_MISMATCH_DETECTED`).
- [x] **Paso 14 — `libs/tools/src/index.ts`, `scripts/src/provision-supabase-database.ts`,
      `scripts/project.json`:** Runner CLI con modo `--dry-run` por defecto, `--apply` explícito y
      `--no-direct`.

### 2.5. Fase 5: Provisión de Payload CMS 3.84 y Certificación

- [x] **Paso 15 — `PostgresDatabaseAdapter.ts`:** Configurado con `push: false`, `tablesFilter`
      excluyendo las `11` tablas operacionales, normalización TLS y `migrationDir` hacia
      `../migrations`.
- [~] **Paso 16 — Provisión de Payload CMS 3.84 (`[PARCIAL]`):** Las `10` tablas y `2` enums del CMS
  fueron provisionadas de forma idempotente vía `database/03_payload_cms_schema.sql`
  (`2026-11-18T01:55:35Z`); permanece pendiente generar el directorio local
  `apps/content-manager-system/src/migrations/` si se evoluciona el esquema desde Payload CLI y
  ejecutar el bootstrap del primer usuario en `citizen_users` (`0` filas actuales).
- [~] **Paso 17 — Certificación de Reportes (`[PARCIAL]`):** `connection-diagnostic-report.json`
  (`isOverallConnectionHealthyBoolean: true`), `provisioning-report.json` (`3/3` aplicadas),
  `resources-audit-report.json` (`isFullyProvisionedBoolean: true`, `20` tablas) y
  `database-dump-snapshot-report.json` (`isLgpdPiiMaskingAppliedBoolean: true`) certificados el
  `2026-11-18`; quedan pendientes las brechas descritas en la Sección 4.

---

## 3. Reglas de Inviolabilidad, Contratos y Límites Modulares

1. **Seguridad de Provisionamiento (`DRY_RUN` por Defecto):**
   - `ProvisionInitialSupabaseDatabase` ejecuta `BEGIN READ ONLY` por defecto; incluso si se pasa
     `--apply`, la bandera `--dry-run` prevalece forzando modo simulación.
   - Queda prohibido editar un archivo `.sql` ya asentado en `public.ecosystem_schema_migrations`;
     toda evolución futura de esquema se agrega mediante una nueva migración incremental numerada
     (`04_*.sql`).
2. **Aislamiento CMS vs. Ledgers Operacionales:**
   - `apps/content-manager-system/src/infrastructure/PostgresDatabaseAdapter.ts` mantiene
     `push: false` y `EXCLUDED_OPERATIONAL_TABLES_FILTER_COLLECTION` en todo entorno para impedir
     que Drizzle altere o elimine tablas operacionales.
3. **Privacidad LGPD e Higiene TLS:**
   - `CreateSanitizedPostgresClient.ts` elimina `sslmode`/`sslrootcert` conflictivos y jamás expone
     contraseñas ni URIs en reportes. Los volcados en `AuditSupabaseDumpSnapshot` enmascaran PII y
     sustituyen credenciales por `[OMITTED_SECRET]`.

### 3.1. Prompt de Continuidad para Evolución SQL (`04_*.sql`)

```text
Eres el Arquitecto de Datos y Auditor de Software del ecosistema Floripa Dignidade bajo OEDP-V18.1.
Aplica estrictamente la precedencia de `.docs/00-gobernanza-y-calidad/` y `.docs/03-estrategia-y-planificacion/backlogs-y-evolucion/02_plan_provisionamiento_base_de_datos_supabase.md`.
Procesa un único archivo por turno, entregándolo 100% íntegro sin elisiones.
Toda migración nueva en `database/` debe ser aditiva (`04_*.sql`), 100% idempotente, con RLS Fail-Closed y sin modificar migraciones previas ya registradas en `public.ecosystem_schema_migrations`.
Verifica siempre mediante `pnpm db:provision:initial` (DRY_RUN), `pnpm db:audit:connection` y `pnpm db:audit:resources`.
```

---

## 4. Brechas Detectadas entre Código y Estándar (Deuda Activa)

1. **`[BRECHA_DETECTADA]` Desfase de Inventario y RLS en `SupabaseExpectedResourcesCatalog.ts`:**
   - Lista `19` tablas en `public`, omitiendo `citizen_users_sessions` y `payload_kv` (sí creadas
     por `03_payload_cms_schema.sql` y presentes en el conteo real de `20` tablas).
   - Fija `isRlsRequiredBoolean: false` para todas las tablas CMS, aunque
     `03_payload_cms_schema.sql` habilita RLS en las `10`.
2. **`[BRECHA_DETECTADA]` Parámetro `?on_conflict=` Faltante en `PersistMembershipTransition.ts` y
   Deuda Léxica en `messaging-engine` / `Environment.schema.ts`:**
   - `ManageGroupMembership.ts` delega el upsert en `PersistMembershipTransition.ts`, que aún omite
     `?on_conflict=citizen_id,group_id` en la URL PostgREST.
   - `UpdateUserPresence.ts` y `ManageGroupMembership.ts` siguen importando desde
     `../dispatchers/CreateSovereignDatabaseHeaders`, y `Environment.schema.ts` conserva
     `SOVEREIGN_EMERGENCY_TOKEN` `[DEUDA_NOMENCLATURA_PARA_PURGA]`.
3. **`[BRECHA_DETECTADA]` Límites SRP (`> 150` líneas) y Directorio `migrations/` del CMS:**
   - Superan el objetivo SRP de `150` líneas: `ProvisionInitialSupabaseDatabase.ts` (`431`),
     `CreateSanitizedPostgresClient.ts` (`234`), `ManageGroupMembership.ts` (`212`),
     `UpdateUserPresence.ts` (`200`), `PostgresDatabaseAdapter.ts` (`197`),
     `FetchPostgresTablesGranularAudit.ts` (`190`) y `provision-supabase-database.ts` (`179`).
   - `apps/content-manager-system/src/migrations/` no existe en disco todavía
     (`PostgresDatabaseAdapter.ts` lo referencia para futuras migraciones generadas por Payload
     CLI), y `citizen_users` tiene `0` usuarios creados.
4. **`[PROYECTADO]` Módulos y Tablas Pendientes de Próxima Migración `04_*.sql`:**
   - Tablas requeridas por módulos/estándares aún sin DDL en `database/`:
     `citizen_reputation_ledgers` (`reputation-engine`), denuncias cívicas cifradas
     (`/[locale]/denuncia`), colecciones editoriales CMS (`municipal_secretariats`, `news_articles`
     — ADR 0034), campañas `social-media`, políticas declarativas `storage.objects`, triggers
     `BEFORE UPDATE` en `direct_messages_ledger`/`group_memberships_ledger` y política de retención
     en `system_telemetry_logs`.

---

## 5. Protocolo de Verificación Terminal (`pnpm`)

```bash
pnpm db:provision:initial
pnpm db:audit:connection
pnpm db:audit:resources
pnpm db:dump:snapshot
pnpm exec nx run-many -t lint typecheck --projects=@floripa-dignidade/environment-validator,@floripa-dignidade/messaging-engine,@floripa-dignidade/tools,@floripa-dignidade/scripts,@floripa-dignidade/content-manager-system --parallel=1
```

---

## 6. Mejoras Futuras e Implementación Gradual

1. **Alineación Inmediata de `SupabaseExpectedResourcesCatalog.ts` y Upsert de Membresías (Corto
   Plazo):**
   - Incorporar `citizen_users_sessions` y `payload_kv` (`20` tablas) con
     `isRlsRequiredBoolean: true` en `SupabaseExpectedResourcesCatalog.ts` y añadir
     `?on_conflict=citizen_id,group_id` en `PersistMembershipTransition.ts`.
   - Ejecutar el bootstrap inicial de `citizen_users` en `/admin` de `apps/content-manager-system` y
     verificar que `pnpm db:audit:resources` reporte `0` brechas.
2. **Diseño de Migración Aditiva `database/04_*.sql` (Mediano Plazo):**
   - Consolidar en `04_` las tablas operacionales pendientes (`citizen_reputation_ledgers`,
     denuncias, puente `organizationUuidIdentifier` multi-tenant, triggers `updated_at` y políticas
     `storage.objects`), aplicándola en `DRY_RUN` y luego `--apply` vía `pnpm db:provision:apply`.
   - Cuando se agreguen las colecciones editoriales de ADR 0034 en Payload CMS, generar migración
     formal en `apps/content-manager-system/src/migrations/` sin alterar las tablas operacionales.
3. **Atomización SRP y Purga Léxica (Mediano/Largo Plazo):**
   - Descomponer `ProvisionInitialSupabaseDatabase.ts` (`431` líneas) extrayendo descubrimiento de
     migraciones y ejecución transaccional en átomos bajo `supabase-auditor/atoms/`, renombrar
     `CreateSovereignDatabaseHeaders.ts` a `CreatePrimaryDatabaseHeaders.ts` y definir política de
     particionamiento/archivado sobre `public.system_telemetry_logs`.
