# CONTEXT-territorial-engine — Módulo de Inteligencia Territorial IBGE (`libs/modules/territorial-engine`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `libs/modules/territorial-engine`
- **Archivo conceptual:**
  `.docs-projects/libs/modules/territorial-engine/CONTEXT-territorial-engine.md`
- **Paquete:** `@floripa-dignidade/territorial-engine` (`v1.2.1` sincronizada en `package.json` y
  `TERRITORIAL_ENGINE_VERSION`, `private: true`, `type: "module"`, `sideEffects: false`,
  `exports: { ".": { "types": "./src/index.ts", "import": "./src/index.ts", "default": "./src/index.ts" } }`)
- **Tags Nx:** `scope:modules`, `type:logic`, `platform:isomorphic`
- **Verificación (`pnpm`):**
  - `pnpm exec nx run-many -t lint typecheck build --projects=@floripa-dignidade/territorial-engine --parallel=1`
  - `pnpm test:unit` (suite espejo en
    `tests/src/lib/modules/territorial-engine/TerritorialEngineModule.spec.ts`)
  - `pnpm audit:workspace` · `pnpm weaver:build`
- **Estándares aplicables:** OEDP-V18.1 (Source-First / Clean Paths), FD-DOM-03
  (`03_inteligencia_territorial_y_registro_ciudadano.md`), ADR 0030 (`i18n/` trilingüe), ISO/IEC
  11179, ISO/IEC 25010 (Resiliencia _Process-or-Skip_), ISO/IEC 27001.

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Adquirir el catálogo oficial de distritos de Florianópolis (código IBGE
  `4205407`) desde la API de Localidades del IBGE, normalizar toponimias NFD ASCII, validar
  entidades inmutables alineadas con `@floripa-dignidade/contracts` y persistirlas de forma
  idempotente en `public.territorial_master_data`.
- **Lo que SÍ hace:**
  - Reutiliza `TerritorialTechnicalIdentifierSchema` de `@floripa-dignidade/contracts` acotado a
    `VARCHAR(32)` (`BoundedTerritorialTechnicalIdentifierSchema`) y `officialTerritoryNameLiteral`
    acotado a `VARCHAR(160)` con marca `lastSynchronizationTimestampISO`.
  - Consulta la API del IBGE (`FetchIbgeDistricts`, `15_000 ms`) traduciendo códigos HTTP y timeouts
    a `GlobalBaseException` mediante `MapHttpErrorToException`.
  - Normaliza toponimias eliminando diacríticos y protegiendo entradas vacías o solo espacios hacia
    `'TERRITORIO_DESCONOCIDO'` (`SanitizeTerritoryName`).
  - Procesa lotes con estrategia _Process-or-Skip_ (`ProcessTerritorialBatch` sin casteos `as`)
    aislando distritos corruptos sin abortar el lote completo.
  - Persiste mediante `PersistTerritorialEntitiesToCloud` (`ValidateEnvironmentContract`)
    $\rightarrow$ `MapTerritoryToCloudLedger` $\rightarrow$ `ExecuteTerritorialUpsertAction`
    (`?on_conflict=ibge_id`, `Prefer: return=minimal, resolution=merge-duplicates`,
    `X-Floripa-Correlation-ID`, `10_000 ms`).
  - Resuelve diccionarios localizados (`ResolveTerritorialDictionary` en `pt-BR`, `es-ES`, `en-US`)
    y preserva `GlobalBaseException` en `SyncFlorianopolisTerritorialData` sin doble reporte
    forense.
- **Lo que NO hace:**
  - No sincroniza todavía otros municipios fuera de `4205407`, malla censitaria ni códigos `CEP`.
  - No realiza cálculos bayesianos ni UI cartográfica (`impact-analytics-engine`).

---

## 3. Convenciones e Invariantes Obligatorios

1. **Upsert Idempotente PostgREST (`database/02_`):** `ExecuteTerritorialUpsertAction` envía
   obligatoriamente `?on_conflict=ibge_id` y `Prefer: return=minimal, resolution=merge-duplicates`.
2. **Reutilización SSOT (`@floripa-dignidade/contracts`):** `TerritorialTechnicalIdentifierSchema`
   proviene de `contracts` y se acota a `32` caracteres para paridad exacta con PostgreSQL.
3. **Preservación de Excepciones:** `SyncFlorianopolisTerritorialData`,
   `MapIbgeToTerritorialEntity`, `FetchIbgeDistricts` y `PersistTerritorialEntitiesToCloud`
   preservan `GlobalBaseException` sin re-envolver ni duplicar `ReportForensicException`.
4. **Source-First Puro (`OEDP-V18.1`):** Todos los archivos respetan `<= 150` líneas,
   `complexity <= 10`, exportaciones nominales en `src/index.ts`, `--noEmit` en `project.json` y
   cero `"references"` / `"outDir"` en `tsconfig*.json`.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`22` archivos)

```text
libs/modules/territorial-engine/
├── package.json | project.json | README.md | tsconfig.json | tsconfig.lib.json
└── src/
    ├── index.ts                                              # Master Barrel nominal (TERRITORIAL_ENGINE_VERSION = '1.2.1')
    └── lib/
        ├── schemas/
        │   ├── IbgeTerritorialProtocols.schema.ts            # IbgeDistrictRawResponseSchema + Collection (.readonly())
        │   └── TerritorialEntity.schema.ts                   # SSOT Branded ID (<=32) + Entity (lastSynchronizationTimestampISO)
        ├── i18n/
        │   ├── TerritorialEngineI18n.schema.ts               # Contrato Zod (.readonly() integral)
        │   ├── ResolveTerritorialDictionary.ts               # Resolvedor trilingüe validado (ADR 0030)
        │   └── {pt-BR, es-ES, en-US}.json                    # Silos planos LEGACY_FLAT_FILE
        └── logic/
            ├── SyncFlorianopolisTerritorialData.ts           # Orquestador maestro (<= 145 líneas, preserva GlobalBaseException)
            └── atomic/
                ├── AssembleTerritorialEntity.ts              # Valida parámetros <=32/160 y sella ITerritorialEntity
                ├── ExecuteTerritorialUpsertAction.ts         # POST ?on_conflict=ibge_id timeout 10s + correlación
                ├── FetchIbgeDistricts.ts                     # GET API IBGE timeout 15s + MapHttpErrorToException
                ├── MapIbgeToTerritorialEntity.ts             # Valida IBGE + Sanitize + Assemble + i18n
                ├── MapTerritoryToCloudLedger.ts              # Mapper congelado a columnas territorial_master_data
                ├── PersistTerritorialEntitiesToCloud.ts      # ValidateEnvironmentContract + upsert
                ├── ProcessTerritorialBatch.ts                # Loop Process-or-Skip sin casteos as
                └── SanitizeTerritoryName.ts                  # NFD ASCII uppercase + guarda de espacios
```

### 4.2. Ficha Funcional Consolidada (`Ola 5.5`)

- **Contratos e i18n:** `TerritorialEntity.schema.ts` reutiliza
  `TerritorialTechnicalIdentifierSchema` de `@floripa-dignidade/contracts`, incorpora cotas
  `32`/`160` y `lastSynchronizationTimestampISO`; `ResolveTerritorialDictionary.ts` provee mensajes
  localizados validados.
- **Lógica y Red:** `SyncFlorianopolisTerritorialData` coordina `FetchIbgeDistricts` (`15s`),
  `ProcessTerritorialBatch` y `PersistTerritorialEntitiesToCloud` (`ValidateEnvironmentContract`
  $\rightarrow$ `ExecuteTerritorialUpsertAction` con `?on_conflict=ibge_id`).

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** **Ola 5.5 (`@floripa-dignidade/territorial-engine`) completada:**
  - Upsert idempotente `?on_conflict=ibge_id` en `ExecuteTerritorialUpsertAction.ts`.
  - Migración `ValidateEnvironmentAduana()` $\rightarrow$ `ValidateEnvironmentContract()`.
  - Preservación de `GlobalBaseException` (sin doble `ReportForensicException`) y traducción HTTP
    con `MapHttpErrorToException`.
  - Reutilización de `TerritorialTechnicalIdentifierSchema` desde `@floripa-dignidade/contracts`,
    cotas SQL `32`/`160` y purga de `lastSovereignSyncTimestampISO` $\rightarrow$
    `lastSynchronizationTimestampISO`.
  - Resolución localizada vía `ResolveTerritorialDictionary`, guarda de espacios en
    `SanitizeTerritoryName`, eliminación de casteo `as` en `ProcessTerritorialBatch`, atomización
    `<= 150` líneas en todos los archivos, `README.md`, _Source-First_ puro, retiro de
    `libs/engines/territorial/` y suite espejo
    `tests/src/lib/modules/territorial-engine/TerritorialEngineModule.spec.ts`.
- **`[PROYECTADO]`** Parametrización multi-municipio, malla censitaria IBGE, validación CEP y
  migración de `i18n/` a `FOLDER_PER_LOCALE`.

---

## 6. Dependencias y Flujo de Datos

- **Consume:** `@floripa-dignidade/contracts`, `@floripa-dignidade/environment-validator`,
  `@floripa-dignidade/exceptions`, `@floripa-dignidade/telemetry`, `zod`, `@swc/helpers`.
- **Persistencia destino:** `public.territorial_master_data`
  (`database/02_ecosystem_operational_ledgers.sql`).
- **Verificado por:** `tests/src/lib/modules/territorial-engine/TerritorialEngineModule.spec.ts`.

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos en Ola 5.5

- **Upsert sin `?on_conflict=ibge_id`, uso de `ValidateEnvironmentAduana` y doble
  `ReportForensicException`:** Resueltos al `100%`.
- **Duplicación de `TerritorialTechnicalIdentifierSchema`, cotas SQL (`32`/`160`),
  `lastSovereignSyncTimestampISO` y clave ajena `'IDENTITY.ERRORS.*'`:** Resueltos.
- **Espacios en `SanitizeTerritoryName`, `as` en `ProcessTerritorialBatch`, `> 150` líneas,
  `README.md` ausente, `package.json`/`project.json`/`tsconfig*.json` y ausencia de suite espejo en
  `tests/`:** Nivelados bajo `OEDP-V18.1`.

### Mejoras Pendientes (Olas Posteriores)

1. **Etiqueta `platform:isomorphic` vs secrets servidor (`PersistTerritorialEntitiesToCloud`) y
   formato `FOLDER_PER_LOCALE`:** Re-etiquetar a `platform:node` o separar `./server` al conectar
   consumidores en `apps/floripa-dignidade` (`Ola 6.1`) y migrar `i18n/` a `FOLDER_PER_LOCALE`.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\modules\territorial-engine
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\tests\src\lib\modules\territorial-engine\TerritorialEngineModule.spec.ts
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\database\02_ecosystem_operational_ledgers.sql
```
