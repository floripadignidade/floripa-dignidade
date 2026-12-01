# UPDATE 2026-11-27 20:43 — Ola 2.4 (`libs/core/analytics`): Validación `.parse()` y Purga Léxica en `EmitAnalyticsSignal.ts`

- **Contexto:** Primer aparato serial de la Ola 2.4 (`@floripa-dignidade/analytics`).
  `EmitAnalyticsSignal.ts` aplicaba casteos `as ModuleIdentifier` / `as OperationCode` sobre el
  catálogo de señales y conservaba la metáfora `"Neural Sentinel"` en TSDoc.
- **Cambios consolidados:**
  - Reemplazados casteos `as` por `ModuleIdentifierSchema.parse` y `OperationCodeSchema.parse`,
    congelando cada entrada de `SIGNAL_CATALOG_MAPPING` con `Object.freeze(...)`.
  - Purgada la metáfora `"Neural Sentinel"` en `EmitAnalyticsSignal.ts` bajo `OEDP-V18.1` e
    ISO/IEC 11179.
  - Verificada la paridad con el gateway `/api/analytics/events` (donde
    `SanitizeAnalyticsEventMetadata.ts` ejecuta la anonimización `SHA-256` de `userIdentifier` y
    `ExtractAnalyticsEventPayload.ts` usa `AnalyticsEventSchema.unwrap()`).
  - Actualizada `.docs-projects/libs/core/analytics/CONTEXT-analytics.md` (§2, §3, §4.1, §4.2.G, §5
    y §7).
- **Siguiente paso:** Intervenir `TransmitAnalyticsBeacon.ts` y `captureAnalyticsEvent.ts` para
  evaluar el retorno `boolean` de transmisión, soportar `Blob` `application/json` en `sendBeacon` y
  purgar metáforas (Aparato 2 de Ola 2.4).
