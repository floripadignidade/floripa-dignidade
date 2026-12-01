# UPDATE 2026-11-24 22:50 — Nivelación de Build: Constante `MAXIMUM_RAW_ANALYTICS_BODY_BYTES_QUANTITY` en `AnalyticsEventIngestRequest.schema.ts`

- **Contexto:**
  `apps/floripa-dignidade/src/app/api/analytics/events/logic/ExtractAnalyticsEventPayload.ts(30,3)`
  fallaba con `TS2305` al importar `MAXIMUM_RAW_ANALYTICS_BODY_BYTES_QUANTITY`, mientras
  `AnalyticsEventIngestRequest.schema.ts` exportaba únicamente `MAXIMUM_PAYLOAD_BYTES_QUANTITY` y
  presentaba diferencias de formato Prettier.
- **Cambios consolidados:**
  - Exportado `MAXIMUM_RAW_ANALYTICS_BODY_BYTES_QUANTITY = 16_384` y mantenido
    `MAXIMUM_PAYLOAD_BYTES_QUANTITY` como alias nominal en `AnalyticsEventIngestRequest.schema.ts`.
  - Aplicado formato Prettier limpio y actualizada
    `.docs-projects/apps/floripa-dignidade/CONTEXT-floripa-dignidade.md` (§4.2.B, §5 y §7).
- **Siguiente paso:** Exportar `ResetTelemetryTransportStateAction` en
  `libs/core/telemetry/src/index.ts` (Turno 7) y eliminar la importación dinámica en
  `tests/src/lib/core/telemetry/LogTransportDriver.spec.ts` (Turno 8).
