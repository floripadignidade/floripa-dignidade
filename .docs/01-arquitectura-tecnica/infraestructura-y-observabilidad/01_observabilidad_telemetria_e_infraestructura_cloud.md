# 01. OBSERVABILIDAD, TELEMETRÍA SRE, SALUD DE SISTEMAS E INFRAESTRUCTURA CLOUD

**Código:** ADR 0001 / ADR 0014 / ADR 0015 / OEDP-V18.1  
**Estado de Verificación:** AUDITADO CONTRA CÓDIGO REAL  
**Ámbito de Aplicación:** `@floripa-dignidade/telemetry`, `@floripa-dignidade/exceptions`,
`@floripa-dignidade/environment-validator`, `@floripa-dignidade/resend-provider`,
`@floripa-dignidade/health-analysis-engine`, `@floripa-dignidade/health-monitor`,
`@floripa-dignidade/tools` (`infrastructure-auditor/`), `database/` y `reports/infrastructure/`  
**Normas de Referencia:** ISO/IEC 25010 (Confiabilidad, Rendimiento y Seguridad), ISO/IEC 11179
(Nomenclatura Técnica), ISO/IEC 27001 / 27701 y LGPD (Lei 13.709/2018), RFC 9110 (Semántica HTTP),
AWS Signature Version 4.  
**Última Evidencia Auditada:** `2026-11-22` (`libs/core/telemetry/*` [49 archivos],
`libs/core/exceptions/*` [15], `libs/core/environment-validator/*` [15],
`libs/core/communication-providers/resend/*` [8], `libs/engines/health-analysis/*` [48],
`libs/engines/health-monitor/*` [17], `libs/tools/src/lib/infrastructure-auditor/*` [28],
`reports/infrastructure/infrastructure-secrets-audit-report.json`, `database/*.sql` [3])

---

## 1. Propósito Arquitectónico y Alcance

Este estándar consolida la arquitectura de observabilidad distribuida, manejo normalizado de
excepciones, validación preventiva (_Fail-Fast_) de variables de entorno, provisión cloud sin
dependencias locales, análisis cognitivo de salud y auditoría activa de infraestructura del
ecosistema **Floripa Dignidade**.

### 1.1. Absorción y Desautorización Documental (Cuarentena)

- **Documentos absorbidos y actualizados definitivamente:**
  - `.docs/99-archivo-legado-para-purga/manifestos-deprecados/telemetry-observability.md`: Se
    reemplazan las referencias obsoletas (`GlobalTelemetryManager`, `ITelemetryEvent`) por el
    contrato real `TelemetrySignalSchema` (`ITelemetrySignal`), `EmitTelemetrySignal`,
    `TraceExecutionTime`, `ReportForensicException`, la cadena Merkle en Web Worker y el transporte
    asimétrico servidor/navegador.
  - `.docs/99-archivo-legado-para-purga/manifestos-deprecados/cloud-sovereign-infrastructure.md`
    (ADR 0015): Se preserva la doctrina _Cloud-Primary / Stateless Developer_ (cero motores de bases
    de datos locales, transporte TLS obligatorio, aislamiento de secretos vía
    `environment-validator`, límites de conexiones _pooling_ y optimización de arranque en frío),
    nivelando el inventario al stack real en producción (Supabase PostgreSQL 17 + PostgREST +
    Storage S3 `media-vault`, Resend, Google Gemini, Hugging Face Router y Meta WhatsApp Cloud API)
    y retirando menciones a servicios no adoptados (Neon, Upstash, Cloudinary, Prisma Data Proxy) y
    terminología metafórica.
- **Documento desautorizado para purga directa sin absorción:**
  - `.docs/99-archivo-legado-para-purga/manifestos-deprecados/neural-sentinel.md`: Proyectaba una
    aplicación separada `apps/neural-sentinel` desplegada en Hugging Face Spaces con acceso de
    privilegio irrestricto e ingestión JWE (`INeuralSentinelDirective`). Dicho subsistema fue
    reemplazado en el código real por los motores modulares
    `@floripa-dignidade/health-analysis-engine` y `@floripa-dignidade/health-monitor`, junto con la
    suite activa de sondas en `libs/tools/src/lib/infrastructure-auditor/`.

---

## 2. Mapa Real de Implementación (Estado Verificado)

### 2.1. Capa 0: Telemetría, Excepciones, Aduana de Entorno y Correo (`libs/core/*`)

- `[IMPLEMENTADO]` **`@floripa-dignidade/telemetry` (`libs/core/telemetry`, `49` archivos,
  `scope:core`, `type:core`, `platform:isomorphic`):**
  - **Contratos (`TelemetrySignal.schema.ts`):** `TelemetrySignalSchema` (`.readonly()`, `13`
    campos: `occurrenceTimestampISO`, `severityLevelLiteral`, `moduleIdentifierLiteral`,
    `operationCodeLiteral`, `correlationIdentifier`, `messageContentLiteral`,
    `previousEventHashFingerprint?`, `contentHashFingerprint?`, `isEncryptedPayloadBoolean`,
    `encryptionInitializationVectorLiteral?`, `semanticIntentTag?`,
    `executionLatencyInMillisecondsQuantity?`, `contextMetadataSnapshot?`) y `4` tipos nominales
    (_Branded Types_: `CorrelationIdentifier`, `ModuleIdentifier`, `OperationCode`,
    `ContentFingerprint`).
  - **Átomos de Observabilidad:** `EmitTelemetrySignal` (_Fire-and-Forget_ con validación Zod),
    `TraceExecutionTime` (`globalThis.performance.now()`), `ReportForensicException` (`5xx`
    $\rightarrow$ `CRITICAL`, `4xx` $\rightarrow$ `ERROR`), `ResolveCorrelationIdentifier`,
    `GenerateCorrelationIdentifier`, `GenerateForensicHash` (SHA-256 recursivo con ordenamiento de
    claves y protección contra ciclos), `EncryptTelemetryMetadataSnapshot` (AES-256-GCM con IV de 12
    bytes) y sensores isomórficos (`DetermineServerRuntime`, `DetermineDevelopmentEnvironment`).
  - **Transporte Asimétrico (`LogTransportDriver` + `SynchronizeTelemetryBufferAction`):**
    - **En Servidor (Node/Edge):** Omite Worker y `localStorage`; despacha directo vía
      `TransmitTelemetrySignalsToCloud` hacia `${SUPABASE_URL}/rest/v1/system_telemetry_logs`
      (`keepalive: true`, timeout `8000 ms`, `SUPABASE_SERVICE_ROLE_KEY`). En `NODE_ENV=development`
      emite en consola vía `console.warn`; en `test` omite llamadas de red.
    - **En Navegador:** Serializa el cálculo de cadena Merkle en cola FIFO
      (`runWithMerkleChainLock`) delegando en el Web Worker `TelemetryBackgroundProcessor.worker.ts`
      (`5000 ms` timeout), almacena en buffer (`20` señales) y en `localStorage`
      (`FLORIPA_DIGNIDADE_TELEMETRY_VAULT`, límite `5 MiB` = `5_242_880` bytes), programa flush a
      `5000 ms` (o inmediato al alcanzar `20` señales, al ocultarse la pestaña
      `visibilitychange: hidden` o al reconectar `online`) y transmite mediante
      `TransmitClientTelemetryBatch` en sub-lotes de hasta `20` señales (`keepalive` cuando
      `<= 60_000` bytes, timeout `8000 ms`) hacia `/api/telemetry/ingest`, purgando `localStorage`
      únicamente tras HTTP `2xx`.
- `[IMPLEMENTADO]` **`@floripa-dignidade/exceptions` (`libs/core/exceptions`, `15` archivos,
  `scope:core`, `type:logic`, `platform:isomorphic`):**
  - `ErrorCodeSchema` (`10` códigos nominales), `ExceptionContractSchema`, `GlobalBaseException`
    (`Object.freeze(runtimeContextSnapshot)`, captura segura de stack V8), `ValidationException`
    (`400`), `InternalSystemException` (`500`), `MapHttpErrorToException` (RFC 9110 en `7`
    categorías preservando `originalHttpStatusCodeNumeric`) e `i18n/` (`pt-BR`, `es-ES`, `en-US` con
    `5` códigos).
- `[IMPLEMENTADO]` **`@floripa-dignidade/environment-validator` (`libs/core/environment-validator`,
  `15` archivos, `scope:core`, `type:logic`, `platform:isomorphic`):**
  - `EnvironmentTokens.schema.ts` define `16` contratos nominales con `.trim()`, prefijos (`re_`,
    `hf_`, `AIza`/`AQ.`) y validación `https://` / `postgresql://`.
  - `Environment.schema.ts` audita `22` variables (`RESEND_*`, `SUPABASE_*`, `DATABASE_URL`,
    `DIRECT_DATABASE_URL?`, `SUPABASE_DB_ROOT_CERT_PEM?`, `S3_*`, `PAYLOAD_SECRET`,
    `SOVEREIGN_EMERGENCY_TOKEN`, `GOOGLE_GEMINI_API_KEY?`, `HUGGING_FACE_*?`, `WHATSAPP_*`,
    `NEXT_PUBLIC_SITE_URL`, `NODE_ENV`, `NX_CLOUD_ACCESS_TOKEN?`) y exige al menos un motor de IA
    habilitado (`.refine()`).
  - `GatherEnvironmentMetadata` (`Object.freeze`), `ValidateEnvironmentContract`
    (`ValidateEnvironmentAduana.ts`, _Fail-Fast_) y `ReportEnvironmentIntegrityViolation` (reporta
    nombres de variables comprometidas sin exponer secretos).
- `[IMPLEMENTADO]` **`@floripa-dignidade/resend-provider`
  (`libs/core/communication-providers/resend`, `8` archivos, `scope:core`, `type:data`,
  `platform:node`):**
  - `SendTransactionalEmail` (validación Zod, ofuscación PII `maskEmailAddressLiteral`, tags
    `correlation_identifier`/`tracking_category`) y `AuditResendHealthProbe` (consulta
    `domains.list()` aceptando claves `restricted_api_key`).

### 2.2. Motores de Salud y Análisis Cognitivo (`libs/engines/*`)

- `[IMPLEMENTADO]` **`@floripa-dignidade/health-analysis-engine` (`libs/engines/health-analysis`,
  `48` archivos, `scope:engines`, `type:logic`, `platform:isomorphic`):**
  - Orquestadores `BrainOrchestrator` (`InferenceRequestSchema`, umbral warning `< 0.7`) y
    `AnalyzeSystemHealthInference` (entrada `unknown`, umbral `< 0.75`), factoría
    `IntelligenceProviderFactory` (`GOOGLE_GEMINI`, `HUGGING_FACE`, más mapeo elástico de
    `OPENAI`/`ANTHROPIC` $\rightarrow$ Gemini y `LOCAL_SLM` $\rightarrow$ Hugging Face), y validador
    anti-alucinaciones `ValidateCognitiveAdn` (`InferenceResponseSchema`, preview acotado a `512`
    chars).
  - `GoogleGeminiInferenceDriver`: API v1beta (`gemini-3.8-flash` o `GOOGLE_GEMINI_MODEL_ID`,
    cabecera `x-goog-api-key`, timeout `10_000 ms`, claves `AIza*`/`AQ.*`).
  - `HuggingFaceInferenceDriver`: `router.huggingface.co/v1/chat/completions`
    (`Qwen/Qwen2.5-7B-Instruct` por defecto) y Task API (`/hf-inference/models/...`), reescritura
    automática desde `api-inference.huggingface.co`, HTTPS obligatorio, timeout `12_000 ms`,
    latencia degradada `> 3000 ms` y triaje de `503` (_Cold Start_).
  - Silos trilingües validados para `geminiDriver`, `huggingFaceDriver` y `huggingFaceTriage`.
- `[IMPLEMENTADO]` **`@floripa-dignidade/health-monitor` (`libs/engines/health-monitor`, `17`
  archivos, `scope:engines`, `type:logic`, `platform:isomorphic`):**
  - `MonitorInfrastructureService`: ejecuta sondas inyectadas bajo `Promise.race` (timeout default
    `10_000 ms`, rango `500..60_000 ms`) y `TraceExecutionTime`, clasificando `UP` / `DEGRADED`
    (`> 500 ms` por defecto, rango `50..30_000 ms`) / `DOWN` (`504`/`503`) con telemetría localizada
    (`pt-BR`, `es-ES`, `en-US`).

### 2.3. Sondas Cloud Activas, Persistencia PostgreSQL y Reportes

- `[IMPLEMENTADO]` **Auditor Activo de Infraestructura
  (`libs/tools/src/lib/infrastructure-auditor/`, `28` archivos):**
  - `AuditCloudInfrastructureSecrets` despacha en paralelo: `AuditPostgresDatabaseProbe` (TCP +
    paquete `SSLRequest` TLS `5s`), `AuditSupabaseRestProbe` (`GET /rest/v1/` `5s`),
    `AuditSupabaseStorageS3Probe` (firma AWS SigV4 pura con `node:crypto` preservando
    `/storage/v1/s3` sobre `media-vault` `5s`), `AuditResendEmailProbe` (`GET /domains` con soporte
    `restricted_api_key` `5s`), cola cognitiva dinámica (`AuditGoogleGeminiCognitiveProbe` `5s` y/o
    `AuditHuggingFaceCognitiveProbe` `8s`) y `AuditWhatsAppMetaGatewayProbe` (entropía + HMAC
    `timingSafeEqual`).
- `[IMPLEMENTADO]` **Persistencia Cloud (`database/*.sql`, Supabase PostgreSQL 17 `sa-east-1`):**
  - `00_migration_master_schema.sql`: extensiones `uuid-ossp`/`pgcrypto` en `extensions`,
    `ecosystem_schema_migrations` y `citizen_identities_ledger`.
  - `02_ecosystem_operational_ledgers.sql`: `9` ledgers operacionales —incluyendo
    `system_telemetry_logs` con columnas camelCase alineadas 1:1 con `TelemetrySignalSchema`, índice
    parcial para `ERROR`/`CRITICAL` y política RLS _Fail-Closed_ para
    `INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR`— más endurecimiento del bucket `media-vault` (`15 MiB` =
    `15_728_640` bytes, allowlist MIME).
  - `03_payload_cms_schema.sql`: `10` tablas de Payload CMS con `REVOKE ALL` para
    `anon`/`authenticated` y RLS habilitado.
- `[PARCIAL]` **Estado del Último Reporte Cloud Persistido
  (`reports/infrastructure/infrastructure-secrets-audit-report.json`):** Data del
  `2026-11-14T01:46:01Z` (`2` nominales, `2` degradados, `3` comprometidos: Resend 401 previo a la
  nivelación de `TriageResendProbeResponse`, Gemini `gemini-1.5-flash` 400 y Hugging Face
  `Phi-3-mini-4k-instruct` 400); requiere re-ejecución tras la actualización de las sondas y
  renovación de credenciales.

---

## 3. Reglas de Inviolabilidad, Contratos y Límites Modulares

1. **Doctrina _Cloud-Primary_ y Aislamiento de Entorno (ADR 0015):**
   - Prohibido instalar o depender de bases de datos locales. Toda conexión relacional o de
     almacenamiento exige TLS/SSL.
   - Prohibido acceder directamente a `process.env` fuera de las excepciones declaradas en
     `eslint.config.mjs`: toda lectura de secretos en aplicaciones y motores pasa por
     `ValidateEnvironmentContract()` o `GatherEnvironmentMetadata()`
     (`@floripa-dignidade/environment-validator`).
2. **Trazabilidad Obligatoria y Cero `console.log`:**
   - Prohibido `console.log` en todo el código productivo. La observabilidad usa
     `EmitTelemetrySignal` conforme a `TelemetrySignalSchema` (obligatorio incluir
     `occurrenceTimestampISO`, `moduleIdentifierLiteral`, `operationCodeLiteral`,
     `correlationIdentifier`, `messageContentLiteral`) y `TraceExecutionTime`.
   - Ninguna señal o excepción puede exponer secretos de infraestructura ni PII cruda (LGPD):
     correos, teléfonos o documentos se enmascaran previamente y
     `ReportEnvironmentIntegrityViolation` registra únicamente nombres de clave.
3. **Resiliencia No Bloqueante en Cliente (120 FPS) y Contención de Fallos:**
   - En navegador, el cálculo de hashes SHA-256 Merkle se delega al Web Worker y se serializa en
     cola FIFO (`runWithMerkleChainLock`). Los fallos de transporte nunca lanzan excepciones no
     capturadas a la UI.
   - Todo error HTTP externo (`4xx`/`5xx`) se traduce mediante `MapHttpErrorToException` y se
     reporta con `ReportForensicException`.
4. **Fronteras Modulares (`eslint.config.mjs`):**
   - `exceptions` (`scope:core`, `type:logic`) no importa módulos internos. `telemetry`
     (`scope:core`, `type:core`) solo depende de `exceptions`. `environment-validator` y
     `resend-provider` (`scope:core`) solo consumen `exceptions`/`telemetry`. `health-analysis` y
     `health-monitor` (`scope:engines`) consumen `contracts` y `core`, nunca `modules` ni `apps`.

---

## 4. Brechas Detectadas entre Código y Estándar (Deuda Activa)

1. **`[BRECHA_DETECTADA]` Falla de Cifrado Cliente y Poda Desconectada en
   `@floripa-dignidade/telemetry`:**
   - `EncryptTelemetryMetadataSnapshot.ts` depende de `SUPABASE_SERVICE_ROLE_KEY` (tomando
     `.substring(0, 32).padEnd(32, '0')` sin KDF formal HKDF/PBKDF2), por lo que la operación
     `PERFORM_METADATA_ENCRYPTION` dentro de `TelemetryBackgroundProcessor.worker.ts` en navegador
     falla por ausencia de esa clave en cliente.
   - `PruneTelemetryCacheStrategy.ts` (poda inteligente por severidad hasta `150` señales) no está
     conectada en `PersistTelemetrySignalsToLocalStorage.ts` (que aplica únicamente `.slice(-100)`
     al superar `5 MiB`) ni en `LogTransportDriver.ts`.
   - `LogTransportDriver.ts` consulta `window.addEventListener('online', ...)` directamente mientras
     otros átomos usan puentes en `globalThis`; `SynchronizeTelemetryBufferAction.ts` (`172` líneas)
     supera `150` líneas; y `package.json` declara `1.5.1` frente a `'1.6.2'` en `src/index.ts`.
2. **`[BRECHA_DETECTADA]` Colisión de Identificador Gemini y TLS Permisivo en
   `infrastructure-auditor/`:**
   - `InfrastructureProviderIdentifierSchema` (`CloudInfrastructureAuditReport.schema.ts`) carece de
     `'GOOGLE_GEMINI_COGNITIVE_INFERENCE'`, haciendo que `AuditGoogleGeminiCognitiveProbe.ts` (`187`
     líneas) y `TriageGeminiProbeResponse.ts` (`170` líneas) reporten
     `providerIdentifier: 'HUGGING_FACE_COGNITIVE_INFERENCE'`.
   - `ExecutePostgresSocketHandshake.ts` fija `rejectUnauthorized: false` sin soportar
     `SUPABASE_DB_ROOT_CERT_PEM`; `AuditCloudInfrastructureSecrets.ts` usa `process.cwd()` en lugar
     de `ResolveWorkspaceRootDirectory()`;
     `reports/infrastructure/infrastructure-secrets-audit-report.json` permanece desactualizado
     desde `2026-11-14`; y `11` archivos de `infrastructure-auditor/` superan las `150` líneas
     (`161..233`).
3. **`[BRECHA_DETECTADA]` Degradación Silenciosa, Failover Inactivo y Duplicación en
   `health-analysis` y `health-monitor`:**
   - Los drivers Gemini y Hugging Face retornan objetos `IInferenceResponse` válidos con
     `confidenceScore: 0` (`isFaultyBoolean: true` / `UNCONFIGURED_CREDENTIALS`) ante errores o
     falta de clave, provocando que `BrainOrchestrator` y `AnalyzeSystemHealthInference` superen
     `ValidateCognitiveAdn` y emitan señales de inferencia exitosa (en `WARNING`) sin activar
     failover entre proveedores.
   - `TInferenceDriverAction` en `IntelligenceProviderFactory.ts` no propaga `correlationIdentifier`
     ni opciones hacia los drivers; `contexts/` y `prompts/` están vacíos; `4` resolvedores i18n
     duplican idéntica lógica por idioma base (`ResolveGeminiDriverDictionary`,
     `ResolveHuggingFaceDriverDictionary`, `ResolveHuggingFaceTriageDictionary`,
     `ResolveHealthMonitorDictionary`); y `10` archivos en `health-analysis` superan `150` líneas
     (`151..253`).
   - En `health-monitor`: `ExecuteProbeWithTimeoutGuard.ts` (`152` líneas) no pasa `AbortSignal` al
     callback de sonda y duplica la emisión `CRITICAL` junto con `EmitHealthProbeOutcomeTelemetry`
     en fallos `DOWN`; `MonitorInfrastructureService.ts` descarta silenciosamente opciones inválidas
     cayendo a `{}`; y `README.md` está desfasado (`HealthCheckResultSchema`, `healthScore`,
     `platform:node`).
4. **`[BRECHA_DETECTADA]` Cobertura Parcial en `exceptions`, `environment-validator` y
   `resend-provider`:**
   - `exceptions`: `ErrorCodeSchema` define `10` códigos pero solo hay `2` clases concretas (`400` y
     `500`) y `5` claves en `i18n/`; desfase de versión `1.2.1` vs `'1.3.2'`.
   - `environment-validator`: `EnvironmentTokens.schema.ts` (`208` líneas) supera `150` líneas;
     `Environment.schema.ts` exige las `22` variables en un esquema monolítico; el archivo
     orquestador conserva el nombre `ValidateEnvironmentAduana.ts`; desfase de versión `1.2.0` vs
     `'1.3.1'`.
   - `resend-provider`: `AuditResendHealthProbe.ts` (`166` líneas) y `SendTransactionalEmail.ts`
     (`173` líneas) superan `150` líneas y llaman `.parse()` fuera de `try/catch` (lanzando
     `ZodError` crudo en lugar de `ValidationException` o `false`); `defaultFromAddressLiteral`
     rechaza remitentes `"Nombre <correo@dominio>"` y `emailSubjectLiteral` limita a `100` chars;
     `others/` está vacío y faltan `README.md` / `i18n/`.
5. **`[BRECHA_DETECTADA]` Deuda Léxica ISO/IEC 11179 en Identificadores, Diccionarios y
   Documentación:**
   - Persisten términos heredados (`Sovereign`, `Zenith`, `Búnker`, `Aduana`, `Neural Sentinel`,
     `Swarm`, `Flujo Sanguíneo`, `Último Suspiro` `[DEUDA_NOMENCLATURA_PARA_PURGA]`) en `telemetry/`
     (`RegisterSovereignLastBreathSensor.ts`, `SovereignStorageConfiguration.ts`,
     `ClearSovereignTelemetryVaultAction.ts`, `TelemetrySignal.schema.ts`, `README.md`),
     `exceptions/` (`i18n/*.json`, `README.md`), `environment-validator/`
     (`SOVEREIGN_EMERGENCY_TOKEN`, `SovereignEmergencyTokenSchema`, `ValidateEnvironmentAduana.ts`,
     `i18n/*.json`, `README.md`) y `health-analysis`/`health-monitor` (`README.md`).

---

## 5. Protocolo de Verificación Terminal (`pnpm`)

```bash
pnpm exec nx run-many -t lint typecheck --projects=@floripa-dignidade/telemetry,@floripa-dignidade/exceptions,@floripa-dignidade/environment-validator,@floripa-dignidade/resend-provider,@floripa-dignidade/health-analysis-engine,@floripa-dignidade/health-monitor,@floripa-dignidade/tools --parallel=1
pnpm audit:infrastructure
pnpm db:audit:connection
pnpm db:audit:resources
pnpm test:unit
```

---

## 6. Mejoras Futuras e Implementación Gradual

1. **Correcciones de Observabilidad y Sondas Cloud (Corto Plazo):**
   - Añadir `'GOOGLE_GEMINI_COGNITIVE_INFERENCE'` a `InfrastructureProviderIdentifierSchema` y
     actualizar `AuditGoogleGeminiCognitiveProbe.ts` / `TriageGeminiProbeResponse.ts`, re-ejecutando
     `pnpm audit:infrastructure` con credenciales vigentes.
   - Desactivar o adaptar el cifrado de metadatos en el Worker cliente
     (`EncryptTelemetryMetadataSnapshot.ts`) sin depender de `SUPABASE_SERVICE_ROLE_KEY`, conectar
     `PruneTelemetryCacheStrategy.ts` dentro de `PersistTelemetrySignalsToLocalStorage.ts`, y
     permitir `SUPABASE_DB_ROOT_CERT_PEM` en `ExecutePostgresSocketHandshake.ts`.
   - En `resend-provider`, reemplazar `.parse()` por `.safeParse()` dentro de bloques controlados,
     admitir display name en `RESEND_FROM_EMAIL` y ampliar `emailSubjectLiteral` a `200` caracteres.
2. **Factoría i18n DRY, Failover Cognitivo y Trazabilidad Unificada (Mediano Plazo):**
   - Extraer una factoría única por idioma base para reemplazar los `4` resolvedores duplicados en
     `health-analysis` y `health-monitor`.
   - Propagar `correlationIdentifier` y opciones en `IntelligenceProviderFactory.ts`, evaluar
     `isFaultyBoolean` en `BrainOrchestrator` / `AnalyzeSystemHealthInference` para habilitar
     failover automático entre Google Gemini y Hugging Face Router, y pasar `AbortSignal` opcional
     en `ExecuteProbeWithTimeoutGuard.ts`.
   - Centralizar `ResolveWorkspaceRootDirectory()` para `AuditCloudInfrastructureSecrets.ts` y
     atomizar archivos > `150` líneas.
3. **Sub-esquemas de Entorno, Retención de Telemetría y Purga Léxica (Mediano/Largo Plazo):**
   - Descomponer `Environment.schema.ts` en sub-esquemas por dominio (manteniendo
     `EnvironmentSchema` compuesto) y alinear `ErrorCodeSchema` con subclases HTTP (`401/403`,
     `404`, `429`, `504`) y sus `5` traducciones faltantes.
   - Depurar identificadores, diccionarios i18n y `README.md` de los términos heredados marcados con
     `[DEUDA_NOMENCLATURA_PARA_PURGA]`, y diseñar política de particionamiento/archivado para
     `public.system_telemetry_logs`.

   ***
