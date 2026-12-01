# `@floripa-dignidade/territorial-engine`

Módulo institucional de inteligencia territorial para sincronización con los datos abiertos del
**IBGE** (municipio de Florianópolis `4205407`) y persistencia idempotente en
`public.territorial_master_data` (`OEDP-V18.1` / `ADR 0030`).

## Arquitectura y Flujo de Datos

```mermaid
flowchart LR
  Orchestrator[SyncFlorianopolisTerritorialData] --> Fetch[FetchIbgeDistricts 15s]
  Fetch --> Batch[ProcessTerritorialBatch]
  Batch --> Map[MapIbgeToTerritorialEntity]
  Map --> Sanitize[SanitizeTerritoryName NFD]
  Sanitize --> Assemble[AssembleTerritorialEntity]
  Assemble --> Persist[PersistTerritorialEntitiesToCloud]
  Persist --> LedgerMap[MapTerritoryToCloudLedger]
  LedgerMap --> Upsert[ExecuteTerritorialUpsertAction ?on_conflict=ibge_id]



Capacidades Principales
Reutilización SSOT (@floripa-dignidade/contracts): Reutiliza
TerritorialTechnicalIdentifierSchema acotado a VARCHAR(32) y officialTerritoryNameLiteral
acotado a VARCHAR(160) en paridad con database/02_ecosystem_operational_ledgers.sql.
Resiliencia Process-or-Skip: ProcessTerritorialBatch aísla registros malformados del IBGE
sin abortar el lote y preserva GlobalBaseException sin duplicar reportes forenses.
Upsert Idempotente PostgREST: ExecuteTerritorialUpsertAction envía
?on_conflict=ibge_id, Prefer: return=minimal, resolution=merge-duplicates,
X-Floripa-Correlation-ID y timeout 10_000 ms.
Internacionalización Trilingüe (ADR 0030): ResolveTerritorialDictionary resuelve
diccionarios validados por Zod en pt-BR, es-ES y en-US.
Comandos de Verificación (pnpm)
Bash
pnpm exec nx run-many -t lint typecheck build --projects=@floripa-dignidade/territorial-engine --parallel=1
pnpm test:unit

```
