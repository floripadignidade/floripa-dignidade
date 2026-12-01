# UPDATE 2026-11-27 20:48 — Ola 2.4 (`libs/core/analytics`): `Blob` JSON en `TransmitAnalyticsBeacon.ts` y Verificación de Despacho en `captureAnalyticsEvent.ts`

- **Contexto:** Segundo aparato serial de la Ola 2.4 (`@floripa-dignidade/analytics`).
  `CaptureAnalyticsEvent` ignoraba el retorno `boolean` de `TransmitAnalyticsBeacon` (emitiendo
  siempre `DISPATCHED`) y conservaba `"soberano"`/`"ADUANA DE ADN"`, mientras
  `TransmitAnalyticsBeacon` enviaba `string` crudo en `sendBeacon` (`text/plain`).
- **Cambios consolidados:**
  - Actualizado `TransmitAnalyticsBeacon.ts` para enviar `Blob` con tipo `application/json` en
    `navigator.sendBeacon` (respaldo `string`), proteger `AbortSignal.timeout(5000)` y atomizar el
    flujo (`complexity <= 3` por función).
  - Actualizado `captureAnalyticsEvent.ts` para evaluar el retorno `boolean` de
    `TransmitAnalyticsBeacon` (emitiendo `stageLiteral: 'FAILED'` si retorna `false`), aceptar
    `correlationIdentifierFallback?: string` vía `ResolveCorrelationIdentifier` y purgar metáforas.
  - Actualizada `.docs-projects/libs/core/analytics/CONTEXT-analytics.md` (§2, §3, §4.1, §4.2.D,
    §4.2.F, §5, §6 y §7).
- **Siguiente paso:** Auditar e intervenir `AnalyticsEvent.schema.ts` y `AnalyticsI18n.schema.ts`
  (cota `.finite().nonnegative()`, `.readonly()` en subobjetos i18n, preservando compatibilidad con
  `AnalyticsEventSchema.unwrap()` en `/api/analytics/events`) como Aparato 3 de la Ola 2.4.
