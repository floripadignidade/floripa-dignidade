# `@floripa-dignidade/health-monitor` (`v1.4.0`)

**Estándar:** `OEDP-V18.1` (`Source-First` / `Clean Paths` / `ADR 0001` / `ADR 0030`)  
**Clasificación Nx:** `scope:engines` · `type:logic` · `platform:isomorphic`  
**Normas Aplicadas:** ISO/IEC 11179, ISO/IEC 25010, BCP 47 (RFC 5646)

---

## 1. Propósito y Alcance

Motor agnóstico de verificación de pulso vital e infraestructura del ecosistema **Floripa
Dignidade**. Ejecuta sondas inyectadas (`THealthProbeAction`) bajo límite estricto de tiempo con
cancelación vía `AbortSignal`, clasifica el estado ontológico (`UP`, `DEGRADED`, `DOWN`), valida la
salida contra `InfrastructureCheckSchema` y emite una única señal SRE consolidada y localizada.

## 2. Flujo de Ejecución

```mermaid
flowchart LR
  Input["Servicio + THealthProbeAction + Opciones"] --> Validate["ServiceNameIdentifierSchema & Options"]
  Validate --> Guard["ExecuteProbeWithTimeoutGuard (Promise.race + AbortSignal)"]
  Guard --> Classify["ClassifyInfrastructureHealth (UP | DEGRADED | DOWN)"]
  Classify --> Check["InfrastructureCheckSchema.parse + Object.freeze"]
  Check --> Telemetry["EmitHealthProbeOutcomeTelemetry (1 señal consolidada)"]
```

## 3. Superficie Pública (`src/index.ts`)

- **Orquestador y Clasificador:** `MonitorInfrastructureService`, `ClassifyInfrastructureHealth`.
- **Contratos y Opciones:** `HealthStatusSchema`, `InfrastructureCheckSchema`,
  `MonitorInfrastructureServiceOptionsSchema`, `ServiceNameIdentifierSchema`,
  `DEFAULT_PROBE_TIMEOUT_IN_MILLISECONDS_QUANTITY`,
  `DEFAULT_DEGRADED_LATENCY_THRESHOLD_IN_MILLISECONDS_QUANTITY`, `HealthStatus`,
  `IInfrastructureCheck`, `IMonitorInfrastructureServiceOptions`,
  `IMonitorInfrastructureServiceOptionsInput`, `THealthProbeAction`.

## 4. Verificación Terminal (`pnpm`)

```bash
pnpm exec nx run-many -t lint typecheck build --projects=@floripa-dignidade/health-monitor --parallel=1
pnpm weaver:build
pnpm format:check
```
