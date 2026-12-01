# CONTEXT-tools — Motores de Automatización, Auditoría Cloud y Provisión SQL (`libs/tools`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `libs/tools`
- **Archivo conceptual:** `.docs-projects/libs/tools/CONTEXT-tools.md`
- **Paquete:** `@floripa-dignidade/tools` (`package.json`: `v1.3.2`; `src/index.ts`:
  `TOOLS_BUNKER_VERSION = '1.3.6'`; `private: true`, `type: "module"`, `sideEffects: false`,
  `exports: { ".": { "types": "./src/index.ts", "import": "./src/index.ts", "default": "./src/index.ts" } }`)
- **Tags Nx:** `scope:tools`, `type:tool`, `platform:node`
- **Runtime:** Node.js `20+` (`node:{fs,path,net,tls,crypto,readline/promises,process}`,
  `pg ^8.20.0`).
- **Verificación (`pnpm`):**
  - `pnpm exec nx typecheck @floripa-dignidade/tools`
    (`tsc -p libs/tools/tsconfig.lib.json --noEmit`)
  - `pnpm exec nx lint @floripa-dignidade/tools` (`@nx/eslint:lint`)
  - `pnpm exec nx build @floripa-dignidade/tools` (`@nx/js:swc` $\rightarrow$ `dist/libs/tools`)
  - `pnpm weaver:build` · `pnpm audit:workspace` · `pnpm audit:infrastructure` ·
    `pnpm db:audit:connection` · `pnpm db:audit:resources` · `pnpm db:dump:snapshot` ·
    `pnpm db:provision:initial`
- **Estándares aplicables:** OEDP-V18.1 (Source-First / Clean Paths), ADR 0002, ADR 0003, ADR 0015
  (PostgreSQL TLS + S3 + HTTPS), ADR 0018 (Cero `baseUrl`), ADR 0030 (Compilador Weaver dual +
  paridad trilingüe), FD-EST-DB-02 (`02_plan_provisionamiento_base_de_datos_supabase.md`), ISO/IEC
  11179, ISO/IEC 25010, ISO/IEC 27001, AWS SigV4, LGPD (Lei 13.709/2018).

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Proveer la biblioteca programática de automatización, compilación i18n,
  auditoría estructural del monorepo, diagnóstico activo de credenciales/servicios cloud,
  introspección/volcado LGPD de PostgreSQL, provisión idempotente SQL y limpieza _Source-First_ para
  ser consumida por `scripts/` y pipelines CI/CD.
- **Lo que SÍ hace:**
  - **Compilador Lingüístico Weaver (`i18n-builder`, `18` archivos):** Escanea `libs/` y `apps/` en
    paralelo, soporta `FOLDER_PER_LOCALE` y `LEGACY_FLAT_FILE`, verifica paridad de archivos y
    claves hoja frente a `pt-BR`, detecta colisiones de módulo, purga diccionarios previos, emite
    `<locale>.json` ordenados y persiste `reports/internationalization-audit-report.json`.
  - **Auditor de Infraestructura Cloud (`infrastructure-auditor`, `28` archivos):** Ejecuta sondas
    concurrentes contra PostgreSQL (TCP + paquete binario `SSLRequest` + `tls`), Supabase PostgREST,
    Supabase Storage S3 (firma AWS SigV4 pura HMAC-SHA256 preservando `/storage/v1/s3`), Resend
    (`restricted_api_key`), Google Gemini API, Hugging Face Router (`router.huggingface.co` +
    normalización legacy) y Meta WhatsApp (`timingSafeEqual`), escribiendo
    `reports/infrastructure/infrastructure-secrets-audit-report.json`.
  - **Auditor y Provisionador SQL de Supabase (`supabase-auditor`, `22` archivos):** Ejecuta
    diagnóstico SQL/HTTP (`AuditSupabaseConnection`), introspección de catálogo/tablas/RLS/buckets y
    análisis de brechas (`AuditSupabaseResources`), volcado seguro en solo lectura con
    enmascaramiento LGPD y omisión de secretos (`AuditSupabaseDumpSnapshot`), y aplicación
    transaccional idempotente de `database/*.sql` con `pg_advisory_xact_lock(842900171)` y checksums
    SHA-256 (`ProvisionInitialSupabaseDatabase` en modo `DRY_RUN` por defecto o `APPLY`).
  - **Auditor de Conformidad Nx/TS/ESM (`workspace-conformance`, `7` archivos):** Verifica
    `"type": "module"`, drift `@nx/*`, tríada de tags `scope:*`/`type:*`/`platform:*`, `extends`
    hacia `tsconfig.base.json`, prohibición de `baseUrl`, visibilidad de Project Service y ausencia
    de autorreferencias circulares en `tsconfig.lib.json`.
  - **Auditores Auxiliares e Ingesta CLI (`build-auditor` `6`, `maintenance-tools` `2`,
    `financial-tools` `1`):** Verifica artefactos de `@floripa-dignidade/exceptions`
    (`AuditExceptionsBuildArtifacts`), purga emisiones huérfanas confinada al monorepo
    (`ExecutePurgeOrchestrator` / `ExecuteRecursiveEmissionsPurge`) y coordina la ingesta
    interactiva XLSX con carga perezosa (`ExecuteFinancialIngestionOrchestrator`).
- **Lo que NO hace:**
  - No se ejecuta en navegador ni Vercel Edge Runtime (usa APIs nativas `node:*` y `pg`).
  - No define los runners invocables desde terminal (residen en `scripts/`, Workspace `33/34`).
  - No valida los JSON i18n contra sus esquemas `*.i18n.schema.ts` individuales durante
    `pnpm weaver:build`.
  - No cuenta aún con pruebas unitarias ni target `test` en `project.json`.

---

## 3. Convenciones e Invariantes Obligatorios

1. **Confinamiento al Monorepo:** `ResolveWorkspaceRootDirectory` asciende buscando
   `pnpm-workspace.yaml` / `nx.json`; `ResolveSiloModuleIdentifier` bloquea rutas con `..` o fuera
   de raíz; `ExecutePurgeOrchestrator` exige `isPathWithinWorkspaceBoolean` y
   `ExecuteRecursiveEmissionsPurge` protege `.config.*`, `next-env.d.ts`, `jest.preset.js` y
   directorios de sistema.
2. **Seguridad de Provisión SQL (`ProvisionInitialSupabaseDatabase`):** Opera por defecto en
   `DRY_RUN` (`BEGIN READ ONLY`), usa `pg_advisory_xact_lock`, normaliza `\r\n -> \n` antes de
   calcular SHA-256 y aborta con `MIGRATION_CHECKSUM_MISMATCH_DETECTED` ante deriva de migraciones
   ya registradas en `public.ecosystem_schema_migrations`.
3. **Blindaje LGPD en Volcados (`AuditSupabaseDumpSnapshot`):** Exige
   `isLgpdPiiMaskingAppliedBoolean: z.literal(true)`, sustituye columnas con
   `password|token|secret|salt|hash|key|credential` por `'[OMITTED_SECRET]'` y enmascara PII vía
   `MaskCitizenIdentity`.
4. **Higiene TLS y Pooler en Clientes Postgres (`CreateSanitizedPostgresClient`):** Purga `sslmode`,
   `sslrootcert`, `sslcert`, `sslkey`, `uselibpqcompat`; prioriza `DIRECT_DATABASE_URL` cuando
   `preferDirectMigrationConnectionBoolean: true`; soporta `SUPABASE_DB_ROOT_CERT_PEM`; nunca expone
   contraseñas ni URIs en reportes.
5. **Exclusión de Salidas en Weaver (`WeaverConfiguration`):** Excluye
   `apps/floripa-dignidade/src/app/i18n`, `schemas/`, `node_modules`, `reports`, `public`, etc., y
   ordena alfabéticamente módulos con salto final `\n`.
6. **Lazy Loading de Dependencias Pesadas:** `ExecuteFinancialIngestionOrchestrator` importa
   `@floripa-dignidade/financial-ingestion-engine` recién tras confirmar en disco la existencia del
   `.xlsx`.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`89` archivos, sin `README.md`)

```text
libs/tools/
├── package.json | project.json | tsconfig.json | tsconfig.lib.json
└── src/
    ├── index.ts                                                # Master Barrel (TOOLS_BUNKER_VERSION = '1.3.6', 94 líneas)
    └── lib/
        ├── i18n-builder/                                       # 18 archivos (Weaver Engine)
        │   ├── InternationalizationDictionaryBuilder.ts (206)  # Orquestador + modo Fail-Fast
        │   ├── constants/{ResolveWorkspaceRootDirectory (50), WeaverConfiguration (170)}.ts
        │   ├── schemas/WeaverContracts.schema.ts (92)
        │   └── atomic/{AuditLocaleKeyParity (185), CollectLinguisticLeafKeyPaths (49), DetectLinguisticSiloFormat (57), DiscoverLinguisticSiloDirectories (99), ExtractSiloLocaleDictionaries (174), InitializeWeaverInfrastructure (149), ParseLinguisticJsonFile (123), PersistDictionariesAndAuditReport (149), ProcessIndividualLinguisticSilo (158), ReadLocaleFolderNamespaces (116), ResolveSiloModuleIdentifier (102), ScanAndExtractLinguisticSilos (198), WriteLocaleDictionariesToDisk (67), WriteWeaverAuditReportToDisk (89)}.ts
        ├── infrastructure-auditor/                             # 28 archivos (Sondas Cloud + SigV4)
        │   ├── AuditCloudInfrastructureSecrets.ts (168)
        │   ├── schemas/CloudInfrastructureAuditReport.schema.ts (161)
        │   ├── atoms/{AssembleCognitiveProbesQueue (52), CalculateInfrastructureAuditMetrics (66), PersistInfrastructureAuditReportToDisk (46)}.ts
        │   └── probes/
        │       ├── {AuditPostgresDatabaseProbe (139), AuditSupabaseRestProbe (170), AuditSupabaseStorageS3Probe (142), AuditResendEmailProbe (146), AuditGoogleGeminiCognitiveProbe (187), AuditHuggingFaceCognitiveProbe (176), AuditWhatsAppMetaGatewayProbe (147)}.ts
        │       └── atoms/
        │           ├── {ParsePostgresConnectionTarget (69), ExecutePostgresSocketHandshake (131), ResolvePostgresProbeVerdict (46), TriageSupabaseRestResponse (165), ExtractSanitizedS3Configuration (89), BuildAwsSigV4StorageRequest (132), TriageSupabaseStorageS3Response (174), TriageResendProbeResponse (233), TriageGeminiProbeResponse (170), ResolveHuggingFaceProbeConfiguration (173), TriageHuggingFaceProbeResponse (214), ExecuteWhatsAppCryptographicHandshake (106)}.ts
        │           └── sigv4/{schemas/AwsSigV4StorageRequest.schema (97), ComputeAwsSigV4AuthorizationHeader (87), DeriveAwsSigV4SigningKey (50), ResolveAwsSigV4EndpointCoordinates (83)}.ts
        ├── supabase-auditor/                                   # 22 archivos (SQL, RLS, Dump LGPD, Provisioner)
        │   ├── {AuditSupabaseConnection (178), AuditSupabaseResources (214), AuditSupabaseDumpSnapshot (193), ProvisionInitialSupabaseDatabase (431)}.ts
        │   ├── constants/SupabaseExpectedResourcesCatalog.ts (119)
        │   ├── schemas/{SupabaseConnectionReport (114), SupabaseResourcesAuditReport (149), SupabaseDumpSnapshotReport (118), SupabaseProvisioningReport (129)}.schema.ts
        │   ├── atoms/{AnalyzePostgresExecutionError (93), CreateSanitizedPostgresClient (234), EvaluateSupabaseResourcesGap (213), PersistSupabaseReportToDisk (123), ResolveSupabaseAuditHelpers (115), SanitizeAndSampleTableRows (233)}.ts
        │   └── probes/{ExecuteSqlConnectionDiagnostic (181), ExecuteSupabaseHttpLayersDiagnostic (193), FetchPostgresCatalogObjects (177), FetchPostgresDefinitionsDump (145), FetchPostgresSanitizedTablesData (219), FetchPostgresTablesGranularAudit (190), FetchSupabaseStorageBuckets (174)}.ts
        ├── workspace-conformance/                              # 7 archivos (Conformidad Monorepo)
        │   ├── AuditWorkspaceConformance.ts (156) | schemas/WorkspaceConformanceReport.schema.ts (71)
        │   └── atoms/{DiscoverWorkspaceDirectories (90), AuditIndividualWorkspace (65), AuditWorkspacePackageJson (129), AuditWorkspaceProjectJson (92), AuditWorkspaceTypeScriptConfig (192)}.ts
        ├── build-auditor/                                      # 6 archivos (Auditor Exceptions)
        │   ├── AuditExceptionsBuildArtifacts.ts (211) | schemas/BuildAuditReport.schema.ts (35)
        │   └── i18n/{BuildAuditorI18n.schema.ts (75), {pt-BR,es-ES,en-US}/buildAuditor.json (13 c/u)}
        ├── maintenance-tools/                                  # 2 archivos (Purga Source-First)
        │   └── {ExecutePurgeOrchestrator (168), ExecuteRecursiveEmissionsPurge (165)}.ts
        └── financial-tools/                                    # 1 archivo (Ingesta XLSX CLI)
            └── ExecuteFinancialIngestionOrchestrator.ts (178)
```

### 4.2. Ficha Funcional por Subsistema

#### A. `i18n-builder/` (`18` archivos)

- **`BuildInternationalizationDictionaries` (`206` líneas):** Purga `dictionaries/`, valida permisos
  `W_OK`, descubre silos bajo `libs/` y `apps/`, detecta colisiones de módulo, audita paridad contra
  `pt-BR`, persiste diccionarios compilados + `reports/internationalization-audit-report.json` y
  falla rápido si `isFailFastOnParityViolationBoolean: true`.

#### B. `infrastructure-auditor/` (`28` archivos)

- **`AuditCloudInfrastructureSecrets` (`168` líneas):** Ejecuta concurrentemente sondas Postgres
  (`SSLRequest` + `tls`), Supabase Rest (`/rest/v1/`), Storage S3 (`BuildAwsSigV4StorageRequest`
  preservando `/storage/v1/s3`), Resend (`/domains`), cola cognitiva (`Gemini` / `HF Router`) y
  WhatsApp (`timingSafeEqual`), validando contra `CloudInfrastructureAuditReportSchema` y
  escribiendo `reports/infrastructure/infrastructure-secrets-audit-report.json`.

#### C. `supabase-auditor/` (`22` archivos)

- **`AuditSupabaseConnection` (`178` líneas):** Ejecuta en paralelo `ExecuteSqlConnectionDiagnostic`
  (`181`) y `ExecuteSupabaseHttpLayersDiagnostic` (`193`) $\rightarrow$
  `reports/supabase/connection-diagnostic-report.json`.
- **`AuditSupabaseResources` (`214` líneas):** Consulta catálogo (`FetchPostgresCatalogObjects`
  `177`), tablas/RLS/grants (`FetchPostgresTablesGranularAudit` `190`) y buckets
  (`FetchSupabaseStorageBuckets` `174`), contrasta con `SUPABASE_EXPECTED_RESOURCES_CATALOG`
  (`EvaluateSupabaseResourcesGap` `213`) $\rightarrow$
  `reports/supabase/resources-audit-report.json`.
- **`AuditSupabaseDumpSnapshot` (`193` líneas):** Extrae DDL de funciones/triggers
  (`FetchPostgresDefinitionsDump` `145`) y muestrea tablas (`FetchPostgresSanitizedTablesData` `219`
  $\rightarrow$ `SanitizeAndSampleTableRows` `233`) $\rightarrow$
  `reports/supabase/database-dump-snapshot-report.json`.
- **`ProvisionInitialSupabaseDatabase` (`431` líneas):** Descubre `database/*.sql` en orden
  numérico, adquiere `pg_advisory_xact_lock(842900171)` en transacción (`BEGIN` /
  `BEGIN READ ONLY`), verifica checksums SHA-256 en `ecosystem_schema_migrations`, aplica pendientes
  $\rightarrow$ `reports/supabase/provisioning-report.json`.

#### D. `workspace-conformance/`, `build-auditor/`, `maintenance-tools/`, `financial-tools/`

- **`AuditWorkspaceConformance` (`156` líneas):** Descubre workspaces con `project.json`, audita
  ESM/drift Nx, tríada de tags y reglas `tsconfig*` $\rightarrow$
  `reports/conformance/workspace-conformance-audit-report.json`.
- **`AuditExceptionsBuildArtifacts` (`211` líneas):** Audita `dist/out-tsc/libs/core/exceptions` y
  `dist/libs/core/exceptions` $\rightarrow$ `reports/exceptions-build-audit.json`.
- **`ExecutePurgeOrchestrator` (`168` líneas) + `ExecuteRecursiveEmissionsPurge` (`165` líneas):**
  Limpian `.js`/`.d.ts`/`.map`/`.tsbuildinfo` huérfanos en código fuente protegiendo configuraciones
  y directorios de sistema.
- **`ExecuteFinancialIngestionOrchestrator` (`178` líneas):** Captura ruta `.xlsx` por consola,
  verifica existencia en disco, carga dinámicamente `@floripa-dignidade/financial-ingestion-engine`
  e invoca `ExtractWorkbookData` $\rightarrow$ `PersistFinancialLedgerToCloud`.

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** Compilador Weaver (`i18n-builder`), auditor activo de infraestructura cloud
  con firma AWS SigV4 (`infrastructure-auditor`), suite completa de introspección/volcado
  LGPD/provisión SQL (`supabase-auditor`), auditor de conformidad (`workspace-conformance`),
  purgador (`maintenance-tools`) e ingesta XLSX CLI (`financial-tools`).
- **`[IMPLEMENTADO]`** Paridad de dependencias en `package.json`: todos los paquetes declarados
  (`9/9`) son consumidos en `src/`.
- **`[PARCIAL]`** Alineación del enum Gemini en `infrastructure-auditor`, actualización de
  `SupabaseExpectedResourcesCatalog` (`20` tablas + RLS CMS), uso uniforme de
  `ResolveWorkspaceRootDirectory()`, eliminación de doble `ReportForensicException`, modernización
  de `build-auditor` y reducción SRP (`36` archivos `> 150` líneas).
- **`[PROYECTADO]`** Validación semántica de esquemas `*.i18n.schema.ts` en `i18n-builder`,
  implementación de dimensiones `ROOT_PATHS_SYMMETRY` y `QA_MIRROR_INTEGRITY` en
  `workspace-conformance`, `README.md` y pruebas unitarias espejo en `tests/` (`target test`).

---

## 6. Dependencias y Flujo de Datos

- **Consume (en código real `src/`):**
  - `@floripa-dignidade/contracts` (`DEFAULT_LOCALE_IDENTIFIER`,
    `SUPPORTED_LOCALE_CODES_COLLECTION`, `SUPPORTED_LOCALES_REGISTRY`)
  - `@floripa-dignidade/environment-validator` (`GatherEnvironmentMetadata`,
    `PostgresUniformResourceLocatorSchema`, `SupabaseUniformResourceLocatorSchema`)
  - `@floripa-dignidade/exceptions` (`GlobalBaseException`, `InternalSystemException`,
    `MapHttpErrorToException`, `ValidationException`)
  - `@floripa-dignidade/shared-utility` (`MaskCitizenIdentity`, `TIdentityMaskingStrategy`)
  - `@floripa-dignidade/telemetry` (`EmitTelemetrySignal`, `GenerateCorrelationIdentifier`,
    `ReportForensicException`, `ResolveCorrelationIdentifier`, `TraceExecutionTime`, schemas/tipos)
  - `@floripa-dignidade/financial-ingestion-engine` (carga perezosa dinámica en
    `ExecuteFinancialIngestionOrchestrator.ts`)
  - `pg` (`^8.20.0`), `zod` (`^3.25.76`), `@swc/helpers` (`~0.5.18`), APIs nativas `node:*`.
- **Consumido por:** `scripts/src/*` (`10` de los `12` runners CLI).
- **Salidas en disco y BD:** `apps/floripa-dignidade/src/app/i18n/dictionaries/*.json`,
  `reports/{internationalization-audit-report,exceptions-build-audit}.json`,
  `reports/infrastructure/*.json`, `reports/supabase/*.json`, `reports/conformance/*.json`, y
  `public.ecosystem_schema_migrations` en Supabase.

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos / Verificados en el Ecosistema

- **Tabla financiera esperada (`project_financial_ledger`):** Verificado que
  `SupabaseExpectedResourcesCatalog.ts`, `database/02_ecosystem_operational_ledgers.sql` y
  `financial-ingestion-engine` coinciden en `project_financial_ledger` (sin conflicto real con
  `public_expenditure_ledgers`).

### Desalineamientos Vivos Pendientes

1. **`[P0 — Bug de Esquema/Reporte]` Colisión de `providerIdentifier` en sonda Google Gemini:**
   - _Hallazgo:_ `InfrastructureProviderIdentifierSchema`
     (`CloudInfrastructureAuditReport.schema.ts`) no incluye `'GOOGLE_GEMINI_COGNITIVE_INFERENCE'`,
     forzando a `AuditGoogleGeminiCognitiveProbe.ts` y `TriageGeminiProbeResponse.ts` a emitir
     `'HUGGING_FACE_COGNITIVE_INFERENCE'`.
   - _Propuesta gradual:_ Añadir `'GOOGLE_GEMINI_COGNITIVE_INFERENCE'` al enum y actualizar ambos
     aparatos Gemini.
2. **`[P1 — Catálogo Supabase]` Omisión de `citizen_users_sessions`/`payload_kv` e
   `isRlsRequiredBoolean: false` en tablas CMS:**
   - _Hallazgo:_ `SupabaseExpectedResourcesCatalog.ts` lista `19` tablas omitiendo
     `citizen_users_sessions` y `payload_kv` (sí creadas por `database/03_payload_cms_schema.sql`),
     y fija `isRlsRequiredBoolean: false` en todas las tablas CMS pese a que `03_` habilita RLS en
     las `10`.
   - _Propuesta gradual:_ Actualizar el catálogo a las `20` tablas reales con
     `isRlsRequiredBoolean: true` en las tablas CMS.
3. **`[P1 — Seguridad TLS]` `rejectUnauthorized: false` fijo en socket Postgres y máscara
   telefónica:**
   - _Hallazgo:_ `ExecutePostgresSocketHandshake.ts` usa `rejectUnauthorized: false` sin soportar
     `SUPABASE_DB_ROOT_CERT_PEM`; `SanitizeAndSampleTableRows.ts` enmascara columnas de
     teléfono/WhatsApp con estrategia `'BRAZILIAN_DOCUMENT'`.
   - _Propuesta gradual:_ Soportar `SUPABASE_DB_ROOT_CERT_PEM` en `ExecutePostgresSocketHandshake` y
     añadir estrategia dedicada `'PHONE_NUMBER'` para columnas telefónicas.
4. **`[P1/P2 — Portabilidad, Doble Reporte y Código Muerto en `build-auditor`]`:**
   - _Hallazgo:_
     - `AuditCloudInfrastructureSecrets.ts`, `AuditWorkspaceConformance.ts`,
       `ExecutePurgeOrchestrator.ts` y `ExecuteFinancialIngestionOrchestrator.ts` usan
       `process.cwd()` en vez de `ResolveWorkspaceRootDirectory()`.
     - `AuditSupabaseConnection`, `AuditSupabaseResources`, `AuditSupabaseDumpSnapshot`,
       `ProvisionInitialSupabaseDatabase` y `AuditCloudInfrastructureSecrets` re-ejecutan
       `ReportForensicException` sobre `GlobalBaseException` ya reportadas por sus sondas/átomos;
       `FetchPostgresSanitizedTablesData.ts` consulta `LIMIT 50` cuando muestrea `20`.
     - `build-auditor/i18n/*` (`BuildAuditorI18n.schema.ts` + `3` JSONs) es código muerto tejido por
       Weaver en `apps/floripa-dignidade/src/app/i18n/dictionaries/`, y
       `AuditExceptionsBuildArtifacts.ts` audita `dist/out-tsc/libs/core/exceptions` (inexistente
       bajo Source-First `noEmit: true`).
     - `WorkspaceConformanceReport.schema.ts` define `'ROOT_PATHS_SYMMETRY'` y
       `'QA_MIRROR_INTEGRITY'` sin implementarse todavía.
   - _Propuesta gradual:_ Extraer `ResolveWorkspaceRootDirectory` a un helper raíz de `libs/tools`,
     evitar doble `ReportForensicException`, ajustar `LIMIT 20`, retirar o modernizar
     `build-auditor` (eliminando su silo i18n no usado), e implementar `ROOT_PATHS_SYMMETRY`.
5. **`[P2 — SRP `> 150`líneas,`README.md`, Versiones y Deuda `OEDP-V18.1`]`:**
   - _Hallazgo:_
     - **`36` archivos superan `150` líneas** (`6` en `i18n-builder`, `11` en
       `infrastructure-auditor`, `1` en `build-auditor`, `1` en `financial-tools`, `2` en
       `maintenance-tools`, `13` en `supabase-auditor` [hasta `431` líneas en
       `ProvisionInitialSupabaseDatabase.ts`], `2` en `workspace-conformance`).
     - Falta `README.md` y target `test` en `project.json`; `package.json` declara `1.3.2` vs
       `'1.3.6'` (`TOOLS_BUNKER_VERSION`) en `src/index.ts`; `tsconfig.json` conserva `"references"`
       y `tsconfig.lib.json` omite `"src/**/*.json"`.
     - Persisten términos legados (`Zenith`, `Bunker`, `Aduana`, `Sovereign`, `enjambre`,
       `Swiss-Watch Swarm`, `Orquestador supremo`) y casteos `as ModuleIdentifier` /
       `as OperationCode` en `maintenance-tools`, `workspace-conformance`, `build-auditor` y
       `financial-tools`.
   - _Propuesta gradual:_ Atomizar progresivamente archivos `> 150` líneas, añadir `README.md` y
     specs espejo en `tests/`, sincronizar versión y purgar términos heredados.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

Para auditar o refactorizar por subsistema desde `_granular-snapshoots/targets-list.txt`
(`pnpm run granular`):

- **Raíz y Compilador Weaver (`i18n-builder`):**

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\tools\src\index.ts
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\tools\src\lib\i18n-builder
```

- **Auditor de Infraestructura Cloud & SigV4:**

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\tools\src\lib\infrastructure-auditor
```

- **Auditor y Provisionador SQL de Supabase:**

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\tools\src\lib\supabase-auditor
```

- **Conformidad, Mantenimiento e Ingesta CLI:**

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\tools\src\lib\workspace-conformance
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\tools\src\lib\maintenance-tools
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\tools\src\lib\financial-tools
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\tools\src\lib\build-auditor
```
