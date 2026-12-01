# UPDATE 2026-11-30 15:20 — Ola 5.5 (`libs/modules/territorial-engine`): Cierre Integral

- **Contexto:** Nivelación integral de `@floripa-dignidade/territorial-engine` (`v1.2.1`) bajo
  `OEDP-V18.1`, alineada con `@floripa-dignidade/contracts` y
  `database/02_ecosystem_operational_ledgers.sql` (`public.territorial_master_data`).
- **Cambios consolidados:**
  - `TerritorialEntity.schema.ts` & `package.json`: Reutilizado
    `TerritorialTechnicalIdentifierSchema` desde `@floripa-dignidade/contracts` (acotado a
    `VARCHAR(32)`), alineada longitud `160` en `officialTerritoryNameLiteral`, purgado
    `lastSovereignSyncTimestampISO` $\rightarrow$ `lastSynchronizationTimestampISO` y declarada
    dependencia en `package.json` (`v1.2.1`).
  - `ExecuteTerritorialUpsertAction.ts` & `PersistTerritorialEntitiesToCloud.ts`: Incorporado
    `?on_conflict=ibge_id`, `Prefer: return=minimal, resolution=merge-duplicates`,
    `X-Floripa-Correlation-ID` y migrado `ValidateEnvironmentAduana()` $\rightarrow$
    `ValidateEnvironmentContract()`.
  - `SyncFlorianopolisTerritorialData.ts`, `FetchIbgeDistricts.ts` &
    `MapIbgeToTerritorialEntity.ts`: Preservación de `GlobalBaseException` sin doble reporte
    forense, traducción HTTP/timeouts vía `MapHttpErrorToException`, uso de
    `ResolveTerritorialDictionary` y atomización `<= 150` líneas en todo el paquete.
  - `SanitizeTerritoryName.ts`, `ProcessTerritorialBatch.ts`, `MapTerritoryToCloudLedger.ts`,
    `AssembleTerritorialEntity.ts`, `IbgeTerritorialProtocols.schema.ts`, `src/index.ts`,
    `project.json` (`--noEmit`), `tsconfig*.json` (_Source-First_ puro), `README.md`, retiro de
    `libs/engines/territorial/`, `tests/package.json` y suite espejo
    `tests/src/lib/modules/territorial-engine/TerritorialEngineModule.spec.ts`.
- **Siguiente paso:** Ejecutar verificación terminal de `5.3`/`5.4`/`5.5`, retirar
  `libs/engines/territorial/` y avanzar a **Ola 5.6 (`@floripa-dignidade/newsletter`)**.
