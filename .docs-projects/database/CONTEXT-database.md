# CONTEXT-database — Capa de Persistencia SQL y Storage (`database/`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `database/`
- **Archivo conceptual:** `.docs-projects/database/CONTEXT-database.md`
- **Paquete / Rol:** Capa de persistencia relacional PostgreSQL 17 (Supabase Cloud-Primary, región
  `sa-east-1`) y configuración de bucket `storage.buckets` (`media-vault`).
- **Tags Nx:** `N/A` (directorio SQL raíz fuera de workspaces JS/TS; orquestado y auditado desde
  `@floripa-dignidade/tools` y `scripts/`).
- **Verificación operativa (`pnpm`):**
  - `pnpm db:audit:connection` (conectividad SQL + capas HTTP PostgREST/Storage)
  - `pnpm db:audit:resources` (paridad de tablas, columnas, índices, RLS y bucket contra catálogo
    SSOT)
  - `pnpm db:dump:snapshot` (volcado estructural de solo lectura con saneamiento LGPD)
  - Provisión inicial/incremental idempotente vía `scripts/src/provision-supabase-database.ts`
    (`ProvisionInitialSupabaseDatabase`)
- **Estándares aplicables:** OEDP-V18.1 (ADR 0015, ADR 0025, ADR 0031), ISO/IEC 11179, ISO/IEC
  25010, ISO/IEC 27001 / 27701, LGPD (Lei 13.709/2018).

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Definir de manera declarativa, versionada e idempotente el esquema
  relacional maestro, los ledgers operacionales del ecosistema, el esquema relacional de Payload CMS
  3.x, el endurecimiento de privilegios SQL + RLS Fail-Closed y la cuota/MIME del almacenamiento
  multimedia (`media-vault`).
- **Lo que SÍ hace:**
  - Habilita extensiones (`uuid-ossp`, `pgcrypto`) en el esquema gestionado `extensions`.
  - Mantiene el registro de control `public.ecosystem_schema_migrations` con checksum SHA-256 y
    duración de ejecución.
  - Provisiona `public.citizen_identities_ledger`, los `9` ledgers operacionales de
    `02_ecosystem_operational_ledgers.sql`, las `10` tablas y `2` enums de Payload CMS en
    `03_payload_cms_schema.sql` y la configuración del bucket `media-vault` en `storage.buckets`.
  - Aplica `REVOKE ALL FROM anon, authenticated`, `GRANT` granulares por operación o columna,
    `ENABLE ROW LEVEL SECURITY` y políticas Fail-Closed.
- **Lo que NO hace:**
  - No contiene datos semilla productivos ni lógica de negocio de aplicación.
  - No ejecuta mutaciones automáticas en runtime desde la app CMS (`apps/content-manager-system`
    opera con `push: false` estricto en Drizzle para no colisionar con los ledgers operacionales en
    `public`).
  - No versiona aún políticas sobre `storage.objects` ni particionamiento/TTL de telemetría.

---

## 3. Convenciones e Invariantes Obligatorios

1. **Idempotencia absoluta:** Todo script SQL debe poder re-ejecutarse sin fallar ni destruir datos
   (`CREATE SCHEMA IF NOT EXISTS`, `CREATE TABLE IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS`,
   `DROP POLICY IF EXISTS ... CREATE POLICY`, bloques
   `DO $$ ... EXCEPTION WHEN duplicate_object THEN NULL; END $$;`, `ON CONFLICT (id) DO UPDATE`).
2. **RLS Fail-Closed por defecto:**
   - Toda tabla ejecuta `REVOKE ALL ON <table> FROM anon, authenticated;` antes de otorgar `GRANT`
     explícitos.
   - Toda tabla habilita `ENABLE ROW LEVEL SECURITY`; sin política positiva explícita, PostgREST
     deniega acceso a `anon` y `authenticated` (protegiendo las 10 tablas CMS frente a la API REST
     pública mientras `postgres` opera normalmente).
   - El rol administrador global en JWT se valida mediante
     `((SELECT auth.jwt()) ->> 'assignedAuthorityRoleLiteral') = 'INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR'`.
3. **Anti-escalamiento de privilegios:**
   - En `citizen_identities_ledger`, `GRANT UPDATE` está limitado a
     `(full_legal_name_literal, email_address_literal)`, y la política `INSERT` impone
     `assigned_authority_role = 'IDENTITY_REGISTERED'`, `is_verified_human = FALSE` y
     `trust_weight_score = 0.1`.
   - En `group_memberships_ledger`, `Citizen_Self_Membership_Manage` restringe `WITH CHECK` a
     `('ACTIVE', 'PAUSED', 'LEFT_INACTIVE', 'REPRESENTED')`, impidiendo auto-levantamiento de
     `BANNED_BY_MODERATION`.
4. **Optimización física de tuplas e índices:** Columnas ordenadas por alineación (16B/8B UUID,
   `DOUBLE PRECISION`, `TIMESTAMPTZ` -> 1B `BOOLEAN` -> variables `VARCHAR`/`TEXT`/`JSONB`), índices
   parciales (`WHERE ...`) y ausencia de índices redundantes sobre columnas `UNIQUE`.
5. **Seguridad en funciones y triggers:** Declarados `SECURITY INVOKER` con
   `SET search_path = public, pg_catalog`.
6. **Inmutabilidad de nombres aplicados:** Los archivos ya registrados en
   `public.ecosystem_schema_migrations` (`00_`, `02_`, `03_`) no deben renombrarse; la ausencia del
   prefijo `01_` es intencional tras la absorción y eliminación de
   `database/01_identity_identities_ledger.sql`.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico

```text
database/
├── 00_migration_master_schema.sql         # Extensiones + control de migraciones + citizen_identities_ledger
├── 02_ecosystem_operational_ledgers.sql   # 9 ledgers operacionales + RLS + storage.buckets ('media-vault')
└── 03_payload_cms_schema.sql              # 2 enums + 10 tablas Payload CMS 3.x + FKs + blindaje PostgREST
```

_(Nota histórica: `database/01_identity_identities_ledger.sql` fue retirado físicamente tras
consolidar `01_IDENTITY` en `00_migration_master_schema.sql`.)_

### 4.2. Ficha Funcional por Aparato SQL

#### A. `database/00_migration_master_schema.sql` (`191` líneas)

- **Propósito:** Cimiento de infraestructura e identidad ciudadana en PostgreSQL 17.
- **Entradas / Contratos:**
  - `extensions`: habilita `"uuid-ossp"` y `"pgcrypto"` en esquema `extensions`.
  - `public.ecosystem_schema_migrations`: `migration_filename_literal` (`VARCHAR(255)` PK),
    `checksum_sha256_literal` (`CHAR(64)`), `execution_duration_ms` (`INTEGER >= 0`), `applied_at`
    (`TIMESTAMPTZ`).
  - `public.citizen_identities_ledger`: `citizen_id` (`UUID` PK `gen_random_uuid()`),
    `sync_correlation_id`, `trust_weight_score` (`DOUBLE PRECISION [0.1..1.0]`, default `0.1`),
    `last_authority_sync_at`, `created_at`, `last_mutation_timestamp_iso`, `is_verified_human`,
    `assigned_authority_role` (`CHECK` 6 roles SSOT de `@floripa-dignidade/contracts`),
    `full_legal_name_literal`, `email_address_literal` (`UNIQUE`).
- **Lógica / Transformaciones:** Función `public.fn_update_citizen_mutation_timestamp()`
  (`SECURITY INVOKER`) + trigger `trg_citizen_identity_update_timestamp` (`BEFORE UPDATE`).
- **Efectos I/O / Salidas / Índices:** 3 índices (`idx_citizen_trust_weight_score_desc`,
  `idx_citizen_assigned_authority_role`, parcial `idx_citizen_sync_correlation_id`).
- **Seguridad / RLS:** `Administrative_Auditor_Read_Migrations` en migraciones; en identidades:
  `Administrative_Auditor_Full_Access`, `Citizen_Self_Read_Access`, `Citizen_Self_Update_Access`
  (solo 2 columnas) y `Citizen_Initial_Registration_Insert`.

#### B. `database/02_ecosystem_operational_ledgers.sql` (`620` líneas)

- **Propósito:** Provisionar los `9` ledgers operacionales y endurecer el bucket multimedia
  `media-vault`.
- **Fichas de Tablas y Storage:**
  1. **`public.newsletter_subscribers`:** `id` PK, `verification_token` (`UNIQUE`),
     `correlation_id`, `activation_correlation_id`, `created_at`, `verified_at`, `preferred_locale`,
     `status` (`PENDING_VERIFICATION | ACTIVE | UNSUBSCRIBED`), columna generada `is_active_boolean`
     (`STORED`), `email_address` (`UNIQUE`). RLS exclusivo auditor (`service_role` desde Edge APIs).
  2. **`public.system_telemetry_logs`:** `log_id` PK y `13` columnas en `camelCase` entrecomillado
     alineadas a `TelemetrySignalSchema` (`"correlationIdentifier"`, `"occurrenceTimestampISO"`,
     `"executionLatencyInMillisecondsQuantity"` `>= 0`, `"isEncryptedPayloadBoolean"`,
     `"severityLevelLiteral"` 5 niveles, hashes SHA-256 `CHAR(64)`, IV, identificadores de
     módulo/operación, `"semanticIntentTag"`, `"messageContentLiteral"`, `"contextMetadataSnapshot"`
     `JSONB`). Índices `idx_telemetry_occurrence_desc`, `idx_telemetry_correlation` y parcial
     `idx_telemetry_critical_errors`. RLS exclusivo auditor.
  3. **`public.system_notifications_ledger`:** `notification_id` PK, `correlation_id`,
     `mutation_correlation_id`, `dispatched_at`, `acknowledged_at`, `recipient_id` (`VARCHAR(128)`
     UUID o `'GLOBAL_BROADCAST'`), `priority_level`, `category_tag`, `interaction_status`,
     `headline_text`, `action_route`, `body_content`. 2 índices parciales
     (`idx_notifications_recipient_dispatched`, `idx_notifications_unread_count`). `GRANT SELECT` +
     `GRANT UPDATE (interaction_status, acknowledged_at)`; RLS auditor + lectura propia/broadcast +
     acuse propio.
  4. **`public.direct_messages_ledger`:** `message_id` PK, `thread_id`, `sender_id`, `recipient_id`,
     `correlation_id`, `mutation_correlation_id`, `dispatched_at`, `updated_at`, `is_sensitive`
     (default `TRUE`), `content_type`, `current_status`, `attachments_array` (`UUID[]`),
     `body_text`. 3 índices (`idx_dm_sender_dispatched` e `idx_dm_recipient_dispatched` parciales
     `<> 'TRASHED_DELETED'`, más `idx_dm_thread_dispatched`). `GRANT SELECT`; RLS auditor + lectura
     emisor/receptor.
  5. **`public.user_presence_ledger`:** `citizen_id` PK, `correlation_id`, `last_heartbeat_at`,
     `availability_status` (`ONLINE | AWAY | DO_NOT_DISTURB | OFFLINE`), `platform_type`,
     `custom_status_text`, `push_token`. Índice parcial `idx_presence_active_push_token`.
     `GRANT SELECT, INSERT, UPDATE`; RLS auditor + autogestión `citizen_id = auth.uid()`.
  6. **`public.communication_groups_ledger`:** `group_id` PK, `owner_org_id`, `creator_id`,
     `correlation_id`, `created_at`, `governance_model`, `visibility_mode`, `operational_status`,
     `territory_id`, `display_name`, `slug_identifier` (`UNIQUE`), `description_text`,
     `participation_stats_json` (`JSONB`). Índices `idx_groups_owner_org_status` y parcial
     `idx_groups_public_active`. `GRANT SELECT` a `anon, authenticated`; RLS auditor + lectura
     anónima `PUBLIC_TRANSPARENCY` + lectura autenticada `VERIFIED_ONLY`.
  7. **`public.group_memberships_ledger`:** PK compuesta `(citizen_id, group_id)`, FK
     `fk_membership_communication_group` (`ON DELETE CASCADE`), `delegated_mandatary_id`,
     `last_action_correlation_id`, `delegation_correlation_id`, `updated_at`, `membership_status`.
     Índice `idx_memberships_group_status`. `GRANT SELECT, INSERT, UPDATE`; RLS auditor +
     autogestión restringida.
  8. **`public.territorial_master_data`:** `ibge_id` (`VARCHAR(32)` PK), `hierarchy_level`
     (`MUNICIPALITY | DISTRICT | NEIGHBORHOOD`), `name_literal`, `last_sync_at`, `metadata_snapshot`
     (`JSONB`). Índice `idx_territorial_hierarchy_name`. Lectura pública (`anon, authenticated`).
  9. **`public.project_financial_ledger`:** `id` PK, `correlation_id`, `last_ingestion_at`,
     `allocated_amount_numeric` (`NUMERIC(14,2) >= 0`), clave natural
     `uq_project_financial_natural_key` sobre
     `(organization_name_literal, project_name_literal, specification_category_literal, reference_month_year_literal)`.
     Índice `idx_financial_ledger_ingestion_desc`. Lectura pública (`anon, authenticated`).
  10. **`storage.buckets` (`media-vault`):** `public = TRUE`, límite `15728640` bytes (`15 MiB`),
      MIME permitidos: `image/jpeg`, `image/png`, `image/webp`, `image/avif`, `application/pdf`.

#### C. `database/03_payload_cms_schema.sql` (`394` líneas)

- **Propósito:** Provisión SQL idempotente del esquema Drizzle de Payload CMS 3.x en `public` sin
  depender de `push` automático en producción.
- **Entradas / Contratos:**
  - Enums: `enum_citizen_users_assigned_authority_role_literal` (6 roles) y
    `enum_organizations_operational_status_literal` (`ACTIVE | SUSPENDED | ARCHIVED`).
  - Colecciones (`SERIAL` PK): `organizations`, `citizen_users`, `citizen_users_sessions`,
    `media_vault`.
  - Núcleo Payload: `payload_kv`, `payload_locked_documents`, `payload_locked_documents_rels`,
    `payload_preferences`, `payload_preferences_rels`, `payload_migrations`.
- **Efectos I/O / Salidas / Integridad:** `10` llaves foráneas idempotentes (`ON DELETE CASCADE`
  para sesiones y tablas `*_rels`; `ON DELETE SET NULL` para relaciones de dominio) e índices B-Tree
  / únicos.
- **Seguridad / RLS:** `REVOKE ALL FROM anon, authenticated` + `ENABLE ROW LEVEL SECURITY` en las
  `10` tablas (sin políticas públicas; solo accesible por el rol administrativo de conexión directa
  de Payload).

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** Cimiento relacional (`00_migration_master_schema.sql`): extensiones, control
  `ecosystem_schema_migrations` con SHA-256, `citizen_identities_ledger`, índices, RLS y trigger
  temporal.
- **`[IMPLEMENTADO]`** Ledgers operacionales (`02_ecosystem_operational_ledgers.sql`): `9` tablas
  operacionales, índices parciales, RLS Fail-Closed y bucket `media-vault` (`15 MiB` + whitelist
  MIME).
- **`[IMPLEMENTADO]`** Esquema Payload CMS (`03_payload_cms_schema.sql`): `2` enums, `10` tablas,
  `10` FKs, índices y blindaje PostgREST.
- **`[IMPLEMENTADO]`** Depuración de legado: eliminación física de
  `database/01_identity_identities_ledger.sql`.
- **`[PARCIAL]`** Plan maestro de provisión Supabase
  (`.docs/03-estrategia-y-planificacion/backlogs-y-evolucion/02_plan_provisionamiento_base_de_datos_supabase.md`):
  `15/17` pasos consolidados según `.docs/TODO-DOCS.md`.
- **`[PROYECTADO]`** Futura migración aditiva `04_*.sql`: tablas editoriales de `ADR 0034`
  (`municipal_secretariats`, `news_articles`), puente identitario `gov.br`
  (`citizen_identity_uuid`), `citizen_reputation_ledgers`, triggers `updated_at` faltantes y
  políticas declarativas de `storage.objects`.

---

## 6. Dependencias y Flujo de Datos

- **Consume definiciones contractuales de:**
  - `@floripa-dignidade/contracts` (6 roles RBAC, estados e identidades).
  - `@floripa-dignidade/telemetry` (`TelemetrySignalSchema` reflejado en `system_telemetry_logs`).
  - `apps/content-manager-system` (colecciones Payload `Organizations`, `CitizenUsers`,
    `MediaVault`).
- **Es consumido por:**
  - `libs/tools` (`ProvisionInitialSupabaseDatabase`, `AuditSupabaseConnection`,
    `AuditSupabaseResources`, `AuditSupabaseDumpSnapshot`, `SupabaseExpectedResourcesCatalog`) y
    `scripts/` (`audit-supabase-*`, `dump-supabase-snapshot.ts`, `provision-supabase-database.ts`).
  - `apps/content-manager-system` (vía `PostgresDatabaseAdapter` con `push: false`).
  - `apps/floripa-dignidade` APIs (`POST /api/analytics/events`, `POST /api/telemetry/ingest`,
    `/api/newsletter/*`) mediante `SUPABASE_SERVICE_ROLE_KEY`.
  - `libs/modules/{newsletter,messaging-engine,territorial-engine,identity}` y
    `libs/engines/financial-ingestion-engine`.

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos / Verificados como inexistentes

- **Columna `activation_correlation_id` en `newsletter_subscribers`:** Verificada como **presente**
  (`activation_correlation_id UUID`) en `database/02_ecosystem_operational_ledgers.sql`. Se
  rectifica la nota obsoleta que figuraba en `INDEX-ECOSYSTEM.md`.
- **Paridad de tabla financiera (`project_financial_ledger`):** Verificado en Fase 6.1 contra
  `libs/engines/financial-ingestion-engine` (`FinancialPersistence.config.ts`) y `libs/tools`
  (`SupabaseExpectedResourcesCatalog.ts`) que ambos apuntan canónicamente a
  `public.project_financial_ledger` (descartando la mención heredada a
  `public_expenditure_ledgers`).
- **Archivo legado `database/01_identity_identities_ledger.sql`:** Ya eliminado del directorio
  `database/`.

### Desalineamientos Vivos Pendientes

1. **Salto numérico `00_` -> `02_` -> `03_`:** Intencional porque `01_IDENTITY` vive en
   `00_migration_master_schema.sql`.
   - _Propuesta gradual:_ Mantener documentado; nunca renombrar migraciones ya aplicadas en
     `ecosystem_schema_migrations`.
2. **Asimetría de nomenclatura en `system_telemetry_logs` (`camelCase` entrecomillado vs
   `snake_case`):**
   - _Propuesta gradual:_ Conservar los nombres actuales en `system_telemetry_logs` para no romper
     la ingesta PostgREST/Edge y exigir `snake_case` estricto en toda nueva tabla (`04_*.sql`).
3. **Desacoplamiento sin FKs entre CMS (`SERIAL` IDs) y Ledgers (`UUID` IDs) y entre ledgers
   operacionales:**
   - `citizen_users.id` (entero Payload) y `citizen_identities_ledger.citizen_id` (UUID) carecen de
     columna puente; `direct_messages_ledger`, `user_presence_ledger`, `communication_groups_ledger`
     y `group_memberships_ledger` no declaran FKs hacia `citizen_identities_ledger` ni
     `territorial_master_data`.
   - _Propuesta gradual:_ En `04_*.sql`, al habilitar federación `gov.br`
     (`03_integracion_oidc_gov_br.md`), incorporar `citizen_identity_uuid` indexada en
     `citizen_users`.
4. **Triggers `BEFORE UPDATE` incompletos:** Solo `citizen_identities_ledger` actualiza
   automáticamente su marca temporal; `direct_messages_ledger.updated_at` y
   `group_memberships_ledger.updated_at` dependen del payload de aplicación.
   - _Propuesta gradual:_ Reutilizar una función genérica `BEFORE UPDATE` en `04_*.sql`.
5. **Políticas de `storage.objects` y retención de `system_telemetry_logs`:** `02_` endurece
   `storage.buckets`, pero no versiona políticas sobre `storage.objects` ni define archivado/TTL
   para telemetría.
   - _Propuesta gradual:_ Versionar políticas RLS de `storage.objects` para `media-vault` y diseñar
     política de poda/particionamiento en `04_*.sql`.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

Para auditar o evolucionar esta capa desde `_granular-snapshoots/targets-list.txt`
(`pnpm run granular` / `pnpm run tree:deep`):

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\database\00_migration_master_schema.sql
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\database\02_ecosystem_operational_ledgers.sql
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\database\03_payload_cms_schema.sql
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\tools\src\lib\supabase-auditor
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\scripts\src\provision-supabase-database.ts
```
