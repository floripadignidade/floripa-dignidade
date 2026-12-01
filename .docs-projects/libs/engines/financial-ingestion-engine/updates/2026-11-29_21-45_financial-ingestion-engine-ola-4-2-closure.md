# UPDATE 2026-11-29 21:45 — Ola 4.2 (`libs/engines/financial-ingestion-engine`): Cierre Integral

- **Contexto:** Nivelación completa de `@floripa-dignidade/financial-ingestion-engine` contra
  `ExecuteFinancialIngestionOrchestrator.ts`, `ingest-financial-budget.ts` y
  `database/02_ecosystem_operational_ledgers.sql` (`project_financial_ledger`).
- **Cambios consolidados:**
  - `FinancialPersistence.config.ts` & `TransmitFinancialBatch.ts`: añadido
    `ON_CONFLICT_COLUMNS_LITERAL` y `?on_conflict=...` en la petición PostgREST,
    `X-Floripa-Correlation-ID`, retorno temprano en lote vacío y atomización a `<= 150` líneas.
  - `PersistFinancialLedgerToCloud.ts`: migrado `ValidateEnvironmentAduana()` $\rightarrow$
    `ValidateEnvironmentContract(correlationIdentifier)`, preservada `GlobalBaseException` sin doble
    reporte y eliminadas claves crudas `'FINANCIAL_INGESTION.*'`.
  - `ProjectFinancialLedger.schema.ts`: protegido `BrazilianCurrencyParserSchema` mediante
    `parseMonetaryAmountLiteralAction` (BRL + punto decimal `"1500.50"`, finito `>= 0`) y alineados
    límites `180`/`48` con SQL.
  - `ExtractionContext.schema.ts`, `InitializeExtractionContext.ts`, `TriageContextualRow.ts`,
    `CaptureMonthlyAmounts.ts` y `ExtractWorkbookData.ts`: parametrización opcional de
    organización/proyecto, introducción de `IMutableExtractionContext` eliminando todos los casteos
    `as`, retiro de `finalSovereignBatchSnapshot` y reducción SRP `<= 150` líneas.
  - `ValidateExtractedBatchADN.ts`, `MapFinancialRecordsToLedger.ts`, `src/index.ts`, `package.json`
    (`1.2.0`), `tsconfig*.json` (_Source-First_ puro), `README.md` (`OEDP-V18.1`) y
    `CONTEXT-financial-ingestion-engine.md`: saneados y purgados de metáforas heredadas.
- **Siguiente paso:** Iniciar **Ola 4.3 (`@floripa-dignidade/impact-analytics-engine`)**.
