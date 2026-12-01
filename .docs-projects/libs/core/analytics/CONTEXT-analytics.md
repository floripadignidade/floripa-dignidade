# CONTEXT-analytics — Motor de Analítica de Comportamiento y Web Vitals (`libs/core/analytics`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `libs/core/analytics`
- **Archivo conceptual:** `.docs-projects/libs/core/analytics/CONTEXT-analytics.md`
- **Paquete:** `@floripa-dignidade/analytics` (`v1.3.1` sincronizada en `package.json` y
  `src/index.ts`, `private: true`, `type: "module"`, `sideEffects: false`,
  `exports: { ".": "./src/index.ts" }`)
- **Tags Nx:** `scope:core`, `type:logic`, `platform:web`
- **Verificación (`pnpm`):**
  - `pnpm exec nx typecheck @floripa-dignidade/analytics`
    (`tsc -p libs/core/analytics/tsconfig.lib.json --noEmit`)
  - `pnpm exec nx lint @floripa-dignidade/analytics` (`@nx/eslint:lint`)
  - `pnpm exec nx build @floripa-dignidade/analytics` (`@nx/js:swc` $\rightarrow$
    `dist/libs/core/analytics`)
  - `pnpm audit:workspace` · `pnpm weaver:build`
- **Estándares aplicables:** OEDP-V18.1 (Source-First / Clean Paths), ISO/IEC 11179, ISO/IEC 25010
  (eficiencia/no bloqueo 60–120 FPS), ISO/IEC 27001, LGPD (minimización/anonimización de identidad),
  ADR 0030 (i18n por módulo).

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Capturar eventos de comportamiento ciudadano (`PAGE_VIEW`, `CLICK`,
  `SCROLL_DEPTH`) y métricas Core Web Vitals (`WEB_VITALS_LCP`, `WEB_VITALS_INP`, `WEB_VITALS_CLS`),
  validarlos en frontera mediante Zod, diferir su despacho fuera del hilo principal
  (`requestIdleCallback`) y transmitirlos de forma no bloqueante hacia `/api/analytics/events`,
  reportando su ciclo de vida a `@floripa-dignidade/telemetry`.
- **Lo que SÍ hace:**
  - Valida eventos entrantes (`unknown`) contra `AnalyticsEventSchema` antes de cualquier efecto
    I/O.
  - Resuelve o genera un `CorrelationIdentifier` (UUID v4) por evento capturado mediante
    `ResolveCorrelationIdentifier`.
  - Programa el envío en ventanas de ocio de CPU (`requestIdleCallback` con timeout de `2000 ms` y
    fallback `setTimeout(..., 1)`).
  - Despacha mediante `navigator.sendBeacon` (priorizando `Blob` `application/json` con respaldo
    `string`) y fallback `fetch(..., { keepalive: true })` con timeout protegido de `5000 ms` hacia
    `POST /api/analytics/events` (donde `SanitizeAnalyticsEventMetadata` aplica digest SHA-256 sobre
    `userIdentifier` y redacta PII antes de persistir), emitiendo `FAILED` si ningún transporte
    acepta el envío.
  - Emite señales telemétricas estructuradas (`REJECTED`, `DISPATCHED`, `FAILED`) con códigos
    validados mediante `ModuleIdentifierSchema.parse` y `OperationCodeSchema.parse` hacia
    `@floripa-dignidade/telemetry`.
- **Lo que NO hace:**
  - No persiste directamente en Supabase ni maneja secretos de servidor
    (`SUPABASE_SERVICE_ROLE_KEY`).
  - No realiza agregaciones analíticas ni KPIs de impacto social (responsabilidad de
    `libs/engines/impact-analytics-engine`).
  - No sustituye la cadena Merkle de observabilidad SRE (responsabilidad de `libs/core/telemetry`).
  - No implementa aún catálogos en `codes/` / `mappers/` (directorios actualmente vacíos).

---

## 3. Convenciones e Invariantes Obligatorios

1. **No bloqueo del Main Thread (120 FPS):** `CaptureAnalyticsEvent` ejecuta de forma síncrona solo
   la validación Zod y delega el transporte a `ScheduleBackgroundIdleTask`.
2. **Validación Fail-Closed en frontera:** Todo payload que incumpla `AnalyticsEventSchema` se
   descarta inmediatamente tras emitir señal `WARNING` (`INVALID_ANALYTICS_SCHEMA_DETECTION`).
3. **Inmutabilidad de contratos y metadatos:** `AnalyticsEventSchema` (manteniendo `.readonly()`
   directo sobre `ZodObject` para preservar `.unwrap()` en `AnalyticsEventIngestRequest.schema.ts`)
   y `AnalyticsI18nSchema` (incluyendo subobjetos `errors` y `logs`) aplican `.readonly()`;
   `contextMetadataSnapshot` y `SIGNAL_CATALOG_MAPPING` se sellan con `Object.freeze`.
4. **Exportación nominal explícita (`src/index.ts`):** Todos los contratos, tipos y orquestadores se
   re-exportan nominalmente sin `export *` (`verbatimModuleSyntax: true`).
5. **Aislamiento de hardware (Isomorfismo):** Acceso seguro a `requestIdleCallback`,
   `navigator.sendBeacon` (preservando enlace de receptor `sendBeaconAction.call(navigator, ...)`),
   `Blob`, `AbortSignal.timeout` y `fetch` mediante `globalThis` y tipos estructurales locales sin
   depender directamente de `window`.
6. **Clean Paths & Source-First:** `tsconfig.json` y `tsconfig.lib.json` fijan `composite: false`,
   `noEmit: true`, `declaration: false`, `verbatimModuleSyntax: true`,
   `"include": ["src/**/*.ts", "src/**/*.json"]` y cero `"references"` en `tsconfig.json`;
   `project.json` ejecuta `tsc --noEmit` sin `outputs` residuales en `dist/out-tsc/`.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`15` archivos)

```text
libs/core/analytics/
├── package.json | project.json | README.md | tsconfig.json | tsconfig.lib.json
└── src/
    ├── index.ts                              # Master Barrel (CORE_ANALYTICS_VERSION = '1.3.1', exportaciones nominales)
    └── lib/
        ├── captureAnalyticsEvent.ts          # Orquestador público (ResolveCorrelationIdentifier + check boolean)
        ├── codes/                            # [VACÍA] Reservada para catálogos de códigos
        ├── mappers/                          # [VACÍA] Reservada para transformadores auxiliares
        ├── i18n/
        │   ├── AnalyticsI18n.schema.ts       # Contrato Zod inmutable (.readonly() integral, OEDP-V18.1)
        │   └── {pt-BR,es-ES,en-US}.json      # Diccionarios planos con paridad 3/3 claves
        ├── schemas/
        │   └── AnalyticsEvent.schema.ts      # UserIdentifierSchema (.describe) + AnalyticsEventSchema (.finite().nonnegative())
        └── logic/atoms/
            ├── EmitAnalyticsSignal.ts        # Adaptador validado con .parse() hacia @floripa-dignidade/telemetry
            ├── ScheduleBackgroundIdleTask.ts # Planificador requestIdleCallback / setTimeout
            └── TransmitAnalyticsBeacon.ts    # Transporte sendBeacon (Blob JSON) / fetch keepalive
```

### 4.2. Ficha Funcional por Aparato

#### A. `src/index.ts` (`32` líneas)

- **Propósito:** Punto único de entrada público del paquete bajo `OEDP-V18.1`.
- **Exportaciones nominales:** `CORE_ANALYTICS_VERSION = '1.3.1'`, `AnalyticsEventSchema`,
  `UserIdentifierSchema`, `type IAnalyticsEvent`, `type UserIdentifier`, `AnalyticsI18nSchema`,
  `type IAnalyticsI18n` y `CaptureAnalyticsEvent`.

#### B. `src/lib/schemas/AnalyticsEvent.schema.ts` (`58` líneas)

- **Propósito:** Definir la estructura inmutable de eventos analíticos y la identidad de usuario
  nominal.
- **Contratos:**
  - `UserIdentifierSchema`: `z.string().uuid().describe(...).brand<'UserIdentifier'>()`.
  - `AnalyticsEventSchema` (`ZodReadonly<ZodObject<...>>` para `.unwrap()`): `eventName`
    (`PAGE_VIEW | CLICK | SCROLL_DEPTH | WEB_VITALS_LCP | WEB_VITALS_INP | WEB_VITALS_CLS`),
    `userIdentifier?`, `eventPayload` (`Record<string, unknown>`) y `capturedAtMilliseconds`
    (`z.number().finite().nonnegative()`).

#### C. `src/lib/i18n/` (`AnalyticsI18n.schema.ts` `50` líneas + `{pt-BR,es-ES,en-US}.json`)

- **Propósito:** Proveer mensajes validados e inmutables (`.readonly()` en `errors`, `logs` y raíz)
  para compilación Weaver con paridad `3/3` claves (`errors.ADN_CORRUPTO`,
  `errors.PERDIDA_CONEXION`, `logs.EVENTO_CAPTURADO`).

#### D. `src/lib/captureAnalyticsEvent.ts` (`109` líneas)

- **Propósito:** Orquestador público
  `CaptureAnalyticsEvent(rawInteractionPayload: unknown, correlationIdentifierFallback?: string): void`.
- **Flujo:** Resuelve `correlationIdentifier` vía `ResolveCorrelationIdentifier` $\rightarrow$
  valida con `AnalyticsEventSchema.safeParse()` $\rightarrow$ si falla, emite `REJECTED` y retorna
  $\rightarrow$ si pasa, agenda en `ScheduleBackgroundIdleTask` la función pura
  `dispatchAnalyticsEventInBackgroundAction`, la cual evalúa el `boolean` de
  `TransmitAnalyticsBeacon` para emitir `DISPATCHED` (`INFO`) o `FAILED` (`ERROR`).

#### E. `src/lib/logic/atoms/ScheduleBackgroundIdleTask.ts` (`52` líneas)

- **Propósito:** Diferir la ejecución fuera de la ruta crítica de renderizado usando
  `globalThis.requestIdleCallback(..., { timeout: 2000 })` con fallback `setTimeout(..., 1)`.

#### F. `src/lib/logic/atoms/TransmitAnalyticsBeacon.ts` (`109` líneas)

- **Propósito:** Transmitir `{ ...validatedEventSnapshot, correlationIdentifier }` hacia
  `/api/analytics/events` (complexity `<= 3` por átomo).
- **Flujo:** `dispatchViaNavigatorBeaconAction` construye `Blob` `application/json` (respaldo
  `string`) e invoca `sendBeaconAction.call(navigator, ...)` $\rightarrow$ si retorna `false` o no
  existe, `dispatchViaFetchKeepaliveAction` invoca `fetch` (`POST`,
  `'Content-Type': 'application/json'`, `'X-Floripa-Correlation-ID'`, `keepalive: true`,
  `AbortSignal.timeout(5000)` bajo guardia de disponibilidad) $\rightarrow$ retorna `boolean`.

#### G. `src/lib/logic/atoms/EmitAnalyticsSignal.ts` (`83` líneas)

- **Propósito:** Mapear etapas (`REJECTED`, `DISPATCHED`, `FAILED`) a `TelemetrySignalSchema` bajo
  `ModuleIdentifier = ModuleIdentifierSchema.parse('CORE_ANALYTICS_SERVICE')` con catálogo congelado
  (`Object.freeze`) y códigos validados por `OperationCodeSchema.parse(...)`.

#### H. Manifiestos y Configuración (`package.json`, `project.json`, `tsconfig*.json`, `README.md`)

- Nivelados a `v1.3.1`, `type:logic`, _Source-First_ puro (`--noEmit`, cero `"references"`, cero
  `outDir` residual) y `README.md` bajo `OEDP-V18.1` con diagrama `mermaid`.

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** **Ola 2.4 (`5/5`) completada:**
  - `EmitAnalyticsSignal.ts` validado con `.parse()` y purgado de `"Neural Sentinel"`.
  - `TransmitAnalyticsBeacon.ts` (`Blob` `application/json` + `AbortSignal.timeout` protegido) y
    `captureAnalyticsEvent.ts` (evaluación real del retorno `boolean` y
    `ResolveCorrelationIdentifier`).
  - `AnalyticsEvent.schema.ts` (`.finite().nonnegative()` + `.describe()`, preservando `.unwrap()`)
    y `AnalyticsI18n.schema.ts` (`.readonly()` integral + purga léxica).
  - `src/index.ts` con exportaciones nominales explícitas bajo `OEDP-V18.1`.
  - `package.json`, `project.json` (`--noEmit`), `tsconfig*.json` (_Source-First_ puro) y
    `README.md` (`type:logic`, `OEDP-V18.1`).
- **`[IMPLEMENTADO]`** Endpoint receptor
  `apps/floripa-dignidade/src/app/api/analytics/events/route.ts` (`ExtractAnalyticsEventPayload` +
  `SanitizeAnalyticsEventMetadata` con digest SHA-256 LGPD).
- **`[PROYECTADO]`** Resolución o limpieza de carpetas vacías `codes/` / `mappers/`, migración de
  `i18n/` a `FOLDER_PER_LOCALE` (`ADR 0030`) y pruebas unitarias espejo en `tests/`.

---

## 6. Dependencias y Flujo de Datos

- **Consume:** `@floripa-dignidade/telemetry` (`ResolveCorrelationIdentifier`,
  `EmitTelemetrySignal`, `ModuleIdentifierSchema`, `OperationCodeSchema`, tipos), `zod`,
  `@swc/helpers`.
- **Consumido por:**
  `apps/floripa-dignidade/src/app/api/analytics/events/schemas/AnalyticsEventIngestRequest.schema.ts`
  (`AnalyticsEventSchema`, `UserIdentifierSchema`).
- **Destino de red:** `POST /api/analytics/events` en `apps/floripa-dignidade`.
- **Restricción de fronteras (`scope:core`, `platform:web`):** No importa de `shared`, `engines`,
  `modules` ni `apps`.

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos en el Ecosistema y Ola 2.4 (`5/5` Aparatos — Cierre Completado)

- **Endpoint receptor `/api/analytics/events` y anonimización LGPD verificados.**
- **Casteos `as` y metáfora `"Neural Sentinel"` en `EmitAnalyticsSignal.ts`.**
- **Falso positivo de `DISPATCHED`, `Blob` JSON en `sendBeacon` y purga en
  `captureAnalyticsEvent.ts`.**
- **Validación numérica e inmutabilidad en `AnalyticsEvent.schema.ts` y `AnalyticsI18n.schema.ts`.**
- **Exportación `export *` en `src/index.ts` reemplazada por exportaciones nominales.**
- **Manifiestos `package.json`, `project.json` (`--noEmit`), `tsconfig*.json` (_Source-First_ puro)
  y `README.md` (`OEDP-V18.1`).**

### Mejoras Pendientes (Mantenimiento Menor / No Bloqueantes)

1. **Carpetas vacías `codes/` y `mappers/` y formato `LEGACY_FLAT_FILE` en `i18n/`:**
   - _Hallazgo:_ `src/lib/codes/` y `src/lib/mappers/` permanecen vacías, y `src/lib/i18n/` conserva
     formato plano `{pt-BR,es-ES,en-US}.json`.
   - _Propuesta gradual:_ Retirar directorios vacíos y migrar a `FOLDER_PER_LOCALE` en la fase
     global de consolidación i18n, añadiendo suite espejo en `tests/src/lib/core/analytics/`.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

Para auditar o modificar este paquete junto con su endpoint receptor real desde
`_granular-snapshoots/targets-list.txt` (`pnpm run granular`):

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\core\analytics
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\floripa-dignidade\src\app\api\analytics\events
```
