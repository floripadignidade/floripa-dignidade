# 03. PROMPT GRANULAR: ACTUALIZACIÓN DE OBSERVABILIDAD, TELEMETRÍA SRE, INFRAESTRUCTURA CLOUD Y PERSISTENCIA CLIENTE

**Identificador:** FD-PROMPT-GRANULAR-03  
**Protocolo:** OEDP-V18.1  
**Prompt Maestro Padre:**
`.docs/05-prompts-actualizacion-ia/00_prompt_maestro_auditoria_documental.md`  
**Raíz Oficial del Monorepo:**
`C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade`

---

## 1. OBJETIVO Y ALCANCE DOCUMENTAL

Auditar, consolidar y redactar **uno a uno** los dos estándares técnicos residentes en
`.docs/01-arquitectura-tecnica/infraestructura-y-observabilidad/`, reflejando con exactitud la
arquitectura vigente en Capa 0, motores cognitivos/salud, base de datos PostgreSQL/Supabase y estado
reactivo en cliente:

1. `.docs/01-arquitectura-tecnica/infraestructura-y-observabilidad/01_observabilidad_telemetria_e_infraestructura_cloud.md`
   _(Crear desde 0)_
   - **Absorbe de cuarentena:** `telemetry-observability.md` (sustituyendo `GlobalTelemetryManager`
     e `ITelemetryEvent` obsoletos por `EmitTelemetrySignal` y `TelemetrySignalSchema`) y
     `cloud-sovereign-infrastructure.md` (actualizando el stack real: Supabase
     Postgres/PostgREST/S3, Resend, Google Gemini `gemini-3.8-flash`, Hugging Face Router
     `Qwen/Qwen2.5-7B-Instruct` y Meta WhatsApp).
   - **Desautoriza explícitamente para purga directa:** `neural-sentinel.md` (`apps/neural-sentinel`
     inexistente, reemplazado por `libs/engines/health-analysis` + `libs/engines/health-monitor`).
2. `.docs/01-arquitectura-tecnica/infraestructura-y-observabilidad/02_persistencia_cliente_y_sincronizacion_tanstack.md`
   _(Crear desde 0)_
   - **Absorbe de cuarentena:** `manifiesto-de-persistencia.md` (corrigiendo la separación entre
     `shared/state-store` y `LogTransportDriver` de telemetría) y
     `manifiesto-implementacion-gradual-tanstack.md`.

---

## 2. PRECONDICIÓN DE EVIDENCIA (SNAPSHOT GRANULAR OBLIGATORIO)

Antes de redactar cualquiera de los 2 documentos objetivo, exige un snapshot granular actualizado
(`_granular-snapshoots/targets-list.txt`) con estas rutas exactas:

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\core\telemetry
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\core\exceptions
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\core\environment-validator
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\core\communication-providers\resend
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\engines\health-analysis
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\engines\health-monitor
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\shared\state-store
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\tools\src\lib\infrastructure-auditor
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\database
```

_(Solicita adicionalmente los archivos fuente correspondientes en
`.docs/99-archivo-legado-para-purga/manifestos-deprecados/` si aún no están en tu contexto activo)._

---

## 3. LÍNEA BASE DE VERDAD Y BRECHAS VERIFICADAS EN CÓDIGO (OBLIGATORIO DOCUMENTAR)

1. **Telemetría, Excepciones, Entorno y Resend (`libs/core/*`):**
   - `[IMPLEMENTADO]` `TelemetrySignalSchema` (`occurrenceTimestampISO`, `severityLevelLiteral`,
     `moduleIdentifierLiteral`, `operationCodeLiteral`, `correlationIdentifier`,
     `messageContentLiteral`, `previousEventHashFingerprint`, `contentHashFingerprint`,
     `isEncryptedPayloadBoolean`, `encryptionInitializationVectorLiteral`, `semanticIntentTag`,
     `executionLatencyInMillisecondsQuantity`, `contextMetadataSnapshot`), `EmitTelemetrySignal`,
     `TraceExecutionTime`, `ReportForensicException`, `ResolveCorrelationIdentifier`, Web Worker con
     cadena Merkle FIFO y despacho asimétrico (servidor directo a PostgREST; navegador vía
     `TransmitClientTelemetryBatch` a `/api/telemetry/ingest`).
   - `[IMPLEMENTADO]` `GlobalBaseException` (`Object.freeze`), `InternalSystemException`,
     `ValidationException`, `MapHttpErrorToException` (RFC 9110), `EnvironmentSchema`
     (`DIRECT_DATABASE_URL`, `SUPABASE_DB_ROOT_CERT_PEM`, `sa-east-1`, `media-vault`, `.refine()`
     multi-proveedor IA) y `SendTransactionalEmail` / `AuditResendHealthProbe` (con soporte
     `restricted_api_key`).
   - `[BRECHA_DETECTADA]` `EncryptTelemetryMetadataSnapshot.ts` depende de
     `SUPABASE_SERVICE_ROLE_KEY`, por lo que `PERFORM_METADATA_ENCRYPTION` dentro de
     `TelemetryBackgroundProcessor.worker.ts` en navegador falla; `PruneTelemetryCacheStrategy.ts`
     no está conectado a `PersistTelemetrySignalsToLocalStorage.ts`; `Environment.schema.ts`
     conserva `SOVEREIGN_EMERGENCY_TOKEN`; los JSON de `exceptions/` y `environment-validator/`
     conservan `"Neural Sentinel"` y `"Aduana"`; y `telemetry/` conserva símbolos `*Sovereign*`
     `[DEUDA_NOMENCLATURA_PARA_PURGA]`.

2. **Análisis Cognitivo, Salud SRE y Sondas Cloud (`health-analysis`, `health-monitor`,
   `infrastructure-auditor`):**
   - `[IMPLEMENTADO]` `BrainOrchestrator`, `AnalyzeSystemHealthInference`,
     `IntelligenceProviderFactory`, `ValidateCognitiveAdn`, `GoogleGeminiInferenceDriver`
     (`gemini-3.8-flash`, `AIza*`/`AQ.*`, cabecera `x-goog-api-key`), `HuggingFaceInferenceDriver`
     (`router.huggingface.co/v1/chat/completions`, `Qwen/Qwen2.5-7B-Instruct`),
     `MonitorInfrastructureService` (`UP`/`DEGRADED`/`DOWN`) y 7 sondas físicas en
     `infrastructure-auditor` (incluyendo firma AWS SigV4 pura sobre `/storage/v1/s3` y handshake
     SSLRequest Postgres).
   - `[BRECHA_DETECTADA]` 4 resolvedores de diccionario i18n duplicados; carpetas `contexts/` y
     `prompts/` vacías en `health-analysis`; `InfrastructureProviderIdentifierSchema` carece de
     `'GOOGLE_GEMINI_COGNITIVE_INFERENCE'` (haciendo que la sonda de Gemini reporte el ID de Hugging
     Face); varios archivos superan `150` líneas; y los `README.md` describen contratos obsoletos.

3. **Persistencia Cliente (`libs/shared/state-store`) y PostgreSQL (`database/`):**
   - `[IMPLEMENTADO]` `useGlobalStateStore` (Zustand 5 con 5 _slices_: `ui`, `reputation`, `sync`,
     `presence`, `governance`), `ResolveSafeClientStorage` (libre de advertencias SSR, migración
     desde `fd-sovereign-vault-v2`, migrador Zod y `StateHydrationAuditor`), `PersistenceGuardian`,
     `usePresenceSentry`, e idempotencia SQL en `database/00_`, `02_`, `03_` (20 tablas + bucket
     `media-vault` 15 MiB).
   - `[PROYECTADO]` `SessionRecoveryStateSchema` (`humanRightsReportDraftLiteral`) carece aún de
     _slice_ y persistencia activa; `@tanstack/react-query` (`^5.100.5`) figura en `package.json`
     raíz sin `QueryClient` activo; y faltan tablas DDL para `reputation-engine`,
     `interaction-engine`, `impact-analytics-engine`, denuncias y colecciones editoriales (ADR
     0034).

---

## 4. INSTRUCCIONES DE EJECUCIÓN PARA LA IA CONSUMIDORA

1. **Procesamiento Serial:** Entrega **un solo archivo por turno** (`01_` primero, luego `02_`).
2. **Estructura Obligatoria:** Usa la plantilla de 6 secciones de
   `00_prompt_maestro_auditoria_documental.md` con etiquetas `[IMPLEMENTADO]`, `[PARCIAL]`,
   `[PROYECTADO]` y `[BRECHA_DETECTADA]`.
3. **Cierre de Cuarentena:** Al completar `01_` y `02_`, indica la habilitación de purga en
   `04_checklist_nivelacion_documental_docs.md` de los 5 manifiestos correspondientes
   (`telemetry-observability.md`, `cloud-sovereign-infrastructure.md`, `neural-sentinel.md`,
   `manifiesto-de-persistencia.md`, `manifiesto-implementacion-gradual-tanstack.md`).

---

## 5. PROTOCOLO DE VERIFICACIÓN TERMINAL (`pnpm`)

```bash
pnpm exec nx run-many -t lint typecheck --projects=@floripa-dignidade/telemetry,@floripa-dignidade/exceptions,@floripa-dignidade/environment-validator,@floripa-dignidade/resend-provider,@floripa-dignidade/health-analysis-engine,@floripa-dignidade/health-monitor,@floripa-dignidade/shared-state-store --parallel=1
pnpm audit:infrastructure
pnpm db:audit:connection
pnpm db:audit:resources
```

---

## 6. MEJORAS FUTURAS E IMPLEMENTACIÓN GRADUAL

1. **Corrección de Cifrado Cliente y Poda de Telemetría (Corto Plazo):** Deshabilitar o adaptar con
   clave pública/sesión el cifrado en Worker cliente (`EncryptTelemetryMetadataSnapshot.ts`) e
   integrar `PruneTelemetryCacheStrategy.ts` dentro de `PersistTelemetrySignalsToLocalStorage.ts`.
2. **Extensión de `InfrastructureProviderIdentifierSchema` (Corto Plazo):** Agregar
   `'GOOGLE_GEMINI_COGNITIVE_INFERENCE'` para separar el reporte físico de Gemini frente a Hugging
   Face y re-ejecutar `pnpm audit:infrastructure`.
3. **Unificación DRY de Diccionarios IA y Purga Léxica en `core/` (Mediano Plazo):** Crear factoría
   única para los 4 resolvedores de diccionario en `health-analysis`/`health-monitor` y depurar
   literales `"Neural Sentinel"`, `"Aduana"`, `*Sovereign*` en código, diccionarios i18n y
   `README.md`.
4. **Activación Gradual de `SessionSlice` y TanStack Query (Mediano Plazo):** Implementar
   recuperación de borradores de denuncia (`SessionRecoveryStateSchema`) y `QueryClientProvider` con
   _pre-fetching_ en el Observatorio conforme a ADR 0025 / ADR 0026.

---
