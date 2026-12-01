# UPDATE 2026-11-20 — Línea Base Inicial (`libs/engines/financial-ingestion-engine`)

- **Contexto:** Auditoría conceptual completa de `@floripa-dignidade/financial-ingestion-engine`
  (`v1.0.0`, 21 archivos).
- **Pipeline registrado:** `IngestPublicExpendituresAction` -> `FetchPortalTransparenciaRecords` ->
  (`NormalizeVendorIdentity` + `ParseBrazilianRealCurrency` + `ClassifyExpenditureCategory` +
  `CalculateForensicHash`) -> `PersistPublicExpenditureRecords` sobre `public_expenditure_ledgers`.
- **Hallazgos principales:**
  1. Falta deduplicación intra-lote por `forensicHashFingerprint` antes del UPSERT PostgREST (riesgo
     de error PostgreSQL `21000`).
  2. Campos `urlDocumento` vacíos (`""`) provocan descarte silencioso en
     `PublicExpenditureRecordSchema.safeParse`.
  3. Diccionario `financialIngestion.json` con paridad 3 idiomas definido pero no consumido por la
     telemetría interna del motor.
- **Siguiente paso:** Verificar la ruta `/api/financials/sync` y la vista
  `/observatorio/gastos-publicos` al auditar `apps/floripa-dignidade`.
