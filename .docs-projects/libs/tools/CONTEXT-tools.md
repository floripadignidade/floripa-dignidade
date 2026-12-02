# CONTEXT-tools — Motores de Automatización, Auditoría Cloud y Provisión SQL (`libs/tools`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `libs/tools`
- **Archivo conceptual:** `.docs-projects/libs/tools/CONTEXT-tools.md`
- **Paquete:** `@floripa-dignidade/tools` (`package.json`: `v1.3.2`; `src/index.ts`:
  `TOOLS_MODULE_VERSION = '1.3.7'`; `private: true`, `type: "module"`, `sideEffects: false`,
  `exports: { ".": { "types": "./src/index.ts", "import": "./src/index.ts", "default": "./src/index.ts" } }`)
- **Tags Nx:** `scope:tools`, `type:tool`, `platform:node`
- **Runtime:** Node.js `20+` (`node:{fs,path,net,tls,crypto,readline/promises,process}`,
  `pg ^8.23.1`).
- **Verificación (`pnpm`):**
  - `pnpm exec nx typecheck @floripa-dignidade/tools`
    (`tsc -p libs/tools/tsconfig.lib.json --noEmit`)
  - `pnpm exec nx lint @floripa-dignidade/tools` (`@nx/eslint:lint`)
  - `pnpm exec nx build @floripa-dignidade/tools` (`@nx/js:swc` -> `dist/libs/tools`)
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
  auditoría estructural del monorepo, diagnóstico activo multi-proveedor de credenciales/servicios
  cloud, introspección/volcado LGPD de PostgreSQL, provisión idempotente SQL y limpieza
  _Source-First_ para ser consumida por `scripts/` y pipelines CI/CD.
- **Lo que SÍ hace:**
  - **Compilador Lingüístico Weaver (`i18n-builder`, `18` archivos):** Consolida silos
    `FOLDER_PER_LOCALE` y `LEGACY_FLAT_FILE` (`30` módulos en `pt-BR`, `es-ES`, `en-US`) emitiendo
    `reports/internationalization-audit-report.json`.
  - **Auditor de Infraestructura Cloud (`infrastructure-auditor`, `35` archivos):** Ejecuta sondas
    concurrentes contra PostgreSQL (TCP + `SSLRequest` + TLS PEM opcional en
    `ExecutePostgresSocketHandshake`), Supabase PostgREST, Supabase Storage S3 (AWS SigV4
    preservando `/storage/v1/s3`), Resend (`restricted_api_key`), cola cognitiva dinámica (**Groq
    Cloud**, **OpenRouter**, **Google Gemini**, **Hugging Face Router**) y Meta WhatsApp
    (`timingSafeEqual`), validando contra `CloudInfrastructureAuditReportSchema`, extrayendo
    cabeceras `x-ratelimit-*` / `retry-after` y renderizando la matriz ANSI mediante
    `RenderCloudInfrastructureAuditMatrix`.
  - **Auditor y Provisionador SQL de Supabase (`supabase-auditor`, `22` archivos):** Diagnóstico
    SQL/HTTP (`AuditSupabaseConnection`), introspección y catálogo de `21` tablas
    (`AuditSupabaseResources`), volcado seguro LGPD (`AuditSupabaseDumpSnapshot`) y provisión
    transaccional idempotente (`ProvisionInitialSupabaseDatabase`).
  - **Auditor de Conformidad (`workspace-conformance`, `7` archivos):** Verifica `33/33` workspaces.
  - **Auditores Auxiliares e Ingesta CLI (`build-auditor`, `maintenance-tools`,
    `financial-tools`):** `AuditExceptionsBuildArtifacts` (Source-First), purga recursiva de
    emisiones y carga XLSX CLI.
- **Lo que NO hace:**
  - No se ejecuta en navegador ni Vercel Edge Runtime (usa `node:*` y `pg`).
  - No define los disparadores invocables desde terminal (residen en `scripts/`).

---

## 3. Convenciones e Invariantes Obligatorios

1. **Confinamiento al Monorepo:** `ResolveWorkspaceRootDirectory` impide escapes de ruta en los
   procesos CLI.
2. **Cola Cognitiva Dinámica (`AssembleCognitiveProbesQueue`):** Despacha sondas únicamente para los
   secretos configurados (`GROQ_API_KEY`, `OPENROUTER_API_KEY`, `GOOGLE_GEMINI_API_KEY`,
   `HUGGING_FACE_API_TOKEN`), cayendo en `GROQ` (`UNCONFIGURED_CREDENTIALS`) si no hay ninguno.
3. **Verificación de Cuotas Oficiales (`TriageOpenAICompatibleProbeResponse`):** Registra
   `x-ratelimit-*` y `retry-after`, y clasifica `401/402/403` como `AUTHENTICATION_REJECTED`,
   `429/503` como `DEGRADED_LATENCY` y `400/404/422/5xx` como `UNREACHABLE_FAILURE`.
4. **Seguridad de Provisión SQL y Volcados LGPD:** `DRY_RUN` por defecto, `pg_advisory_xact_lock`,
   SHA-256 determinista, `[OMITTED_SECRET]` y enmascaramiento vía `MaskCitizenIdentity`.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`96` archivos)

```text
libs/tools/
├── package.json | project.json | tsconfig.json | tsconfig.lib.json
└── src/
    ├── index.ts                                                # Barril maestro (TOOLS_MODULE_VERSION = '1.3.7')
    └── lib/
        ├── i18n-builder/                                       # 18 archivos (Weaver Engine)
        ├── infrastructure-auditor/                             # 35 archivos (Sondas Cloud + SigV4 + Groq/OpenRouter)
        │   ├── AuditCloudInfrastructureSecrets.ts              # 168 líneas
        │   ├── schemas/CloudInfrastructureAuditReport.schema.ts # 9 proveedores incl. GROQ y OPENROUTER
        │   ├── atoms/
        │   │   ├── AssembleCognitiveProbesQueue.ts
        │   │   ├── CalculateInfrastructureAuditMetrics.ts
        │   │   ├── PersistInfrastructureAuditReportToDisk.ts
        │   │   └── RenderCloudInfrastructureAuditMatrix.ts     # 99 líneas (exportado vía src/index.ts)
        │   └── probes/
        │       ├── {AuditGoogleGeminiCognitiveProbe, AuditHuggingFaceCognitiveProbe, AuditOpenAICompatibleCognitiveProbe, AuditPostgresDatabaseProbe, AuditResendEmailProbe, AuditSupabaseRestProbe, AuditSupabaseStorageS3Probe, AuditWhatsAppMetaGatewayProbe}.ts
        │       └── atoms/
        │           ├── {BuildAwsSigV4StorageRequest, BuildCognitiveProbeOutcomeSnapshot, ClassifyOpenAICompatibleProbeError, ExecutePostgresSocketHandshake, ExecuteWhatsAppCryptographicHandshake, ExtractSanitizedS3Configuration, OpenAICompatibleProbeDescriptors, ParsePostgresConnectionTarget, ResolveHuggingFaceProbeConfiguration, ResolveOpenAICompatibleProbeConfiguration, ResolvePostgresProbeVerdict, TriageGeminiProbeResponse, TriageHuggingFaceProbeResponse, TriageOpenAICompatibleProbeResponse, TriageResendProbeResponse, TriageSupabaseRestResponse, TriageSupabaseStorageS3Response}.ts
        │           └── sigv4/{schemas/AwsSigV4StorageRequest.schema.ts, ComputeAwsSigV4AuthorizationHeader.ts, DeriveAwsSigV4SigningKey.ts, ResolveAwsSigV4EndpointCoordinates.ts}
        ├── supabase-auditor/                                   # 22 archivos (SQL, RLS, Dump LGPD, Provisioner)
        ├── workspace-conformance/                              # 7 archivos (Conformidad Monorepo)
        ├── build-auditor/                                      # 6 archivos (Auditor Exceptions)
        ├── maintenance-tools/                                  # 2 archivos (Purga Source-First)
        └── financial-tools/                                    # 1 archivo (Ingesta XLSX CLI)
```

### 4.2. Ficha Funcional Actualizada (`Capa 3 — 2026-12-02`)

- **`CloudInfrastructureAuditReport.schema.ts`:** Incorpora `'GROQ_COGNITIVE_INFERENCE'` y
  `'OPENROUTER_COGNITIVE_INFERENCE'` en `InfrastructureProviderIdentifierSchema`.
- **`AuditOpenAICompatibleCognitiveProbe.ts` + átomos (`OpenAICompatibleProbeDescriptors.ts`,
  `ResolveOpenAICompatibleProbeConfiguration.ts`, `ClassifyOpenAICompatibleProbeError.ts`,
  `TriageOpenAICompatibleProbeResponse.ts`, `BuildCognitiveProbeOutcomeSnapshot.ts`):** Sonda DRY
  para Groq Cloud (`gsk_*`, `max_completion_tokens: 1`, `openai/gpt-oss-120b`) y OpenRouter
  (`sk-or-*`, `max_tokens: 1`, `openrouter/free`, `HTTP-Referer`, `X-OpenRouter-Title`) con captura
  de cabeceras `x-ratelimit-*`.
- **`AuditHuggingFaceCognitiveProbe.ts`:** Restaurada la exportación
  `AuditHuggingFaceCognitiveProbe` conectada con `ResolveHuggingFaceProbeConfiguration` y
  `TriageHuggingFaceProbeResponse`.
- **`RenderCloudInfrastructureAuditMatrix.ts` (`99` líneas):** Renderiza la matriz ANSI tabulada
  exportada desde `libs/tools/src/index.ts` para consumo directo en `scripts/`.

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** Compilador Weaver (`30` módulos), sondas Supabase/Postgres/Resend/WhatsApp,
  sondas cognitivas multi-proveedor (`GROQ`, `OPENROUTER`, `GOOGLE_GEMINI`, `HUGGING_FACE`),
  renderizador ANSI desacoplado y provisión SQL idempotente (`21` tablas).
- **`[PARCIAL]`** Higiene P2 interna descrita en la Sección `7`.

---

## 6. Dependencias y Flujo de Datos

- **Consume (`package.json`):** `@floripa-dignidade/contracts`,
  `@floripa-dignidade/environment-validator`, `@floripa-dignidade/exceptions`,
  `@floripa-dignidade/financial-ingestion-engine`, `@floripa-dignidade/shared-utility`,
  `@floripa-dignidade/telemetry`, `pg`, `zod`, `@swc/helpers`, `node:*`.
- **Consumido por:** `scripts/src/*`.

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos (`2026-12-02 — Capa 3`)

- **Colisión `providerIdentifier` Gemini (`HUGGING_FACE_COGNITIVE_INFERENCE`):** Corregido hacia
  `'GOOGLE_GEMINI_COGNITIVE_INFERENCE'`.
- **Catálogo Supabase (`19` vs `21` tablas):** Actualizado `SupabaseExpectedResourcesCatalog` a `21`
  tablas con `isRlsRequiredBoolean: true`.
- **Soporte Groq Cloud & OpenRouter, extracción de `RenderCloudInfrastructureAuditMatrix.ts` y
  restauración de `AuditHuggingFaceCognitiveProbe.ts`:** Completados.

### Mejoras Pendientes (Higiene P2 No Bloqueante)

1. **Paridad de versión y retiro de alias legado:** Alinear `libs/tools/package.json` (`1.3.2` ->
   `1.3.7`) y retirar `@deprecated TOOLS_BUNKER_VERSION` de `libs/tools/src/index.ts`.
2. **Certificado TLS PEM en Postgres y raíz determinista:** Pasar
   `environmentMetadataSnapshot['SUPABASE_DB_ROOT_CERT_PEM']` como cuarto parámetro desde
   `AuditPostgresDatabaseProbe.ts` hacia `ExecutePostgresSocketHandshake.ts` (`168` líneas); migrar
   `process.cwd()`, casteos `as` y comentarios heredados (`Orquestador supremo`, `enjambre`,
   `SANEADO Zenith`, `Swiss-Watch Swarm`) en `AuditCloudInfrastructureSecrets.ts` (`168` líneas)
   hacia `ResolveWorkspaceRootDirectory()`.
3. **Atomización SRP (`> 150` líneas) y QA:** Reducir gradualmente los átomos previos de
   `infrastructure-auditor` que exceden `150` líneas (`TriageGeminiProbeResponse.ts`,
   `TriageResendProbeResponse.ts`, `TriageHuggingFaceProbeResponse.ts`,
   `ResolveHuggingFaceProbeConfiguration.ts`, `AuditGoogleGeminiCognitiveProbe.ts`,
   `TriageSupabaseStorageS3Response.ts`, `AuditSupabaseRestProbe.ts`,
   `ExecutePostgresSocketHandshake.ts`, `TriageSupabaseRestResponse.ts`), añadir `README.md` y
   agregar specs en `tests/src/lib/tools/`.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\tools\package.json
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\tools\src\index.ts
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\tools\src\lib\infrastructure-auditor
```
