# CONTEXT-environment-validator — Validador Perimetral de Entorno e Infraestructura (`libs/core/environment-validator`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `libs/core/environment-validator`
- **Archivo conceptual:**
  `.docs-projects/libs/core/environment-validator/CONTEXT-environment-validator.md`
- **Paquete:** `@floripa-dignidade/environment-validator` (`v1.3.1` sincronizada en `package.json` y
  `src/index.ts`, `private: true`, `type: "module"`, `sideEffects: false`,
  `exports: { ".": "./src/index.ts" }`)
- **Tags Nx:** `scope:core`, `type:logic`, `platform:isomorphic`
- **Verificación (`pnpm`):**
  - `pnpm exec nx typecheck @floripa-dignidade/environment-validator`
    (`tsc -p libs/core/environment-validator/tsconfig.lib.json --noEmit`)
  - `pnpm exec nx lint @floripa-dignidade/environment-validator` (`@nx/eslint:lint`)
  - `pnpm audit:workspace` · `pnpm weaver:build`
- **Estándares aplicables:** OEDP-V18.1 (Source-First / Clean Paths), ADR 0015 (Cloud-Primary), ADR
  0018, ADR 0030 (i18n), ISO/IEC 11179, ISO/IEC 25010, ISO/IEC 27001.

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Actuar como validador perimetral **Fail-Fast** para secretos y
  variables de configuración de infraestructura cloud, aislando el acceso a `process.env` y
  certificando el contrato completo antes del arranque o ejecución de operaciones críticas.
- **Lo que SÍ hace:**
  - Captura de forma isomórfica y pasiva las variables de entorno en tiempo de ejecución
    (`GatherEnvironmentMetadata`), sellando el diccionario con `Object.freeze` y unificando
    correlación distribuida (`ResolveCorrelationIdentifier`) con `ValidateEnvironmentContract` y
    `ReportEnvironmentIntegrityViolation`.
  - Valida formato, prefijos, longitudes mínimas y protocolos de **`23` claves de entorno** (`22`
    slots lógicos con transición dual `EMERGENCY_SECURITY_TOKEN` /
    `@deprecated SOVEREIGN_EMERGENCY_TOKEN`) mediante **`16` esquemas Zod con Branded Types**, una
    regla `.refine()` de proveedor cognitivo activo y transformación `.readonly()` determinista.
  - Emite señales de telemetría conforme a `TelemetrySignalSchema` (`DEBUG`, `INFO`, `CRITICAL`) con
    `occurrenceTimestampISO` sin exponer jamás valores secretos.
  - Aborta el arranque lanzando `InternalSystemException` si falta o está corrupta alguna variable
    obligatoria.
- **Lo que NO hace:**
  - No lee archivos `.env` de disco (responsabilidad del runtime Next.js, plataforma Vercel o flags
    `--env-file-if-exists` en `scripts/`/`package.json`).
  - No muta `process.env` ni cachea resultados entre invocaciones.
  - No incluye ni expone valores de secretos en logs, mensajes de error ni
    `contextMetadataSnapshot`.

---

## 3. Convenciones e Invariantes Obligatorios

1. **Aislamiento exclusivo de `process.env`:** Ningún archivo en `libs/` fuera de
   `GatherEnvironmentMetadata` (y excepciones explícitas de ESLint/runtime) debe acceder
   directamente a `process.env`.
2. **Privacidad y seguridad de secretos (ISO/IEC 27001):** `ReportEnvironmentIntegrityViolation`
   propaga únicamente las claves fallidas (`Object.keys(zodErrorReference.flatten().fieldErrors)`) y
   errores estructurales Zod, nunca valores reales.
3. **Resiliencia cognitiva multi-proveedor:** El contrato exige que esté configurada
   `GOOGLE_GEMINI_API_KEY` (`AIza*` o `AQ.*`) **o** el par (`HUGGING_FACE_API_TOKEN` +
   `HUGGING_FACE_MODEL_URL`).
4. **Protocolos y prefijos estrictos (ADR 0015):** `SUPABASE_URL`, `S3_ENDPOINT` y
   `HUGGING_FACE_MODEL_URL` exigen `https://`; `DATABASE_URL` y `DIRECT_DATABASE_URL` exigen
   `postgresql://` o `postgres://`; `RESEND_API_KEY` exige `re_`; `HUGGING_FACE_API_TOKEN` exige
   `hf_`.
5. **Transición segura de token administrativo (`EMERGENCY_SECURITY_TOKEN`):** El esquema admite
   `EMERGENCY_SECURITY_TOKEN` (canónico) o `@deprecated SOVEREIGN_EMERGENCY_TOKEN` (legado) en la
   entrada, garantizando que ambos campos queden resueltos y tipados como `TEmergencySecurityToken`
   en `IEnvironmentVariables`.
6. **Source-First y Clean Paths:** `tsconfig.json` y `tsconfig.lib.json` mantienen
   `composite: false`, `noEmit: true`, `declaration: false`, `verbatimModuleSyntax: true`,
   `"include": ["src/**/*.ts", "src/**/*.json"]` y cero `"references"` en `tsconfig.json`;
   `project.json` ejecuta `tsc --noEmit` sin `outputs` residuales en `dist/out-tsc/`.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`16` archivos)

```text
libs/core/environment-validator/
├── package.json | project.json | README.md | tsconfig.json | tsconfig.lib.json
└── src/
    ├── index.ts                                                     # Master Barrel (v1.3.1, exporta directo ValidateEnvironmentContract + @deprecated alias)
    └── lib/
        ├── i18n/
        │   ├── EnvironmentLinguisticDictionary.schema.ts            # Contrato Zod saneado (OEDP-V18.1, formato plano legado)
        │   └── {pt-BR,es-ES,en-US}.json                             # Diccionarios planos libres de metáforas (paridad 3/3 claves)
        ├── schemas/
        │   ├── EnvironmentTokens.schema.ts                          # 16 Branded Types (Postgres genérico, Resend .describe(), alias @deprecated)
        │   └── Environment.schema.ts                                # EnvironmentSchema (.refine() IA + .transform() token dual + .readonly())
        └── logic/
            ├── atomic/
            │   └── ReportEnvironmentIntegrityViolation.ts           # Átomo Fail-Fast: .parse() + ResolveCorrelationIdentifier + Object.freeze
            ├── GatherEnvironmentMetadata.ts                         # Sensor isomórfico process.env + ResolveCorrelationIdentifier + Object.freeze
            ├── ValidateEnvironmentContract.ts                       # Orquestador canónico Fail-Fast con correlación unificada
            └── ValidateEnvironmentAduana.ts                         # Puente de compatibilidad @deprecated -> ValidateEnvironmentContract
```

### 4.2. Ficha Funcional por Aparato

#### A. Registro de Tokens Nominales (`src/lib/schemas/EnvironmentTokens.schema.ts`, `209` líneas)

- **Propósito:** Proveer `16` esquemas Zod con `.trim()`, `.describe()` y `.brand<...>()` para
  impedir el paso de `string` planos:
  - **Correo (Resend):** `ResendApiKeySecretSchema` (`re_`, `min(10)`, con `.describe(...)`).
  - **Base de datos y API (Supabase / Postgres):** `SupabaseUniformResourceLocatorSchema`
    (`https://`), `SupabaseServiceKeySecretSchema` (`min(50)`),
    `PostgresUniformResourceLocatorSchema` (`postgresql://` o `postgres://`, mensajes genéricos
    `'FORMATO_DE_URL_POSTGRES_INVALIDO'` y
    `'LA_URL_POSTGRES_DEBE_INICIAR_CON_postgresql://_O_postgres://'`).
  - **WhatsApp / Meta:** `WhatsAppSecretSchema` (`min(16)`), `WhatsAppVerifyTokenSecretSchema`
    (`min(10)`).
  - **CMS y Emergencia:** `PayloadSecretSchema` (`min(32)`), `EmergencySecurityTokenSchema`
    (`min(32)`, con alias `@deprecated SovereignEmergencyTokenSchema`).
  - **Storage S3:** `S3EndpointUniformResourceLocatorSchema` (`https://`),
    `S3AccessKeyIdentifierSchema` (`min(10)`), `S3SecretAccessKeySchema` (`min(10)`).
  - **IA Cognitiva:** `GoogleGeminiApiKeySecretSchema` (`AIza` o `AQ.`, `min(20)`),
    `HuggingFaceApiTokenSecretSchema` (`hf_`, `min(10)`), `HuggingFaceModelUrlSchema` (`https://`).
  - **Red y Plataforma:** `SiteUniformResourceLocatorSchema` (`http://` o `https://`),
    `NxCloudAccessSecurityTokenSchema` (`min(1)`).

#### B. Esquema Maestro (`src/lib/schemas/Environment.schema.ts`, `191` líneas)

- **Propósito:** Componer el contrato `EnvironmentSchema` (`.readonly()`) con **`23` claves**:
  - `12` obligatorias sin default: `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `SUPABASE_URL`,
    `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`,
    `S3_SECRET_ACCESS_KEY`, `PAYLOAD_SECRET`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`,
    `NEXT_PUBLIC_SITE_URL`.
  - `2` en transición dual obligatoria al menos una: `EMERGENCY_SECURITY_TOKEN` (canónico) y
    `@deprecated SOVEREIGN_EMERGENCY_TOKEN` (legado), resueltas a `TEmergencySecurityToken` no
    opcional mediante `resolveEmergencySecurityTokenTransitionAction`.
  - `3` con valor por defecto: `S3_REGION` (`'sa-east-1'`), `S3_BUCKET` (`'media-vault'`),
    `NODE_ENV` (`'development'`).
  - `6` opcionales: `DIRECT_DATABASE_URL`, `SUPABASE_DB_ROOT_CERT_PEM`, `NX_CLOUD_ACCESS_TOKEN`, más
    las `3` de IA (`GOOGLE_GEMINI_API_KEY`, `HUGGING_FACE_API_TOKEN`, `HUGGING_FACE_MODEL_URL`)
    validadas conjuntamente por `validateCognitiveProvidersAvailabilityAction`.
- Re-exporta íntegramente `EnvironmentTokens.schema.ts` y expone `IEnvironmentVariables`.

#### C. Sensor, Reporte y Orquestador (`src/lib/logic/`)

- **`GatherEnvironmentMetadata.ts` (`81` líneas):** Lee `process.env` con respaldo
  `globalThis.process?.env ?? {}`, acepta `correlationIdentifier?: string` resuelto vía
  `ResolveCorrelationIdentifier`, valida identificadores con `.parse()`, emite señal `DEBUG`
  (`HARDWARE_METADATA_EXTRACTED`, `variablesCountQuantity`) con `Object.freeze` y retorna un
  snapshot congelado.
- **`ReportEnvironmentIntegrityViolation.ts` (`72` líneas):** Resuelve correlación mediante
  `ResolveCorrelationIdentifier`, valida identificadores con `.parse()`, extrae `fieldErrors`, emite
  señal `CRITICAL` (`ENVIRONMENT_INTEGRITY_VIOLATION`) con `Object.freeze` sobre las claves
  comprometidas y lanza `InternalSystemException('FALLO_CRITICO_DE_ENTORNO_DETECTADO', ...)`
  (`never`).
- **`ValidateEnvironmentContract.ts` (`108` líneas) + puente `ValidateEnvironmentAduana.ts` (`25`
  líneas):** Exporta `ValidateEnvironmentContract` (y alias
  `@deprecated ValidateEnvironmentAduana`). Resuelve `correlationIdentifier` vía
  `ResolveCorrelationIdentifier`, ejecuta `TraceExecutionTime` $\rightarrow$
  `GatherEnvironmentMetadata(correlationIdentifier)` $\rightarrow$ `EnvironmentSchema.safeParse()`
  $\rightarrow$ delega fallos a `ReportEnvironmentIntegrityViolation` $\rightarrow$ detecta
  proveedores IA (`resolveCognitiveProvidersAvailabilityAction`) $\rightarrow$ emite señal `INFO`
  (`ENVIRONMENT_VERIFIED_SUCCESSFULLY`) con `Object.freeze` y retorna `IEnvironmentVariables`.

#### D. Silo Lingüístico, Barril y Configuración (`src/lib/i18n/`, `src/index.ts`, raíz)

- **`EnvironmentLinguisticDictionary.schema.ts` (`58` líneas) + `{pt-BR,es-ES,en-US}.json`:**
  Validan `logs.{INTEGRITY_VIOLATION, VERIFICATION_SUCCESS}` y `errors.ENVIRONMENT_ADN_CORRUPT` en
  prosa técnica ISO/IEC 11179 libre de metáforas.
- **`src/index.ts` (`113` líneas):** Expone `CORE_ENVIRONMENT_VALIDATOR_VERSION = '1.3.1'`, todos
  los esquemas/tipos nominales, el esquema lingüístico, `ValidateEnvironmentContract` directamente
  desde `./lib/logic/ValidateEnvironmentContract`, `ValidateEnvironmentAduana` (`@deprecated`) desde
  `./lib/logic/ValidateEnvironmentAduana`, `GatherEnvironmentMetadata` y
  `ReportEnvironmentIntegrityViolation`.
- **Manifiestos y TS/Nx:** `package.json` (`v1.3.1`), `project.json` (`typecheck --noEmit`),
  `tsconfig.json` / `tsconfig.lib.json` (_Source-First_ puro) y `README.md` (`OEDP-V18.1`).

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** **Ola 2.3 (`6/6`) completada:**
  - `GatherEnvironmentMetadata.ts` con correlación unificada, `.parse()` y `Object.freeze`.
  - `ValidateEnvironmentContract.ts` extraído como orquestador canónico con puente `@deprecated` en
    `ValidateEnvironmentAduana.ts`.
  - `EnvironmentTokens.schema.ts` y `Environment.schema.ts` nivelados (mensajes Postgres genéricos,
    `.describe()` completo en todos los tokens y transición dual `EMERGENCY_SECURITY_TOKEN` /
    `@deprecated SOVEREIGN_EMERGENCY_TOKEN`).
  - `src/index.ts` conectado directamente a `ValidateEnvironmentContract.ts`.
  - `ReportEnvironmentIntegrityViolation.ts` e `i18n/` (`pt-BR`, `es-ES`, `en-US`) purgados de
    casteos y metáforas heredadas.
  - `package.json` (`v1.3.1`), `project.json` (`--noEmit`), `tsconfig.json` / `tsconfig.lib.json`
    (_Source-First_ puro) y `README.md` (`OEDP-V18.1`) alineados.
- **`[PARCIAL]`** Migración externa de consumidores aún anclados a alias `@deprecated`
  (`ValidateEnvironmentAduana` en `financial-ingestion-engine`, `territorial-engine` y
  `messaging-engine`; `SOVEREIGN_EMERGENCY_TOKEN` en
  `ValidateInfrastructureAdministrativeAuthority.ts`, `.env.example` y `.github/workflows/ci.yml`) y
  migración futura de `i18n/` hacia `FOLDER_PER_LOCALE`.
- **`[PROYECTADO]`** Sub-esquemas componibles por contexto (Portal vs. CMS vs. CLIs aislados) y
  pruebas unitarias espejo en `tests/`.

---

## 6. Dependencias y Flujo de Datos

- **Consume:**
  - `@floripa-dignidade/exceptions` (`InternalSystemException`)
  - `@floripa-dignidade/telemetry` (`EmitTelemetrySignal`, `ModuleIdentifierSchema`,
    `OperationCodeSchema`, `ResolveCorrelationIdentifier`, `TraceExecutionTime`)
  - `zod`, `@swc/helpers`
- **Consumido por:**
  - `apps/floripa-dignidade` (`instrumentation.ts`, APIs) y `apps/content-manager-system`
    (`payload.config.ts`, `PostgresDatabaseAdapter.ts`)
  - `libs/engines/financial-ingestion-engine`, `libs/modules/*`, `libs/shared/utility`,
    `libs/tools/*` y `scripts/*`

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos en Ola 2.3 (`6/6` Aparatos — Cierre Completado)

- **Correlación dividida y casteos en `GatherEnvironmentMetadata.ts`.**
- **Extracción canónica de `ValidateEnvironmentContract.ts` y puente en
  `ValidateEnvironmentAduana.ts`.**
- **Mensajes rígidos en `PostgresUniformResourceLocatorSchema`, `.describe()` faltante en
  `ResendApiKeySecretSchema` y transición segura hacia `EMERGENCY_SECURITY_TOKEN`.**
- **Exportación directa de `ValidateEnvironmentContract` en `src/index.ts`.**
- **Casteos `as`, `Object.freeze` y metáforas en `ReportEnvironmentIntegrityViolation.ts` e
  `i18n/`.**
- **Desfase de versión (`1.2.0` $\rightarrow$ `1.3.1`), `project.json` (`--noEmit`),
  `tsconfig*.json` (_Source-First_ puro) y `README.md` (`OEDP-V18.1`).**

### Mejoras Pendientes (Consumidores Externos y Evolutivo)

1. **Consumidores externos aún en `@deprecated ValidateEnvironmentAduana` y
   `SOVEREIGN_EMERGENCY_TOKEN`:**
   - _Hallazgo:_ `PersistFinancialLedgerToCloud.ts`, `PersistTerritorialEntitiesToCloud.ts` y
     `messaging-engine` (`ExecutePresenceSyncTransaction.ts` y hermanos) importan
     `ValidateEnvironmentAduana`; `ValidateInfrastructureAdministrativeAuthority.ts`, `.env.example`
     y `.github/workflows/ci.yml` siguen usando `SOVEREIGN_EMERGENCY_TOKEN` (cubiertos hoy sin
     regresiones por los alias y transformaciones vigentes).
   - _Propuesta gradual:_ Migrar cada consumidor en su respectiva ola de dominio/motor antes de
     retirar los alias `@deprecated` en Ola 3.
2. **Formato `LEGACY_FLAT_FILE` en `i18n/` y esquema monolítico de entorno:**
   - _Hallazgo:_ `i18n/` usa archivos planos `{pt-BR,es-ES,en-US}.json` y `EnvironmentSchema` exige
     el set completo incluso para CLIs puntuales.
   - _Propuesta gradual:_ Migrar `i18n/` a `FOLDER_PER_LOCALE` (`ADR 0030`) de forma coordinada con
     el Portal y extraer sub-esquemas componibles por proveedor manteniendo `EnvironmentSchema`
     compuesto.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

Para auditar o modificar este paquete desde `_granular-snapshoots/targets-list.txt`
(`pnpm run granular`):

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\core\environment-validator
```
