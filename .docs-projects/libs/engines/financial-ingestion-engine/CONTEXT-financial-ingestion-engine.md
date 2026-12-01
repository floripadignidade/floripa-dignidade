# CONTEXT-financial-ingestion-engine — Motor de Ingesta Presupuestaria XLSX (`libs/engines/financial-ingestion-engine`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `libs/engines/financial-ingestion-engine`
- **Archivo conceptual:**
  `.docs-projects/libs/engines/financial-ingestion-engine/CONTEXT-financial-ingestion-engine.md`
- **Paquete:** `@floripa-dignidade/financial-ingestion-engine` (`v1.2.0` sincronizada en
  `package.json` y `MODULE_FINANCIAL_INGESTION_ENGINE_VERSION`, `private: true`, `type: "module"`,
  `sideEffects: false`, `exports: { ".": "./src/index.ts" }`)
- **Tags Nx:** `scope:engines`, `type:logic`, `platform:node`
- **Verificación (`pnpm`):**
  - `pnpm exec nx typecheck @floripa-dignidade/financial-ingestion-engine`
    (`tsc -p libs/engines/financial-ingestion-engine/tsconfig.lib.json --noEmit`)
  - `pnpm exec nx lint @floripa-dignidade/financial-ingestion-engine` (`@nx/eslint:lint`)
  - `pnpm exec nx build @floripa-dignidade/financial-ingestion-engine` (`@nx/js:swc` $\rightarrow$
    `dist/libs/engines/financial-ingestion-engine`)
  - `pnpm audit:workspace`
- **Estándares aplicables:** OEDP-V18.1 (Source-First / Clean Paths), ISO/IEC 11179, ISO/IEC 25010,
  ISO/IEC 27001, LGPD (Lei 13.709/2018), ADR 0015.

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Extraer partidas presupuestarias mensuales desde planillas Excel
  (`.xlsx`) de proyectos sociales mediante triaje contextual de filas, normalizar divisas BRL e ISO
  a números finitos no negativos y ejecutar upsert idempotente en `public.project_financial_ledger`
  de Supabase vía PostgREST.
- **Lo que SÍ hace:**
  - Lee matrices `.xlsx` desde disco con `exceljs` (`Workbook.xlsx.readFile`) sobre la primera hoja
    (`worksheets[0]`), aceptando `organizationNameLiteral?` y `projectNameLiteral?` opcionales en
    `IExtractionParameters`.
  - Mapea dinámicamente columnas temporales (`C..N`, fila `8`) a etiquetas mes/año congeladas
    (`IdentifyMonthHeaders`).
  - Ejecuta máquina de estados sobre `IMutableExtractionContext` sin casteos `as`
    (`TriageContextualRow`): asocia categorías con `'R$'` (`CaptureMonthlyAmounts`, filtrando ceros
    `'0'`, `'0,00'`, `'0.00'`, `'R$0,00'`) y detecta vínculos humanos marcados con `'✓'` emitiendo
    telemetría anonimizada (`ReportProfessionalContext`).
  - Normaliza montos BRL (`"R$ 3.466,75"`) y decimales con punto (`"1500.50"`) hacia números finitos
    `>= 0` (`parseMonetaryAmountLiteralAction` en `ProjectFinancialRecordSchema`).
  - Mapea registros validados a filas `snake_case` (`IFinancialLedgerRow`) y realiza upsert
    idempotente por clave natural (`?on_conflict=...`,
    `Prefer: return=minimal, resolution=merge-duplicates`, `X-Floripa-Correlation-ID`, timeout
    `30_000 ms`) tras resolver credenciales con `ValidateEnvironmentContract()`.
- **Lo que NO hace:**
  - No consume portales HTTP municipales PMF ni usa `PublicExpenditureSchema` (responsabilidad de
    `@floripa-dignidade/data-ingestion-engine`).
  - No posee endpoints HTTP ni componentes UI (`platform:node` exclusivo para CLI/herramientas).
  - No posee diccionarios `i18n/` ni batería de pruebas espejo en `tests/` todavía.

---

## 3. Convenciones e Invariantes Obligatorios

1. **Validación Zod de lote completo:** Ningún dato extraído de Excel sale de `ExtractWorkbookData`
   sin superar `FinancialIngestionBatchSchema.safeParse()` (`ValidateExtractedBatchADN`), lanzando
   `InternalSystemException('EXCEL_DNA_INCONSISTENCY')` si falla.
2. **Upsert Idempotente PostgREST (`database/02_`):** `TransmitFinancialBatch` envía
   `?on_conflict=organization_name_literal,project_name_literal,specification_category_literal,reference_month_year_literal`
   alineado con `uq_project_financial_natural_key`, y retorna temprano ante lotes vacíos.
3. **Privacidad LGPD en sensor humano:** `ReportProfessionalContext` jamás registra nombres
   completos de trabajadores; emite únicamente iniciales enmascaradas (`J*** S.`).
4. **Resolución de entorno y no duplicación de reportes:** `PersistFinancialLedgerToCloud` invoca
   `ValidateEnvironmentContract(correlationIdentifier)` y propaga cualquier `GlobalBaseException` ya
   reportada sin duplicar `ReportForensicException`.
5. **Source-First puro:** `tsconfig.json` y `tsconfig.lib.json` fijan `composite: false`,
   `noEmit: true`, `declaration: false`, `verbatimModuleSyntax: true`,
   `"include": ["src/**/*.ts", "src/**/*.json"]`, cero `"references"` y cero `outDir` residual.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`21` archivos)

```text
libs/engines/financial-ingestion-engine/
├── package.json | project.json | README.md | tsconfig.json | tsconfig.lib.json
└── src/
    ├── index.ts                                                     # Master Barrel (v1.2.0)
    └── lib/
        ├── constants/
        │   ├── FinancialPersistence.config.ts                       # Tabla, ON_CONFLICT_COLUMNS_LITERAL, timeout 30s (freeze)
        │   └── WorkbookIngestion.config.ts                          # Fila 8, columnas 3..14, marcadores 'R$' / '✓' (freeze)
        ├── schemas/
        │   ├── ExtractionContext.schema.ts                          # ExtractionContextSchema + IMutableExtractionContext
        │   └── ProjectFinancialLedger.schema.ts                     # Parser BRL/ISO >= 0 + ProjectFinancialRecordSchema
        └── logic/
            ├── atoms/
            │   ├── IdentifyMonthHeaders.ts                          # Mapea columnas C..N fila 8 -> mapa congelado
            │   ├── TriageContextualRow.ts                           # Clasifica fila categoría ('R$') vs persona ('✓')
            │   ├── CaptureMonthlyAmounts.ts                         # Extrae montos no nulos hacia recordsCollection
            │   ├── ReportProfessionalContext.ts                     # Emite telemetría DEBUG anonimizada (LGPD)
            │   ├── MapProjectFinancialRecordToLedgerRow.ts          # Mapea 1 registro -> IFinancialLedgerRow (snake_case)
            │   ├── MapFinancialRecordsToLedger.ts                   # Mapeo de lote + telemetría INFO + latencia
            │   └── TransmitFinancialBatch.ts                        # POST ?on_conflict=... timeout 30s (<= 150 líneas)
            └── orchestrators/
                ├── atoms/
                │   ├── InitializeExtractionContext.ts               # Inicializa IMutableExtractionContext
                │   └── ValidateExtractedBatchADN.ts                 # safeParse contra FinancialIngestionBatchSchema
                ├── ExtractWorkbookData.ts                           # Orquestador lectura XLSX (<= 150 líneas)
                └── PersistFinancialLedgerToCloud.ts                 # Orquestador ValidateEnvironmentContract + upsert (<= 140)
```

### 4.2. Ficha Funcional por Aparato

#### A. Barril, Constantes y Esquemas (`src/index.ts`, `constants/`, `schemas/`)

- **`src/index.ts`:** Exporta `MODULE_FINANCIAL_INGESTION_ENGINE_VERSION = '1.2.0'`,
  `FinancialIngestionBatchSchema`, `ProjectFinancialRecordSchema`, `IProjectFinancialRecord`,
  `IExtractionContext`, `WORKBOOK_INGESTION_STANDARDS`, `ExtractWorkbookData`,
  `type IExtractionParameters` y `PersistFinancialLedgerToCloud`.
- **`FinancialPersistence.config.ts` / `WorkbookIngestion.config.ts`:** Constantes congeladas
  (`Object.freeze`) incluyendo `ON_CONFLICT_COLUMNS_LITERAL`.
- **`ExtractionContext.schema.ts` & `ProjectFinancialLedger.schema.ts`:** Contratos `.readonly()`
  con soporte opcional `organizationNameLiteral`/`projectNameLiteral`, `IMutableExtractionContext`
  interno y `parseMonetaryAmountLiteralAction` compatible con BRL (`"3.466,75"`) y punto decimal
  (`"1500.50"`).

#### B. Pipeline de Extracción y Persistencia (`ExtractWorkbookData`, `PersistFinancialLedgerToCloud` y átomos)

- **`ExtractWorkbookData.ts`:** `ResolveCorrelationIdentifier` $\rightarrow$ `TraceExecutionTime`
  $\rightarrow$ `loadWorksheetFromDiskAction` $\rightarrow$ `IdentifyMonthHeaders` $\rightarrow$
  `InitializeExtractionContext` $\rightarrow$ `processWorksheetRowsAction` (`TriageContextualRow` /
  `CaptureMonthlyAmounts` / `ReportProfessionalContext`) $\rightarrow$ `ValidateExtractedBatchADN`
  $\rightarrow$ señal `INFO` (`Object.freeze`).
- **`PersistFinancialLedgerToCloud.ts`:** `ResolveCorrelationIdentifier` $\rightarrow$
  `TraceExecutionTime` $\rightarrow$ `ValidateEnvironmentContract` $\rightarrow$
  `MapFinancialRecordsToLedger` $\rightarrow$ `TransmitFinancialBatch` (`?on_conflict=...`,
  `X-Floripa-Correlation-ID`, `30s`) $\rightarrow$ señal `INFO` (`Object.freeze`), preservando
  `GlobalBaseException` ya reportada.

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** **Ola 4.2 (`@floripa-dignidade/financial-ingestion-engine`) completada:**
  - Upsert idempotente con `?on_conflict=...` y retorno temprano en lotes vacíos dentro de
    `TransmitFinancialBatch.ts` (`<= 150` líneas).
  - Migración a `ValidateEnvironmentContract`, preservación de `GlobalBaseException` y supresión de
    claves crudas duplicadas en `PersistFinancialLedgerToCloud.ts`.
  - Protección de `BrazilianCurrencyParserSchema` ante decimales con punto (`"1500.50"`), límites de
    longitud alineados con `project_financial_ledger` (`180`/`48`), y parametrización opcional
    `organizationNameLiteral` / `projectNameLiteral` en `ExtractWorkbookData`.
  - Eliminación total de casteos `as` (`IMutableExtractionContext`), reducción SRP `<= 150` líneas
    en todos los archivos, sincronía `v1.2.0`, `tsconfig*.json` _Source-First_ puro y `README.md`
    bajo `OEDP-V18.1`.
- **`[IMPLEMENTADO]`** Integración CLI vía
  `libs/tools/src/lib/financial-tools/ExecuteFinancialIngestionOrchestrator.ts` y
  `scripts/src/ingest-financial-budget.ts`.
- **`[PROYECTADO]`** Pruebas unitarias espejo en `tests/src/lib/engines/financial-ingestion-engine/`
  (`Ola 6.3`) y captura interactiva opcional de organización/proyecto en
  `ExecuteFinancialIngestionOrchestrator.ts`.

---

## 6. Dependencias y Flujo de Datos

- **Consume:** `@floripa-dignidade/environment-validator` (`ValidateEnvironmentContract`),
  `@floripa-dignidade/exceptions`, `@floripa-dignidade/telemetry`, `exceljs`, `zod`, `@swc/helpers`.
- **Persistido en:** `public.project_financial_ledger`
  (`database/02_ecosystem_operational_ledgers.sql`).
- **Consumido por:** `libs/tools/src/lib/financial-tools/ExecuteFinancialIngestionOrchestrator.ts`
  $\leftarrow$ `scripts/src/ingest-financial-budget.ts`.

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos en Ola 4.2

- **Upsert PostgREST sin `?on_conflict=`:** Incorporado `ON_CONFLICT_COLUMNS_LITERAL` en
  `TransmitFinancialBatch.ts`.
- **Contrato `@deprecated ValidateEnvironmentAduana()` y doble reporte:** Migrado a
  `ValidateEnvironmentContract` y preservada `GlobalBaseException` en
  `PersistFinancialLedgerToCloud.ts`.
- **Parser BRL con decimales por punto (`"1500.50"`):** Corregido en
  `parseMonetaryAmountLiteralAction`.
- **Parametrización organización/proyecto y casteos `as`:** Añadidos parámetros opcionales en
  `ExtractWorkbookData` y contrato interno `IMutableExtractionContext`.
- **SRP (`> 150` líneas), versión (`1.0.0` $\rightarrow$ `1.2.0`), `tsconfig*.json`, `README.md` y
  purga léxica:** Nivelados completamente bajo `OEDP-V18.1`.

### Mejoras Pendientes (Evolutivo / Olas Posteriores)

1. **Suite espejo en `tests/` (`Ola 6.3`):**
   - _Propuesta gradual:_ Añadir tests unitarios en
     `tests/src/lib/engines/financial-ingestion-engine/` cubriendo
     `parseMonetaryAmountLiteralAction` (`"R$ 3.466,75"`, `"1500.50"`, `"R$ 0,00"`),
     `TriageContextualRow` y `TransmitFinancialBatch` (`?on_conflict=...` y timeout `504`).

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\engines\financial-ingestion-engine
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\tools\src\lib\financial-tools\ExecuteFinancialIngestionOrchestrator.ts
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\database\02_ecosystem_operational_ledgers.sql
```
