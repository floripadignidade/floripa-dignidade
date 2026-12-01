# UPDATE 2026-11-24 — Reconciliación Fase 6.1 (`libs/engines/data-ingestion-engine`)

- **Contexto:** Reconciliación integral de
  `.docs-projects/libs/engines/data-ingestion-engine/CONTEXT-data-ingestion-engine.md` contra los
  `10` archivos reales del workspace, su consumidor en `observatorio/gastos-publicos/page.tsx` y
  `.docs/02-especificaciones-de-dominio/02_periodico_transparencia_secretarias_y_carrusel_hero.md`
  (Fase 6.1 de `TODO-DOCS.md`).
- **Cambios consolidados:**
  - Reemplazado íntegramente el inventario ficticio de `2026-11-20` (`ExecuteExternalPortalScrape`,
    `ParseMunicipalCsvPayload`, `i18n/`) por la arquitectura real verificada
    (`SyncMunicipalityExpenditure`, `FetchRemoteFiscalRecordsAction`,
    `GetCertifiedBaselineFiscalRecords`, `ParseAndCertifyFiscalRecords`,
    `SyncMunicipalityExpenditure.schema.ts`).
  - Estandarizada la ficha bajo las `8` secciones canónicas incluyendo árbol lógico y estado real
    (`[IMPLEMENTADO]`, `[PARCIAL]`, `[PROYECTADO]`).
  - Registradas las brechas reales detectadas: dependencias no usadas en `package.json` (incluida
    `@floripa-dignidade/territorial-engine` de `scope:modules`), cabecera
    `X-Correlation-Identifier`, endpoint hardcoded a Florianópolis, falta de `README.md` y deuda
    `Zenith` en TSDoc.
  - Actualizada la Sección 8 al protocolo `FD-GRANULAR-SNAPSHOT-PROTOCOL-02`.
