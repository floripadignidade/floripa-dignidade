# Actualización Incremental: Restitución de `FetchCmsTelemetryLogs.ts` (`apps/content-manager-system`)

**Fecha:** `2026-12-03 16-55` (`America/Sao_Paulo`)  
**Alcance:** `apps/content-manager-system/src/infrastructure/telemetry/FetchCmsTelemetryLogs.ts`

---

## Resumen de Cambios Aplicados

1. Creado `FetchCmsTelemetryLogs.ts` sobre `FetchCmsTelemetryLogsHelpers.ts` y
   `CmsTelemetryViewer.schema.ts`, resolviendo los errores `TS2307` en `src/app/(app)/page.tsx` y
   `src/app/api/sre/telemetry/route.ts`.
2. Incorporados timeout SRE (`8_000 ms`), cabecera `X-Floripa-Correlation-ID`, validación
   `CmsTelemetryQueryParametersSchema`, reporte forense único y contingencia segura
   (`buildDegradedTelemetryPageSnapshot`).
