# CONTEXT-telemetry — Sistema de Telemetría y Trazabilidad Forense (`libs/core/telemetry`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `libs/core/telemetry`
- **Archivo conceptual:** `.docs-projects/libs/core/telemetry/CONTEXT-telemetry.md`
- **Paquete:** `@floripa-dignidade/telemetry` (`v1.6.2` sincronizada en `package.json` y
  `src/index.ts`, `private: true`, `type: "module"`, `sideEffects: false`,
  `exports: { ".": "./src/index.ts" }`)
- **Tags Nx:** `scope:core`, `type:core`, `platform:isomorphic`
- **Verificación (`pnpm`):**
  - `pnpm exec nx typecheck @floripa-dignidade/telemetry`
  - `pnpm exec nx lint @floripa-dignidade/telemetry`
  - `pnpm audit:workspace` · `pnpm weaver:build`
  - Pruebas unitarias asociadas: `tests/src/lib/core/telemetry/`
- **Estándares aplicables:** OEDP-V18.1 (Source-First / Clean Paths), ADR 0015 (Cloud-Primary), ADR
  0030 (i18n), ISO/IEC 11179, ISO/IEC 25010, ISO/IEC 27001, LGPD (Lei 13.709/2018), Web Crypto API,
  W3C Web Workers.

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Proveer la infraestructura isomórfica de observabilidad SRE,
  correlación distribuida (UUID v4), medición de latencia, encadenamiento de integridad SHA-256
  (Merkle en cliente) y transporte asíncrono hacia servidor/navegador sin bloquear el hilo
  principal.
- **Lo que SÍ hace:**
  - Valida toda señal en frontera mediante `TelemetrySignalSchema.safeParse()`
    (`EmitTelemetrySignal`, patrón _Fire-and-Forget_).
  - Genera y normaliza `CorrelationIdentifier` (`GenerateCorrelationIdentifier`,
    `ResolveCorrelationIdentifier`).
  - Mide latencia de promesas (`TraceExecutionTime`) y transforma `GlobalBaseException` en señales
    forenses (`ReportForensicException`).
  - En servidor: despacha lotes por PostgREST hacia `public.system_telemetry_logs`
    (`TransmitTelemetrySignalsToCloud`) y provee cifrado simétrico `AES-256-GCM` con `HKDF-SHA256`
    (`EncryptTelemetryMetadataSnapshot`).
  - En navegador: encadena hashes SHA-256 en Web Worker puro
    (`TelemetryBackgroundProcessor.worker.ts`, solo `PERFORM_FORENSIC_HASH`) con cerrojo FIFO
    (`LogTransportDriver`), registra sensores de ciclo de vida
    (`RegisterClientVisibilityFlushSensor` + `online`) de forma perezosa e idempotente sobre
    `globalThis` (`WeakSet`), respalda en `localStorage` (poda por severidad hasta `150` señales y
    tope físico `5 MiB`), vacía ante cierre de pestaña (`visibilitychange`) / reconexión (`online`)
    y transmite lotes de hasta `20` señales hacia `/api/telemetry/ingest`
    (`TransmitClientTelemetryBatch`) borrando la caché local solo tras `2xx`.
- **Lo que NO hace:**
  - No renderiza UI ni bloquea el flujo de negocio cuando la red o el Worker no están disponibles.
  - No importa `@floripa-dignidade/environment-validator` (evitando ciclo de dependencias con
    `scope:core`); lee configuración de transporte directamente desde `globalThis.process?.env` en
    servidor.

---

## 3. Convenciones e Invariantes Obligatorios

1. **Contrato estricto `TelemetrySignalSchema`:** Toda señal exige `occurrenceTimestampISO` (ISO
   8601), `severityLevelLiteral` (`DEBUG | INFO | WARNING | ERROR | CRITICAL`),
   `moduleIdentifierLiteral`, `operationCodeLiteral`, `correlationIdentifier` (UUID) y
   `messageContentLiteral`. En producción, señales inválidas se descartan silenciosamente; en
   `development` emiten `console.warn`.
2. **Paridad `1:1` con PostgreSQL (`database/02_`):** Las `13` propiedades de
   `TelemetrySignalSchema` coinciden exactamente en `camelCase` con las columnas entrecomilladas de
   `public.system_telemetry_logs`.
3. **Encadenamiento Merkle serializado (`LogTransportDriver`):** `runWithMerkleChainLock` serializa
   en cola FIFO el cómputo SHA-256 en cliente (`GenerateForensicHash` recursivo con ordenamiento de
   claves y protección circular).
4. **Cero pérdida prematura en cliente:** `SynchronizeTelemetryBufferAction` fusiona y deduplica
   caché local + buffer en memoria, transmite vía `TransmitClientTelemetryBatch` (respetando límite
   `keepalive <= 60_000` bytes y chunks de `20`) y ejecuta `ClearPrimaryTelemetryVaultAction`
   únicamente si `TransmitClientTelemetryBatch` retorna `true`. En `NODE_ENV=development` imprime
   con `console.warn` sin enviar a red; en `NODE_ENV=test` omite el despacho.
5. **Isomorfismo sin tipos DOM globales obligatorios:** Los puentes `IDocumentBridge`,
   `IWorkerBridge`, `IStorageHardwareBridge`, `IWindowEventTargetBridge` e `IRuntimeGlobalBridge`
   sobre `globalThis` permiten compilar en Node.js/Edge sin acoplar consumidores `platform:node` a
   `DOM`/`WebWorker` y sin efectos secundarios al importar (`"sideEffects": false`).

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`49` archivos vigentes tras purga `*Sovereign*`)

```text
libs/core/telemetry/
├── package.json | project.json | README.md | tsconfig.json | tsconfig.lib.json
└── src/
    ├── index.ts                                                     # Master Barrel (v1.6.2, ClearPrimaryTelemetryVaultAction directo)
    └── lib/
        ├── schemas/
        │   └── TelemetrySignal.schema.ts                            # 4 Branded Types + SeverityLevelSchema + TelemetrySignalSchema
        ├── i18n/
        │   ├── TelemetryLinguisticDictionary.schema.ts              # Contrato Zod para telemetrySignalsMapping (3 claves)
        │   └── {pt-BR,es-ES,en-US}.json                             # Diccionarios planos con paridad 3/3 claves
        └── logic/
            ├── atomic/
            │   ├── EmitTelemetrySignal.ts                           # Gatekeeper Zod Fire-and-Forget
            │   ├── GenerateCorrelationIdentifier.ts                 # Generador UUID v4 nominal
            │   ├── ResolveCorrelationIdentifier.ts                  # Validador/normalizador UUID v4 (SSOT monorepo)
            │   ├── TraceExecutionTime.ts                            # Medidor performance.now() + señales INFO/ERROR
            │   ├── ReportForensicException.ts                       # Adaptador GlobalBaseException -> TelemetrySignal
            │   ├── GenerateForensicHash.ts                          # SHA-256 recursivo determinista (Web Crypto)
            │   ├── EncryptTelemetryMetadataSnapshot.ts              # Cifrado servidor AES-256-GCM + HKDF-SHA256
            │   ├── DetermineServerRuntime.ts                        # Detecta servidor vía puente window y WorkerGlobalScope
            │   └── DetermineDevelopmentEnvironment.ts               # Detecta NODE_ENV=development o host local
            └── drivers/
                ├── LogTransportDriver.ts                            # Orquestador FIFO Merkle + RegisterClientVisibilityFlushSensor
                ├── AddTelemetrySignalToBuffer.ts                    # Inserta señal en buffer en memoria
                ├── FlushTelemetryBufferSignals.ts                   # Extrae y vacía buffer en memoria
                ├── GetTelemetryBufferSizeQuantity.ts                # Cuenta señales pendientes en memoria
                ├── PersistTelemetrySignalsToLocalStorage.ts         # Guarda en localStorage (PrimaryStorageConfiguration + PruneTelemetryCacheStrategy)
                ├── RetrieveTelemetryBatchFromLocalStorage.ts        # Lee y revalida caché local (PrimaryStorageConfiguration + pasada única)
                ├── ClearPrimaryTelemetryVaultAction.ts              # Limpieza local canónica (PrimaryStorageConfiguration)
                ├── PruneTelemetryCacheStrategy.ts                   # Estrategia pura de poda por severidad (150 señales, conectada)
                ├── ExtractTelemetryInfrastructureConfiguration.ts     # Lee NODE_ENV, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
                ├── TransmitClientTelemetryBatch.ts                  # POST en chunks <=20 a /api/telemetry/ingest
                ├── TransmitTelemetrySignalsToCloud.ts               # POST directo server-side a PostgREST
                ├── RequestBackgroundComputation.ts                  # Puente de promesas diferidas hacia Web Worker (5s)
                ├── TelemetryBackgroundProcessor.worker.ts           # Worker puro: PERFORM_FORENSIC_HASH (GenerateForensicHash)
                └── internal/
                    ├── schemas/{IDocumentBridge,IWorkerBridge}.schema.ts
                    ├── activeWorkerTransactionsMap.ts
                    ├── CreateComputationDeferredTransaction.ts
                    ├── ExecuteMerkleChainCalculation.ts
                    ├── GetLocalStorageSafeReference.ts
                    ├── HandleWorkerMessageSignal.ts
                    ├── IdentifyBrowserHardwareCapabilities.ts
                    ├── IdentifyComputationRuntime.ts                # Delega en DetermineServerRuntime -> 'SERVER' | 'CLIENT'
                    ├── InitializeTelemetryWorker.ts
                    ├── PrimaryStorageConfiguration.ts               # SSOT canónica de persistencia local (VAULT_KEY, 5 MiB, 100)
                    ├── RegisterClientVisibilityFlushSensor.ts       # Sensor pasivo visibilitychange:hidden
                    ├── SynchronizeTelemetryBufferAction.ts            # Orquestador sync SRP (ClearPrimaryTelemetryVaultAction)
                    ├── TelemetryBufferRegistry.ts
                    ├── TelemetryWorkerInstanceStore.ts
                    └── TelemetryWorkerRegistry.ts
```

### 4.2. Ficha Funcional por Aparato

#### A. Contratos y Silo Lingüístico (`schemas/`, `i18n/`)

- **`TelemetrySignal.schema.ts` (`119` líneas):** Exporta `CorrelationIdentifierSchema` (UUID),
  `ModuleIdentifierSchema` (`min(3)`), `OperationCodeSchema` (`min(3)`), `ContentFingerprintSchema`
  (`length(64)`), `SeverityLevelSchema` (`5` niveles) y `TelemetrySignalSchema` (`.readonly()`, `13`
  campos).
- **`TelemetryLinguisticDictionary.schema.ts` (`49` líneas) + `{pt-BR,es-ES,en-US}.json`:** Validan
  `telemetrySignalsMapping.{START_PROCESS, END_PROCESS, LATENCY_REPORT}`.

#### B. Lógica Atómica (`src/lib/logic/atomic/`)

- **`EmitTelemetrySignal.ts` (`74` líneas):** Valida con `TelemetrySignalSchema.safeParse()` y
  delega en `QueueTelemetrySignalForTransportAction`.
- **`GenerateCorrelationIdentifier.ts` (`43` líneas) / `ResolveCorrelationIdentifier.ts` (`46`
  líneas):** Generación y normalización segura de `CorrelationIdentifier` (SSOT del monorepo).
- **`TraceExecutionTime.ts` (`115` líneas):** Mide con `globalThis.performance.now()` y emite
  `${op}_PERFORMANCE_SUCCESS` (`INFO`) o `${op}_PERFORMANCE_FAILURE` (`ERROR`) propagando la
  excepción original.
- **`ReportForensicException.ts` (`93` líneas):** Mapea `GlobalBaseException` (`>=500` $\rightarrow$
  `CRITICAL`, `<500` $\rightarrow$ `ERROR`) preservando `occurrenceTimestampISO` y
  `runtimeContextSnapshot`.
- **`GenerateForensicHash.ts` (`89` líneas):** Normaliza recursivamente claves ordenadas y
  referencias circulares y genera SHA-256 hex de `64` chars (fallback `0{64}`).
- **`EncryptTelemetryMetadataSnapshot.ts` (`152` líneas):** Restringido a servidor mediante
  `DetermineServerRuntime()`; deriva clave `AES-256-GCM` vía `HKDF-SHA256` sobre
  `SUPABASE_SERVICE_ROLE_KEY`, cifra con IV de `12` bytes y codifica Base64 por bloques (`8192`
  bytes) retornando `Object.freeze(...)`.
- **`DetermineServerRuntime.ts` (`47` líneas) / `DetermineDevelopmentEnvironment.ts` (`82`
  líneas):** `DetermineServerRuntime` discrimina isomórficamente servidor (Node.js/Edge) frente a
  navegador (`window` o `WorkerGlobalScope`) mediante `IRuntimeGlobalBridge` sobre `globalThis` sin
  tipos DOM globales.

#### C. Drivers, Persistencia Local y Web Worker (`src/lib/logic/drivers/`)

- **`LogTransportDriver.ts` (`214` líneas totales, funciones con complejidad `<= 3`):** Expone
  `QueueTelemetrySignalForTransportAction` y `ResetTelemetryTransportStateAction`. En servidor vacía
  inmediato; en cliente registra de forma perezosa e idempotente (`WeakSet` sobre `globalThis`) los
  sensores `RegisterClientVisibilityFlushSensor` (`visibilitychange`) y `online` (con guardia
  `isWindowEventTargetAction`), encola Merkle vía `ExecuteMerkleChainCalculation`, persiste en
  memoria y `localStorage`, y programa flush (`20` señales o `5000 ms`).
- **`SynchronizeTelemetryBufferAction.ts` (`160` líneas totales, complejidad `<= 4`):** Semáforo
  anti-reentrada; en `development` imprime en consola (y limpia `localStorage` en cliente vía
  `ClearPrimaryTelemetryVaultAction`), en `test` no despacha, en servidor llama a
  `TransmitTelemetrySignalsToCloud`, y en navegador fusiona/deduplica `localStorage` + buffer y
  envía vía `TransmitClientTelemetryBatch`.
- **`GetLocalStorageSafeReference.ts` (`74` líneas) & `IdentifyComputationRuntime.ts` (`24` líneas)
  & `RegisterClientVisibilityFlushSensor.ts` (`55` líneas):** `GetLocalStorageSafeReference`
  resuelve `globalThis.localStorage` únicamente cuando `!DetermineServerRuntime()` y
  `'localStorage' in globalThis`, conteniendo `SecurityError`; `IdentifyComputationRuntime` delega
  en `DetermineServerRuntime()`; `RegisterClientVisibilityFlushSensor` registra listener pasivo
  `visibilitychange: hidden` con guardia sobre `addEventListener`.
- **`TransmitClientTelemetryBatch.ts` (`129` líneas):** Fragmenta en sub-lotes de `20`, evalúa
  `keepalive` (`<= 60_000` bytes) y envía `POST /api/telemetry/ingest` con cabecera
  `X-Floripa-Correlation-ID` y timeout de `8000 ms`.
- **`TransmitTelemetrySignalsToCloud.ts` (`72` líneas):** `POST` directo a
  `${SUPABASE_URL}/rest/v1/system_telemetry_logs` con `Service Role` y timeout `8000 ms`.
- **`PrimaryStorageConfiguration.ts` (`24` líneas) / `PersistTelemetrySignalsToLocalStorage.ts`
  (`119` líneas) / `PruneTelemetryCacheStrategy.ts` (`85` líneas) /
  `RetrieveTelemetryBatchFromLocalStorage.ts` (`68` líneas) / `ClearPrimaryTelemetryVaultAction.ts`
  (`35` líneas):** Validan registros existentes con `TelemetrySignalSchema.safeParse()` en pasada
  única, aplican poda inteligente por severidad (`150` señales con protección ante `slice(-0)`) y
  garantizan el límite de `5 MiB` en `'FLORIPA_DIGNIDADE_TELEMETRY_VAULT'`.
- **`RequestBackgroundComputation.ts` (`89` líneas) + `TelemetryBackgroundProcessor.worker.ts` (`69`
  líneas) + `internal/*`:** Canal de promesas diferidas (`5000 ms` timeout) sobre
  `new Worker(new URL('../TelemetryBackgroundProcessor.worker.ts', import.meta.url))`; el Worker
  ejecuta exclusivamente `PERFORM_FORENSIC_HASH` (`GenerateForensicHash`) sin dependencias de
  servidor.

#### D. Barril Maestro (`src/index.ts`, `99` líneas)

- Exporta `CORE_TELEMETRY_VERSION = '1.6.2'`, los contratos/tipos de `TelemetrySignal.schema.ts` y
  `TelemetryLinguisticDictionary.schema.ts`, `EmitTelemetrySignal`, `GenerateCorrelationIdentifier`,
  `ReportForensicException`, `ResolveCorrelationIdentifier`, `TraceExecutionTime`, los dos
  detectores de runtime/entorno y los drivers públicos (`QueueTelemetrySignalForTransportAction`,
  `ResetTelemetryTransportStateAction`, `ClearPrimaryTelemetryVaultAction` desde su módulo canónico,
  más alias `@deprecated ClearSovereignTelemetryVaultAction`). No exporta `GenerateForensicHash`,
  `EncryptTelemetryMetadataSnapshot` ni `PruneTelemetryCacheStrategy`.

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** **Ola 2.1 (`18/18`) completada:** contratos Zod nominales,
  `EmitTelemetrySignal`, `ResolveCorrelationIdentifier`, `TraceExecutionTime`,
  `ReportForensicException`, transporte servidor PostgREST, cifrado servidor aislado
  (`HKDF-SHA256`), Web Worker cliente puro (`PERFORM_FORENSIC_HASH`), transporte cliente con cola
  Merkle FIFO, caché `localStorage` SSR-safe con poda inteligente libre de `slice(-0)` y cuota
  `5 MiB`, sensores perezosos sin side-effects (`RegisterClientVisibilityFlushSensor`),
  `src/index.ts` apuntando a `ClearPrimaryTelemetryVaultAction`, `package.json` (`1.6.2`),
  `tsconfig.json` sin `"references"`, purga física de los `3` archivos `*Sovereign*` legados y
  `README.md` nivelado a `OEDP-V18.1`.
- **`[PARCIAL]`** Ciclo de vida Worker en pruebas (`TelemetryWorkerInstanceStore.ts` e
  `InitializeTelemetryWorker.ts`), migración de `i18n/` a `FOLDER_PER_LOCALE` y limpieza de TSDoc
  heredados en átomos antiguos.

---

## 6. Dependencias y Flujo de Datos

- **Consume:** `@floripa-dignidade/exceptions` (`GlobalBaseException`, `InternalSystemException`,
  `ValidationException`), `zod`, `@swc/helpers`.
- **Consumido por:** Todo el monorepo (`apps/floripa-dignidade`, `apps/content-manager-system`,
  `libs/core/*`, `libs/engines/*`, `libs/modules/*`, `libs/shared/*`, `libs/tools/*`, `tests/`).
- **Destinos I/O:** `POST /api/telemetry/ingest` (cliente) y
  `${SUPABASE_URL}/rest/v1/system_telemetry_logs` (servidor).

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos en Nivelación de Build y Ola 2.1 (`18/18` Aparatos — Cierre Completado)

- **Referencia directa a `window` (`TS2304` en `platform:node`), side-effect al importar y migración
  a `RegisterClientVisibilityFlushSensor` en `LogTransportDriver.ts`.**
- **Exposición canónica de `ClearPrimaryTelemetryVaultAction` en `src/index.ts` y purga física de
  `ClearSovereignTelemetryVaultAction.ts`, `SovereignStorageConfiguration.ts` y
  `RegisterSovereignLastBreathSensor.ts`.**
- **Falso positivo de servidor en Web Worker (`DetermineServerRuntime.ts` e
  `IdentifyComputationRuntime.ts`).**
- **Guardia SSR y contención `SecurityError` en `GetLocalStorageSafeReference.ts`.**
- **Conexión y saneamiento de `PruneTelemetryCacheStrategy.ts` +
  `PersistTelemetrySignalsToLocalStorage.ts` + `RetrieveTelemetryBatchFromLocalStorage.ts` +
  `SynchronizeTelemetryBufferAction.ts`.**
- **Aislamiento servidor, HKDF y desacoplamiento del Worker (`EncryptTelemetryMetadataSnapshot.ts` +
  `TelemetryBackgroundProcessor.worker.ts`).**
- **Alineación de `package.json` (`1.6.2`), `tsconfig.json` (Source-First puro) y `README.md`
  (`OEDP-V18.1` con bloque `mermaid` cerrado).**

### Mejoras Pendientes de Mantenimiento Menor (No Bloqueantes)

1. **Ciclo de vida del Worker (`InitializeTelemetryWorker.ts` y
   `TelemetryWorkerInstanceStore.ts`):**
   - _Hallazgo:_ `InitializeTelemetryWorker.ts` instancia sin `{ type: 'module' }` y
     `TelemetryWorkerInstanceStore.ts` no expone reinicio de instancia para pruebas.
   - _Propuesta gradual:_ Evaluar `{ type: 'module' }` en Turbopack y reinicio seguro de instancia
     Worker.
2. **Deuda OEDP-V18.1 residual en `i18n/`, TSDoc antiguos, alias `@deprecated` y
   `tsconfig.lib.json`:**
   - _Hallazgo:_ Formato `i18n/` plano (`LEGACY_FLAT_FILE`), alias
     `@deprecated ClearSovereignTelemetryVaultAction` en `src/index.ts`, términos heredados en
     `TelemetrySignal.schema.ts`, `TelemetryLinguisticDictionary.schema.ts` y TSDoc de átomos
     previos (`EmitTelemetrySignal`, `GenerateCorrelationIdentifier`, `ReportForensicException`,
     `TraceExecutionTime`, `RequestBackgroundComputation`, `TransmitTelemetrySignalsToCloud`,
     `internal/*`), más comentario y `outDir` residual en `tsconfig.lib.json`.
   - _Propuesta gradual:_ Retirar el alias `@deprecated` en Ola 3 tras validar `0` consumidores
     externos, migrar `i18n/` a `FOLDER_PER_LOCALE` y depurar comentarios heredados sin alterar
     contratos.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

Para auditar o modificar este paquete desde `_granular-snapshoots/targets-list.txt`
(`pnpm run granular`):

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\core\telemetry
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\floripa-dignidade\src\app\api\telemetry\ingest
```
