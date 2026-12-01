# `@floripa-dignidade/financial-ingestion-engine`

**Versión:** `1.2.0` · **Protocolo:** `OEDP-V18.1` (_Source-First_ & _Clean Paths_)  
**Etiquetas Nx:** `scope:engines` · `type:logic` · `platform:node`  
**Normas Aplicadas:** ISO/IEC 11179 · ISO/IEC 25010 · ISO/IEC 27001 · LGPD (Lei 13.709/2018)

---

## 1. Propósito Arquitectónico

Motor Node.js encargado de extraer matrices presupuestarias mensuales desde archivos Excel
(`.xlsx`), purificar importes en formato BRL o decimal ISO hacia números finitos no negativos y
ejecutar upsert idempotente en `public.project_financial_ledger` (Supabase PostgREST).

---

## 2. Flujo de Ejecución

```mermaid
flowchart LR
  CLI["ExecuteFinancialIngestionOrchestrator / CLI"] -->|"IExtractionParameters"| Extract["ExtractWorkbookData"]
  Extract -->|"exceljs row triage"| Triage["TriageContextualRow + CaptureMonthlyAmounts"]
  Triage -->|"Checkmark LGPD"| Sensor["ReportProfessionalContext (Iniciales)"]
  Triage -->|"FinancialIngestionBatchSchema"| Validate["ValidateExtractedBatchADN"]
  Validate -->|"readonly IProjectFinancialRecord[]"| Persist["PersistFinancialLedgerToCloud"]
  Persist -->|"ValidateEnvironmentContract()"| Map["MapFinancialRecordsToLedger"]
  Map -->|"POST ?on_conflict=... + 30s"| PostgREST["TransmitFinancialBatch -> project_financial_ledger"]
```

---

## 3. Superficie Pública (`src/index.ts`)

- `MODULE_FINANCIAL_INGESTION_ENGINE_VERSION` (`'1.2.0'`)
- `ExtractWorkbookData` / `type IExtractionParameters`
- `PersistFinancialLedgerToCloud`
- `ProjectFinancialRecordSchema` / `FinancialIngestionBatchSchema` / `type IProjectFinancialRecord`
- `type IExtractionContext`
- `WORKBOOK_INGESTION_STANDARDS`

---

## 4. Comandos de Verificación y Ejecución (`pnpm`)

```bash
pnpm exec nx typecheck @floripa-dignidade/financial-ingestion-engine
pnpm exec nx lint @floripa-dignidade/financial-ingestion-engine
pnpm exec nx build @floripa-dignidade/financial-ingestion-engine
pnpm exec nx run @floripa-dignidade/scripts:ingest-financial-budget
```
