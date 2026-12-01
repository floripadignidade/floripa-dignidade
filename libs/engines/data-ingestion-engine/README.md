# `@floripa-dignidade/data-ingestion-engine`

**Versión:** `1.2.1` · **Protocolo:** `OEDP-V18.1` (_Source-First_ & _Clean Paths_)  
**Etiquetas Nx:** `scope:engines` · `type:data` · `platform:isomorphic`  
**Normas Aplicadas:** ISO/IEC 11179 · ISO/IEC 25010 · ADR 0035

---

## 1. Propósito Arquitectónico

Motor algorítmico encargado de adquirir, validar perimetralmente y certificar partidas
presupuestarias municipales desde portales de datos abiertos (`E-Pública` / Prefeitura de
Florianópolis) contra el contrato SSOT `PublicExpenditureSchema` de `@floripa-dignidade/contracts`.

Garantiza disponibilidad continua en el Observatorio de Gastos Públicos mediante timeout SRE de
`8000 ms`, validación individual _Process-or-Skip_ y conmutación automática a un conjunto
certificado de referencia (`GetCertifiedBaselineFiscalRecords`) cuando la fuente externa falla o
responde vacía.

---

## 2. Flujo de Ejecución

```mermaid
flowchart LR
  Caller["Observatorio RSC / Consumidor"] -->|"ISyncMunicipalityExpenditureParameters"| Orch["SyncMunicipalityExpenditure"]
  Orch -->|"safeParse()"| Schema["SyncMunicipalityExpenditureParametersSchema"]
  Schema -->|"Válido"| Fetch["FetchRemoteFiscalRecordsAction (GET + 8s + X-Floripa-Correlation-ID)"]
  Schema -->|"Inválido"| ValErr["ValidationException"]
  Fetch -->|"HTTP 200 array no vacío"| Certify["ParseAndCertifyFiscalRecords (Process-or-Skip)"]
  Fetch -->|"Timeout / Error / Vacío"| Fallback["GetCertifiedBaselineFiscalRecords (WARNING SRE)"]
  Fallback --> Certify
  Certify -->|"PublicExpenditureSchema.safeParse()"| Out["IPublicExpenditure[] + Telemetría INFO"]
```

---

## 3. Superficie Pública (`src/index.ts`)

- `DATA_INGESTION_ENGINE_VERSION` (`'1.2.1'`)
- `SyncMunicipalityExpenditure`
- `SyncMunicipalityExpenditureParametersSchema` / `type ISyncMunicipalityExpenditureParameters`
- Re-exportaciones nominales desde `@floripa-dignidade/contracts`: `PublicExpenditureSchema`,
  `PublicExpenditureIdentifierSchema`, `ProviderTaxIdentifierSchema`,
  `TerritorialTechnicalIdentifierSchema`, `FunctionalCategorySchema`, `ProviderMetadataSchema`,
  `ExpenditureAuditMetadataSchema` y sus tipos asociados.

---

## 4. Comandos de Verificación (`pnpm`)

```bash
pnpm exec nx typecheck @floripa-dignidade/data-ingestion-engine
pnpm exec nx lint @floripa-dignidade/data-ingestion-engine
pnpm exec nx build @floripa-dignidade/data-ingestion-engine
pnpm audit:workspace
```
