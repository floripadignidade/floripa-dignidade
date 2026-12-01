# CONTEXT-health-monitor — Motor de Sondas de Salud e Infraestructura (`libs/engines/health-monitor`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `libs/engines/health-monitor`
- **Archivo conceptual:** `.docs-projects/libs/engines/health-monitor/CONTEXT-health-monitor.md`
- **Paquete:** `@floripa-dignidade/health-monitor` (`v1.4.0` sincronizada en `package.json` y
  `HEALTH_MONITOR_VERSION`, `private: true`, `type: "module"`, `sideEffects: false`,
  `exports: { ".": { "types": "./src/index.ts", "import": "./src/index.ts", "default": "./src/index.ts" } }`)
- **Tags Nx:** `scope:engines`, `type:logic`, `platform:isomorphic`
- **Verificación (`pnpm`):**
  - `pnpm exec nx typecheck @floripa-dignidade/health-monitor`
    (`tsc -p libs/engines/health-monitor/tsconfig.lib.json --noEmit`)
  - `pnpm exec nx lint @floripa-dignidade/health-monitor` (`@nx/eslint:lint`)
  - `pnpm exec nx build @floripa-dignidade/health-monitor` (`@nx/js:swc` $\rightarrow$
    `dist/libs/engines/health-monitor`)
  - `pnpm audit:workspace` · `pnpm weaver:build`
- **Estándares aplicables:** OEDP-V18.1 (Source-First / Clean Paths), ADR 0001 (Telemetría SRE), ADR
  0030 (`FOLDER_PER_LOCALE` con SSOT en `@floripa-dignidade/contracts`), ISO/IEC 11179, ISO/IEC
  25010 (Confiabilidad y Rendimiento).

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Ejecutar sondas de pulso vital (health checks) sobre servicios internos
  o externos del ecosistema bajo protección de timeout cancelable vía `AbortSignal`, medir latencia
  física, clasificar el estado ontológico (`UP`, `DEGRADED`, `DOWN`) y emitir una señal SRE única y
  localizada hacia `@floripa-dignidade/telemetry`.
- **Lo que SÍ hace:**
  - Valida el nombre técnico del servicio (`ServiceNameIdentifierSchema`, `2..100` caracteres), el
    callback (`THealthProbeAction`) y las opciones (`MonitorInfrastructureServiceOptionsSchema`),
    emitiendo advertencia SRE (`HEALTH_MONITOR_OPTIONS_FALLBACK`) ante opciones inválidas antes de
    aplicar valores por defecto.
  - Ejecuta la sonda protegida por `Promise.race` con `AbortController` / `AbortSignal`
    (`default 10_000 ms`, rango `500..60_000 ms`), cancelando recursos expirados.
  - Clasifica el estado con umbral configurable (`ClassifyInfrastructureHealth`: default `500 ms`,
    rango `50..30_000 ms`): `DOWN` (`504` timeout / `503` fallo), `DEGRADED` (`> umbral`), `UP`
    (`<= umbral`).
  - Emite una única señal telemétrica consolidada y localizada (`pt-BR`, `es-ES`, `en-US`) sin
    alertas críticas triplicadas (`INFO` para `UP`, `WARNING` para `DEGRADED`, `CRITICAL` único para
    `DOWN` con `httpStatusCodeNumeric` y `failureDiagnosticLiteral`).
- **Lo que NO hace:**
  - No conoce detalles concretos de Supabase, Resend ni PostgreSQL (recibe `THealthProbeAction` por
    inyección de dependencias).
  - No se acopla a `@floripa-dignidade/health-analysis-engine` ni a variables de entorno servidor.
  - No expone endpoints HTTP propios (`/api/health` aún no existe en `apps/floripa-dignidade`) ni
    posee pruebas espejo en `tests/`.

---

## 3. Convenciones e Invariantes Obligatorios

1. **Resiliencia y Cancelación Limpia (`ExecuteProbeWithTimeoutGuard`):** Todo fallo o vencimiento
   de timeout pasa `AbortSignal` al callback y retorna `IHealthProbeExecutionResult` congelado sin
   lanzar excepciones no controladas ni emitir señales redundantes.
2. **Emisión Única en `DOWN` (`EmitHealthProbeOutcomeTelemetry`):** Exactamente una señal SRE
   consolidada por ejecución (`UP` $\rightarrow$ `INFO`, `DEGRADED` $\rightarrow$ `WARNING`, `DOWN`
   $\rightarrow$ `CRITICAL` único).
3. **Validación Fail-Fast en Entrada (`MonitorInfrastructureService`):** Nombre de servicio inválido
   o callback no funcional reportan `ReportForensicException` y lanzan `ValidationException`.
4. **Inmutabilidad y Validación de Salida:** `InfrastructureCheckSchema` valida `.nonnegative()` y
   `.finite()` en `latencyInMilliseconds` y retorna `Object.freeze(...)`.
5. **Barril Nominal y Source-First (`OEDP-V18.1`):** `src/index.ts` exporta nominalmente esquemas,
   tipos de opciones (`THealthProbeAction`), clasificador y orquestador (cero `export *`);
   `tsconfig*.json` fija `composite: false`, `noEmit: true`, `declaration: false`,
   `"types": ["node"]`, `"lib": ["ES2022"]`, cero `"references"`, cero `outDir` y `tsc --noEmit` en
   `project.json`.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`17` archivos)

```text
libs/engines/health-monitor/
├── package.json | project.json | README.md | tsconfig.json | tsconfig.lib.json
└── src/
    ├── index.ts                                                # Master Barrel nominal (HEALTH_MONITOR_VERSION = '1.4.0')
    └── lib/
        ├── schemas/
        │   └── HealthStatus.schema.ts                          # HealthStatusSchema + InfrastructureCheckSchema (.nonnegative)
        ├── i18n/
        │   ├── schemas/HealthMonitor.i18n.schema.ts            # Contrato Zod (telemetry: 4 literales)
        │   └── {pt-BR, es-ES, en-US}/healthMonitor.json        # Silos FOLDER_PER_LOCALE (ADR 0030)
        └── logic/
            ├── MonitorInfrastructureService.ts                 # Orquestador público principal (<= 150 líneas)
            └── atomic/
                ├── schemas/MonitorInfrastructureService.schema.ts # Opciones + ServiceNameIdentifierSchema + THealthProbeAction
                ├── ResolveHealthMonitorDictionary.ts           # Cascada i18n pt/es/en -> pt-BR (con .trim())
                ├── ExecuteProbeWithTimeoutGuard.ts             # Promise.race + AbortSignal (<= 115 líneas)
                ├── ClassifyInfrastructureHealth.ts             # Función pura UP/DEGRADED/DOWN con umbral configurable
                └── EmitHealthProbeOutcomeTelemetry.ts          # Señal única consolidada INFO/WARNING/CRITICAL
```

### 4.2. Ficha Funcional por Aparato

- **`src/index.ts`:** Exportaciones nominales explícitas de `HEALTH_MONITOR_VERSION = '1.4.0'`,
  `HealthStatusSchema`, `InfrastructureCheckSchema`, `MonitorInfrastructureServiceOptionsSchema`,
  `ServiceNameIdentifierSchema`, constantes, tipos, `THealthProbeAction`,
  `MonitorInfrastructureService` y `ClassifyInfrastructureHealth`.
- **`MonitorInfrastructureService.ts`:** Valida opciones con alerta `WARNING` ante fallback, valida
  entrada, ejecuta `ExecuteProbeWithTimeoutGuard` (con `AbortSignal`), clasifica vía
  `ClassifyInfrastructureHealth`, valida `InfrastructureCheckSchema` y dispara
  `EmitHealthProbeOutcomeTelemetry`.
- **`ExecuteProbeWithTimeoutGuard.ts`:** Mide latencia con `performance.now()`, propaga
  `AbortSignal` al vencer el temporizador y retorna `httpStatusCodeNumeric` (`200 | 503 | 504`).

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** **Ola 4.5 (`@floripa-dignidade/health-monitor`) completada:**
  - Soporte de `AbortSignal` opcional en `THealthProbeAction` y `ExecuteProbeWithTimeoutGuard`.
  - Supresión de alertas críticas triplicadas en `DOWN` (señal consolidada única).
  - Eliminación de duplicación de `sanitizeServiceOperationSegment`.
  - Alerta SRE ante opciones inválidas y umbral configurable en `ClassifyInfrastructureHealth`.
  - Validación `.finite().nonnegative()` en `InfrastructureCheckSchema` y purga léxica en
    esquemas/átomos.
  - Exportaciones nominales explícitas en `src/index.ts` (`v1.4.0`), `package.json`, `project.json`
    (`--noEmit`), `tsconfig*.json` (_Source-First_ puro) y `README.md` bajo `OEDP-V18.1`.
- **`[PROYECTADO]`** Endpoint consumidor `/api/health` en `apps/floripa-dignidade` (`Ola 6.1`) y
  suite unitaria espejo en `tests/` (`Ola 6.3`).

---

## 6. Dependencias y Flujo de Datos

- **Consume:** `@floripa-dignidade/contracts`, `@floripa-dignidade/exceptions`,
  `@floripa-dignidade/telemetry`, `zod`, `@swc/helpers`.
- **Consumido por:** Registrado en `apps/floripa-dignidade/next.config.js` (`transpilePackages`),
  listo para `/api/health`.

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos en Ola 4.5

- **Falta de `AbortSignal` en sondas y triplicación de señales `CRITICAL`/`ERROR` en `DOWN`:**
  Resuelto en `ExecuteProbeWithTimeoutGuard.ts` y `EmitHealthProbeOutcomeTelemetry.ts`.
- **Duplicación interna de `sanitizeServiceOperationSegment`, descarte silencioso de opciones y
  umbral rígido en `ClassifyInfrastructureHealth`:** Resueltos.
- **Barril `export *`, falta de `.nonnegative()`, `tsconfig*.json`, `project.json`, `README.md` y
  deuda léxica:** Nivelados bajo `OEDP-V18.1`.
- **Nota sobre factoría i18n (`ResolveHealthMonitorDictionary.ts`):** Mantiene resolución local
  autocontenida (`56` líneas) con paridad exacta al patrón de `health-analysis` para evitar acoplar
  este monitor SRE al motor de IA y sus dependencias de entorno.

### Mejoras Pendientes (Olas Posteriores)

1. **Endpoint `/api/health` (`Ola 6.1`) y pruebas espejo (`Ola 6.3`):**
   - _Propuesta gradual:_ Agregar pruebas unitarias para timeout con `AbortSignal`, `DEGRADED` con
     umbral personalizado y señal `CRITICAL` única en `tests/src/lib/engines/health-monitor/`.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\engines\health-monitor
```
