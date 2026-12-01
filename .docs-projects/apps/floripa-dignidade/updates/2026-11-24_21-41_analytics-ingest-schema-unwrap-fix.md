# UPDATE 2026-11-24 21:41 — Reparación `TS2339` en `AnalyticsEventIngestRequest.schema.ts` (`apps/floripa-dignidade`)

- **Contexto:** Al ejecutar `nx typecheck @floripa-dignidade/floripa-dignidade`, TypeScript `5.9`
  reportó `error TS2339: Property 'innerType' does not exist on type 'ZodReadonly<...>'` en
  `AnalyticsEventIngestRequest.schema.ts(57,71)`.
- **Cambios consolidados:**
  - Sustituido `AnalyticsEventSchema.innerType` por el método canónico de desempaquetado
    `AnalyticsEventSchema.unwrap()`.
  - Purgadas metáforas heredadas (`Aduana de ADN`, `Flujo Sanguíneo`) en los comentarios TSDoc del
    archivo.
- **Verificación:** `pnpm exec nx typecheck @floripa-dignidade/floripa-dignidade` ejecutado para
  confirmar resolución del bloqueo.
