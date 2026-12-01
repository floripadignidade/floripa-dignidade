---

### B. Actualización de Memoria: `.docs-projects/libs/modules/messaging-engine/updates/2026-11-30_13-56_messaging-engine-queries-and-presence-refactoring.md`

```markdown
# UPDATE 2026-11-30 13:56 — Ola 5.3 (`libs/modules/messaging-engine`): Cierre y Nivelación Integral

- **Contexto:** Nivelación completa de `@floripa-dignidade/messaging-engine` (v1.8.0) bajo el
  estándar OEDP-V18.1.
- **Cambios consolidados:**
  - `src/lib/logic/queries/`: Saneamiento de `FetchLedgerCount.ts`, `FetchMessagingLedgerData.ts`,
    `GetUnifiedCitizenInbox.ts` y `GetUnreadNotificationsCount.ts` con timeouts SRE explícitos
    (`AbortSignal.timeout(8000)`), cabeceras `X-Floripa-Correlation-ID` y migración a
    `ValidateEnvironmentContract`. Supresión del doble reporte forense sobre `GlobalBaseException`.
  - `src/lib/logic/hooks/usePresenceTransmissionConnector.ts`: Migrado canónicamente a
    `IGlobalInfrastructureStore` y `CalculatePresenceStateSignature`.
  - `src/index.ts`: Reemplazados los wildcards `export *` por exportaciones nominales explícitas
    organizadas por dominios, sincronizada la versión a `1.8.0` y expuesto
    `usePresenceTransmissionConnector`.
  - `README.md`: Reescrito bajo prosa técnica ISO/IEC 11179 con diagrama Mermaid y eliminación de
    terminología informal heredada.
- **Estado de Cierre:** Módulo compilable en modo _Source-First_ con paridad en sus 5 ledgers
  operacionales de Supabase.
```
