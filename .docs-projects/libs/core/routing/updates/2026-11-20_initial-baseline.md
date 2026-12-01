# UPDATE 2026-11-20 — Línea Base Inicial (`libs/core/routing`)

- **Contexto:** Auditoría conceptual completa de `@floripa-dignidade/routing` (`v1.1.2`, 24
  archivos).
- **Aparatos y contratos registrados:**
  - `GlobalRequestOrchestrator` + `SWARM_SENSORS_PIPELINE` (`FilterAutomatedInterference` ->
    `ApplyLinguisticRedirection`).
  - Motor RFC 9110 / BCP 47 (`ParseAcceptLanguageHeader` -> `ResolveSupportedLocaleFromRegistry` ->
    `DetermineDeviceLocale`) conectado al SSOT `SUPPORTED_LOCALES_REGISTRY` (ADR 0030).
  - `DetectAutomatedUserAgent`, `ValidateRouteAuthority` (`ROUTE_PROTECTION_MANIFESTO`) y
    `ValidateLinguisticContract`.
- **Hallazgos y deuda técnica detectada:**
  1. Falta límite de segmento `(?:\/|$)` en `CalculateRouteRedirection` y `ValidateRouteAuthority`.
  2. `ValidateRouteAuthority` evalúa igualdad exacta + 3 roles bypass hardcodeados en lugar de
     jerarquía ordinal RBAC, y no está integrado en `SWARM_SENSORS_PIPELINE`.
  3. `GlobalRequestOrchestrator` no consume `IRoutingConfiguration` y duplica emisión telemétrica
     (`ReportForensicException` + `EmitTelemetrySignal`) en su bloque `catch`.
  4. `RoutingContextSchema` define propiedades aún no utilizadas en el pipeline y carece de
     diccionario `src/lib/i18n/` propio.
- **Siguiente paso:** Mantener sincronizado al auditar `apps/floripa-dignidade`
  (`middleware.ts`/`proxy.ts`) para verificar cómo se invoca `GlobalRequestOrchestrator` y el
  `matcher`.
