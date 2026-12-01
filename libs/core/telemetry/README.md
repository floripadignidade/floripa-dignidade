# `@floripa-dignidade/telemetry` — Sistema de Telemetría y Trazabilidad SRE

**Versión:** `1.6.2` (`OEDP-V18.1` — _Source-First_ & _Clean Paths_)  
**Capa Arquitectónica:** Capa 0 (`scope:core`, `type:core`, `platform:isomorphic`)  
**Propósito:** Observabilidad SRE isomórfica, correlación distribuida UUID v4, encadenamiento de
integridad SHA-256 en cliente y transporte asíncrono servidor/navegador.

---

## 1. Misión y Principios de Operación

En **Floripa Dignidade**, toda operación crítica emite trazas estructuradas validadas en frontera
mediante `TelemetrySignalSchema` (`13` campos inmutables alineados `1:1` con la tabla
`public.system_telemetry_logs` en PostgreSQL 17), garantizando:

- **No bloqueo del hilo principal (120 FPS):** En navegador, el cálculo SHA-256 de la cadena Merkle
  se serializa en cola FIFO y se delega a un Web Worker dedicado (`PERFORM_FORENSIC_HASH`).
- **Transporte asimétrico por entorno:**
  - **Servidor / Edge:** Despacho directo por PostgREST hacia `public.system_telemetry_logs`
    (`TransmitTelemetrySignalsToCloud`).
  - **Navegador:** Respaldo en `localStorage` (`FLORIPA_DIGNIDADE_TELEMETRY_VAULT`, poda por
    severidad hasta `150` señales y tope físico `5 MiB`) con envío en sub-lotes de hasta `20`
    señales hacia `POST /api/telemetry/ingest` (`TransmitClientTelemetryBatch`) y limpieza local
    únicamente tras confirmación HTTP `2xx` (`ClearPrimaryTelemetryVaultAction`).
- **Aislamiento de secretos:** El cifrado simétrico `AES-256-GCM` con derivación `HKDF-SHA256`
  (`EncryptTelemetryMetadataSnapshot`) opera exclusivamente en entorno servidor
  (`DetermineServerRuntime()`).

---

## 2. Flujo de Ejecución

```mermaid
graph TD
    A[Módulo Emisor] -->|1. EmitTelemetrySignal| B{TelemetrySignalSchema.safeParse}
    B -- Inválido --> C[Descarte en Prod / console.warn en Dev]
    B -- Válido --> D{DetermineServerRuntime}

    D -- Servidor / Edge --> E[AddTelemetrySignalToBuffer]
    E --> F[SynchronizeTelemetryBufferAction]
    F -->|POST PostgREST| G[(public.system_telemetry_logs)]

    D -- Navegador --> H[LogTransportDriver: Cola FIFO + Web Worker SHA-256]
    H --> I[AddTelemetrySignalToBuffer + PersistTelemetrySignalsToLocalStorage]
    I -->|20 señales / 5000 ms / visibilitychange / online| J[SynchronizeTelemetryBufferAction]
    J -->|POST /api/telemetry/ingest| K[TransmitClientTelemetryBatch]
    K -- HTTP 2xx --> L[ClearPrimaryTelemetryVaultAction]
```

---

## 3. Catálogo de Aparatos Principales

### A. Contratos y Observabilidad Atómica

- `TelemetrySignalSchema` (`src/lib/schemas/TelemetrySignal.schema.ts`): Contrato `.readonly()` y
  `4` _Branded Types_ (`CorrelationIdentifier`, `ModuleIdentifier`, `OperationCode`,
  `ContentFingerprint`).
- `EmitTelemetrySignal.ts`: Puerta de entrada _Fire-and-Forget_ con validación Zod.
- `ResolveCorrelationIdentifier.ts` & `GenerateCorrelationIdentifier.ts`: Validación, normalización
  y generación de UUID v4 nominales (SSOT de correlación del monorepo).
- `TraceExecutionTime.ts`: Medición de latencia con `globalThis.performance.now()` y emisión
  automática de señales de éxito/fallo.
- `ReportForensicException.ts`: Mapeo de `GlobalBaseException` (`>= 500` $\rightarrow$ `CRITICAL`,
  `< 500` $\rightarrow$ `ERROR`) preservando `occurrenceTimestampISO` y `runtimeContextSnapshot`.
- `DetermineServerRuntime.ts` & `DetermineDevelopmentEnvironment.ts`: Detección isomórfica segura
  mediante puentes sobre `globalThis` (reconociendo tanto `window` como `WorkerGlobalScope`).
- `EncryptTelemetryMetadataSnapshot.ts`: Cifrado servidor `AES-256-GCM` con `HKDF-SHA256` y
  codificación Base64 por bloques.

### B. Drivers, Persistencia Local y Web Worker

- `LogTransportDriver.ts`: Orquesta el encadenamiento Merkle FIFO en cliente, registro perezoso
  idempotente (`WeakSet`) de sensores de ciclo de vida (`RegisterClientVisibilityFlushSensor` +
  `online`), debounce (`5000 ms`) y vaciado inmediato por tamaño (`>= 20` señales).
- `SynchronizeTelemetryBufferAction.ts`: Consolida y deduplica caché local + buffer en memoria,
  coordina el despacho por entorno/runtime y dispara `ClearPrimaryTelemetryVaultAction` solo tras
  entrega confirmada.
- `PersistTelemetrySignalsToLocalStorage.ts`, `PruneTelemetryCacheStrategy.ts`,
  `RetrieveTelemetryBatchFromLocalStorage.ts`, `ClearPrimaryTelemetryVaultAction.ts` &
  `PrimaryStorageConfiguration.ts`: Persistencia validada con poda por severidad (`150` señales) y
  límite `5 MiB`.
- `TelemetryBackgroundProcessor.worker.ts` & `RequestBackgroundComputation.ts`: Canal de promesas
  diferidas (`5000 ms` timeout) hacia el Web Worker puro de hashing (`GenerateForensicHash`).
- `TransmitClientTelemetryBatch.ts` & `TransmitTelemetrySignalsToCloud.ts`: Clientes HTTP `fetch`
  con `keepalive` y `AbortSignal.timeout(8000)`.

---

## 4. Verificación (`pnpm`)

```bash
pnpm exec nx run-many -t lint typecheck --projects=@floripa-dignidade/telemetry,@floripa-dignidade/qa-mirror --parallel=1
pnpm exec nx test @floripa-dignidade/qa-mirror --testPathPatterns="tests/src/lib/core/telemetry/"
```

---

## 5. Mejoras Futuras e Implementación Gradual

1. **Ciclo de vida del Web Worker:** Evaluar soporte `{ type: 'module' }` en
   `InitializeTelemetryWorker.ts` para Turbopack y exponer reinicio explícito de instancia en
   `TelemetryWorkerInstanceStore.ts` para aislamiento en pruebas.
2. **Migración lingüística `ADR 0030` e higiene TSDoc:** Convertir `src/lib/i18n/` desde formato
   plano hacia `i18n/<bcp47>/telemetry.json` y depurar comentarios heredados en átomos previos.
3. **Política de retención en PostgreSQL:** Definir particionamiento o archivado programado sobre
   `public.system_telemetry_logs` en futuras migraciones `database/04_*.sql`.
