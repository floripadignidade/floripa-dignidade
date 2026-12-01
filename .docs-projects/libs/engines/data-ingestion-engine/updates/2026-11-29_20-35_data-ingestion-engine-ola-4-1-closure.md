# UPDATE 2026-11-29 20:35 — Ola 4.1 (`libs/engines/data-ingestion-engine`): Cierre Integral

- **Contexto:** Nivelación completa de `@floripa-dignidade/data-ingestion-engine` contra
  `PublicExpenditure.schema.ts` y `observatorio/gastos-publicos/page.tsx`.
- **Cambios consolidados:**
  - `SyncMunicipalityExpenditure.schema.ts`: `.readonly()` en `periodRange`, `.trim()` y
    `.describe()` completos.
  - `FetchRemoteFiscalRecordsAction.ts`: cabecera `'X-Floripa-Correlation-ID'`,
    `ResolveCorrelationIdentifier`, extracción atómica de helpers (`<= 150` líneas), `.parse()` y
    `Object.freeze`.
  - `GetCertifiedBaselineFiscalRecords.ts` y `ParseAndCertifyFiscalRecords.ts`: eliminados casteos
    `as` mediante `.parse()`, incorporado `ResolveCorrelationIdentifier` y sellado `Object.freeze`.
  - `SyncMunicipalityExpenditure.ts` y `src/index.ts`: `ResolveCorrelationIdentifier`, `.parse()`,
    `Object.freeze`, preservación de `GlobalBaseException`, orden alfabético y purga de comentarios
    heredados (`SANEADO Zenith`, `Enjambre`).
  - `package.json`, `project.json`, `tsconfig.json`, `tsconfig.lib.json` y `README.md`: retiradas
    dependencias sin uso/cruce ilegal (`territorial-engine`, `environment-validator`), alineación
    _Source-First_ pura (`--noEmit` sin `dist/out-tsc/`) y documentación `OEDP-V18.1`.
  - Actualizada `CONTEXT-data-ingestion-engine.md`.
- **Siguiente paso:** Iniciar **Ola 4.2 (`@floripa-dignidade/financial-ingestion-engine`)**.
