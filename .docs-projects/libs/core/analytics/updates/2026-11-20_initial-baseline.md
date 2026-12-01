# UPDATE 2026-11-20 — Línea Base Inicial (`libs/core/analytics`)

- **Contexto:** Primera auditoría conceptual y extracción de memoria del búnker
  `@floripa-dignidade/analytics` (`v1.3.1`).
- **Aparatos y contratos registrados:**
  - `AnalyticsEventSchema` (`UserIdentifierSchema` + 6 eventos estándar + `capturedAtMilliseconds`).
  - `AnalyticsI18nSchema` con paridad verificada en `pt-BR`, `es-ES` y `en-US`.
  - Pipeline no bloqueante `CaptureAnalyticsEvent` -> `ScheduleBackgroundIdleTask` ->
    `TransmitAnalyticsBeacon` -> `EmitAnalyticsSignal`.
- **Riesgos y desalineamientos identificados:**
  1. Ruta destino `/api/analytics/events` ausente en `apps/floripa-dignidade/src/app/api/`.
  2. `CaptureAnalyticsEvent` ignora el `boolean` devuelto por `TransmitAnalyticsBeacon`.
  3. `userIdentifier` se transmite sin pseudonimización pese a la directiva de `README.md`.
  4. Carpetas `src/lib/codes/` y `src/lib/mappers/` vacías; discordancia menor de tags (`type:data`
     en `README.md` vs `type:logic` en `package.json`/`project.json`).
- **Siguiente paso:** Mantener sincronizado `CONTEXT-analytics.md` cuando se implemente el endpoint
  `/api/analytics/events` o la capa de anonimización en `mappers/`.
