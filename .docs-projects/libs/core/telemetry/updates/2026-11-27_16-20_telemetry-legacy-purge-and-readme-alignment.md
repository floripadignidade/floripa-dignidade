# UPDATE 2026-11-27 16:20 — Ola 2.1 (`libs/core/telemetry`): Cierre 18/18 — Purga Física `*Sovereign*` y Nivelación de `README.md`

- **Contexto:** Decimoctavo y último aparato serial de la Ola 2.1 sobre
  `@floripa-dignidade/telemetry`. Verificado en Nivel 1 que `src/index.ts`, `LogTransportDriver.ts`
  y los lectores/escritores locales ya no referencian los símbolos `*Sovereign*`.
- **Cambios consolidados:**
  - Habilitada la eliminación física de `ClearSovereignTelemetryVaultAction.ts`,
    `internal/SovereignStorageConfiguration.ts` e `internal/RegisterSovereignLastBreathSensor.ts`
    (`0` consumidores internos).
  - Reescrito `libs/core/telemetry/README.md` bajo `OEDP-V18.1` / ISO/IEC 11179: cerrado el bloque
    `mermaid`, corregida la arquitectura real (Worker puro de hashing `PERFORM_FORENSIC_HASH`,
    cifrado `HKDF-SHA256` servidor-only, `/api/telemetry/ingest` y
    `ClearPrimaryTelemetryVaultAction`), eliminadas metáforas y sobreingeniería especulativa del
    roadmap.
  - Actualizada `.docs-projects/libs/core/telemetry/CONTEXT-telemetry.md` cerrando la Ola 2.1 al
    `18/18`.
- **Siguiente paso:** Iniciar el **Paquete 2 de la Ola 2 (`@floripa-dignidade/exceptions`)**
  auditando sus `15` archivos fuente y `GlobalBaseException.spec.ts`.
