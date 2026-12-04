# CONTEXT-database — Capa de Persistencia SQL y Storage (`database/`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `database/`
- **Archivo conceptual:** `.docs-projects/database/CONTEXT-database.md`
- **Paquete / Rol:** Capa de persistencia relacional PostgreSQL 17 (Supabase Cloud-Primary, región
  `sa-east-1`) y configuración de bucket `storage.buckets` (`media-vault`).
- **Tags Nx:** `N/A` (directorio SQL raíz fuera de workspaces JS/TS; orquestado y auditado desde
  `@floripa-dignidade/tools` y `scripts/`).
- **Verificación operativa (`pnpm`):**
  - `pnpm db:provision:initial` (`DRY_RUN`) / `pnpm db:provision:apply` (`--apply`)
  - `pnpm db:audit:connection` (conectividad SQL + capas HTTP PostgREST/Storage)
  - `pnpm db:audit:resources` (paridad de tablas, columnas, índices, RLS y bucket contra catálogo
    SSOT)
  - `pnpm db:dump:snapshot` (volcado estructural de solo lectura con saneamiento LGPD)
- **Estándares aplicables:** OEDP-V18.1 (ADR 0015, ADR 0025, ADR 0031, ADR 0032), ISO/IEC 11179,
  ISO/IEC 25010, ISO/IEC 27001 / 27701, LGPD (Lei 13.709/2018).

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Definir de manera declarativa, versionada e idempotente el esquema
  relacional maestro, los ledgers operacionales del ecosistema, las credenciales y vínculos
  federados de autenticación ciudadana, el esquema relacional de Payload CMS 3.x, el endurecimiento
  de privilegios SQL + RLS Fail-Closed y la cuota/MIME del almacenamiento multimedia
  (`media-vault`).
- **Lo que SÍ hace:**
  - Habilita extensiones (`uuid-ossp`, `pgcrypto`) en el esquema gestionado `extensions`.
  - Mantiene el registro de control `public.ecosystem_schema_migrations` con checksum SHA-256 y
    duración de ejecución.
  - Provisiona `public.citizen_identities_ledger`, los `9` ledgers operacionales de
    `02_ecosystem_operational_ledgers.sql`, las `10` tablas y `2` enums de Payload CMS en
    `03_payload_cms_schema.sql`, las tablas de credenciales y federación ciudadana en
    `04_citizen_credentials_and_sessions.sql` y la configuración del bucket `media-vault` en
    `storage.buckets`.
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
     deniega acceso a `anon` y `authenticated` (protegiendo las `10` tablas CMS frente a la API REST
     pública mientras `postgres` opera normalmente).
   - Las tablas sensibles de credenciales (`citizen_auth_credentials` y
     `citizen_federated_identities`) permanecen totalmente vedadas para `anon` y `authenticated` con
     política exclusiva `TO service_role`.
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
   `public.ecosystem_schema_migrations` (`00_`, `02_`, `03_`, y aditivo `04_`) no deben renombrarse;
   la ausencia del prefijo `01_` es intencional tras la absorción y eliminación de
   `database/01_identity_identities_ledger.sql`.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico

```text
database/
├── 00_migration_master_schema.sql               # Extensiones + control de migraciones + citizen_identities_ledger
├── 02_ecosystem_operational_ledgers.sql         # 9 ledgers operacionales + RLS + storage.buckets ('media-vault')
├── 03_payload_cms_schema.sql                    # 2 enums + 10 tablas Payload CMS 3.x + FKs + blindaje PostgREST
└── 04_citizen_credentials_and_sessions.sql      # citizen_auth_credentials + citizen_federated_identities + RLS service_role
```

### 4.2. Ficha Funcional por Aparato SQL

#### A. `database/00_migration_master_schema.sql` (`191` líneas)

- Provisiona `extensions` (`uuid-ossp`, `pgcrypto`), `public.ecosystem_schema_migrations` y
  `public.citizen_identities_ledger` (`citizen_id UUID` PK, `trust_weight_score`,
  `assigned_authority_role`, `email_address_literal UNIQUE`, trigger
  `trg_citizen_identity_update_timestamp` y RLS Fail-Closed).

#### B. `database/02_ecosystem_operational_ledgers.sql` (`620` líneas)

- Provisiona los `9` ledgers operacionales (`newsletter_subscribers`, `system_telemetry_logs`,
  `system_notifications_ledger`, `direct_messages_ledger`, `user_presence_ledger`,
  `communication_groups_ledger`, `group_memberships_ledger`, `territorial_master_data`,
  `project_financial_ledger`) y configura el bucket `media-vault` (`15 MiB`, whitelist MIME).

#### C. `database/03_payload_cms_schema.sql` (`394` líneas)

- Provisiona `2` enums y `10` tablas Drizzle de Payload CMS (`organizations`, `citizen_users`,
  `citizen_users_sessions`, `media_vault`, `payload_*`) con `REVOKE ALL` y RLS habilitado.

#### D. `database/04_citizen_credentials_and_sessions.sql` (`112` líneas)

- **Propósito:** Habilitar autenticación local PBKDF2-SHA256 con bloqueo anti-fuerza bruta y
  federación OAuth/OIDC sin contaminar `citizen_identities_ledger` con secretos de hash.
- **Tablas y seguridad:**
  1. **`public.citizen_auth_credentials`:** `citizen_id` (`UUID` PK + FK `ON DELETE CASCADE` hacia
     `citizen_identities_ledger`), `locked_until_timestamp_iso` (`TIMESTAMPTZ`, con índice parcial),
     `updated_at`, `failed_login_attempts_count` (`INTEGER >= 0`), `hash_algorithm_literal`
     (`CHECK IN ('PBKDF2_SHA256')`), `password_salt_literal` (`VARCHAR(64)`),
     `password_hash_literal` (`VARCHAR(255)`), función `fn_update_citizen_credentials_timestamp()`
     (`SECURITY INVOKER`) y trigger `trg_citizen_auth_credentials_update_timestamp`.
  2. **`public.citizen_federated_identities`:** `id` (`UUID` PK), `citizen_id` (`UUID` FK
     `ON DELETE CASCADE`), `linked_at`, `provider_identifier`
     (`GOOGLE_IDENTITY | APPLE_ID | FACEBOOK_IDENTITY | GOV_BR_OIDC`),
     `provider_subject_identifier`, `provider_email_literal`, unicidad
     `(provider_identifier, provider_subject_identifier)` e índice por `citizen_id`.
  3. **RLS:** `REVOKE ALL FROM anon, authenticated`, `ENABLE ROW LEVEL SECURITY` y políticas
     exclusivas `TO service_role` en ambas tablas.

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** Migraciones `00_`, `02_` y `03_` aplicadas y certificadas en Supabase Cloud
  (`sa-east-1`).
- **`[IMPLEMENTADO]`** Archivo SQL aditivo `database/04_citizen_credentials_and_sessions.sql` creado
  e incorporado en `SUPABASE_EXPECTED_RESOURCES_CATALOG` (`23` tablas esperadas).
- **`[PARCIAL]`** Aplicación remota en vivo de `04_citizen_credentials_and_sessions.sql` mediante
  `pnpm db:provision:apply` y re-auditoría `pnpm db:audit:resources`.
- **`[PROYECTADO]`** Futura migración editorial/reputación (`municipal_secretariats`,
  `news_articles`, `citizen_reputation_ledgers`, políticas `storage.objects` y retención de
  `system_telemetry_logs`).

---

## 6. Dependencias y Flujo de Datos

- **Consume definiciones contractuales de:** `@floripa-dignidade/contracts` (roles RBAC y
  proveedores `SocialIdentityProviderSchema`), `@floripa-dignidade/telemetry` y
  `apps/content-manager-system`.
- **Consumido por:** `libs/tools` (`ProvisionInitialSupabaseDatabase`, `AuditSupabaseResources`,
  `SupabaseExpectedResourcesCatalog`), `scripts/`, `apps/content-manager-system`,
  `apps/floripa-dignidade` y
  `libs/modules/{identity,newsletter,messaging-engine,territorial-engine}`.

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos

- **Soporte relacional de credenciales locales y vínculos federados OAuth/OIDC:** Cubierto mediante
  `database/04_citizen_credentials_and_sessions.sql` con RLS `TO service_role`.

### Desalineamientos Vivos Pendientes

1. **Desacoplamiento sin FK entre CMS (`SERIAL` IDs) y Ledgers (`UUID` IDs) y entre ledgers
   operacionales.**
2. **Triggers `BEFORE UPDATE` faltantes en `direct_messages_ledger` y `group_memberships_ledger`.**
3. **Políticas declarativas de `storage.objects` y retención/particionado de
   `system_telemetry_logs`.**

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\database\00_migration_master_schema.sql
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\database\02_ecosystem_operational_ledgers.sql
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\database\03_payload_cms_schema.sql
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\database\04_citizen_credentials_and_sessions.sql
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\tools\src\lib\supabase-auditor\constants\SupabaseExpectedResourcesCatalog.ts
```
