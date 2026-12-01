# UPDATE 2026-11-20 — Línea Base Inicial (`libs/modules/territorial-engine`)

- **Contexto:** Auditoría conceptual completa de `@floripa-dignidade/territorial-engine` (`20`
  archivos) + verificación del stub vacío `libs/engines/territorial`.
- **Capacidades registradas:** `SyncFlorianopolisTerritorialData` (IBGE municipio `4205407`),
  `FetchIbgeDistricts`, `ProcessTerritorialBatch` (_Process-or-Skip_), `SanitizeTerritoryName`,
  `MapIbgeToTerritorialEntity`, `AssembleTerritorialEntity`, `PersistTerritorialEntitiesToCloud` e
  i18n trilingüe.
- **Hallazgos críticos:**
  1. `ExecuteTerritorialUpsertAction` apunta a la tabla `territorial_master_data`, inexistente en
     `database/` (tabla real: `territorial_sectors`), sin parámetro `?on_conflict`.
  2. Persiste el directorio stub vacío `libs/engines/territorial` (`0` archivos) como remanente
     paralelo.
  3. Uso de `@deprecated ValidateEnvironmentAduana()` dentro de un paquete marcado
     `platform:isomorphic`; falta `README.md` y desfase de versión (`1.1.0` vs `1.2.1`).
- **Siguiente paso:** Alinear `MapTerritoryToCloudLedger` y `ExecuteTerritorialUpsertAction` contra
  las columnas reales de `territorial_sectors` en `database/00_migration_master_schema.sql` y purgar
  `libs/engines/territorial`.
