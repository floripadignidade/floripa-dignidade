# Context Snapshot Engine (`@floripa-dignidade/context-snapshot-engine`)

**Protocolo:** OEDP-V18.1 (Source-First & Clean Paths)  
**Tags Nx:** `scope:engines`, `type:tool`, `platform:node`  
**Normas:** ISO/IEC 11179, ISO/IEC 25010, ISO/IEC 27001, ISO/IEC 42010, ISO/IEC 12207, LGPD (Lei
13.709/2018).

---

## 1. Propósito y Arquitectura Hexagonal

Motor de compresión semántica, extracción AST con `typescript` (`~5.9.2`) y gestión de bitácora
_append-only_ para hidratación continua de sesiones de ingeniería en el monorepo
`floripa-dignidade`.

```mermaid
flowchart LR
  CLI["scripts/src/{generate-context-snapshot,record-verbose-journal}.ts"] --> ORCH["BuildGranularContextSnapshot / VerboseJournalManager"]
  ORCH --> PORT["IContextEnvironmentPort"]
  PORT --> ADAPTER["CreateNodeContextEnvironmentAdapter (fs, git, @nx/devkit)"]
  ORCH --> DISC["DiscoverMonorepoFiles"]
  ORCH --> GRAPH["BuildNxImpactGraph"]
  ORCH --> REDACT["RedactSensitiveSecrets (11 reglas ISO 27001)"]
  ORCH --> AST["ExtractTypeScriptAstSkeleton"]
  ORCH --> AUX["SummarizeAuxiliaryArtifacts"]
  ORCH --> PACK["PrioritizeAndPackWithinBudget"]
  PACK --> RENDER["RenderContextSnapshotOutput (MARKDOWN | TEXT | JSON)"]
```

---

## 2. Modelo de Revelación Progresiva en 4 Capas

- **Capa 0 — Cápsula de Hidratación y Salud:** Lee
  `.docs/04-registro-historico/session-ledger.jsonl` (tolerando líneas JSONL corruptas), captura
  estado Git (`branch`, `commit`, `status --porcelain` preservando espacios iniciales) y resume
  reportes escalares de `reports/`.
- **Capa 1 — Topología y Grafo Nx:** Lista conteo de archivos descubiertos por workspace (tras
  excluir `.cache/`, `node_modules/`, `dist/`, `.next/`, cuarentena
  `.docs/99-archivo-legado-para-purga/` y diccionarios compilados) junto con aristas internas de
  `@nx/devkit`.
- **Capa 2 — Esqueleto AST y Resúmenes Auxiliares:** Conserva JSDoc, imports internos
  `@floripa-dignidade/*`, interfaces, tipos, esquemas Zod íntegros y firmas (incluyendo múltiples
  declaradores por sentencia y `FunctionExpression`), elidiendo cuerpos mediante
  `/* [BODY_ELIDED: N lines] */` (y datos extensos con `/* [DATA_ELIDED: N lines] */` o clases con
  `/* [CLASS_MEMBERS_ELIDED] */`). Resume DDL en `.sql`, claves hoja en `i18n/*.json` y hasta `30`
  líneas en `.docs/` y `.docs-projects/`.
- **Capa 3 — Foco Quirúrgico (`--focus`):** Incluye código fuente completo del objetivo, contratos
  `.schema.ts` y barriles dependientes, consumidores inversos directos y pruebas espejo bajo
  `tests/src/lib/` y `tests/src/apps/`, degradando automáticamente a esqueleto AST si un archivo
  `.ts`/`.tsx` excede `maximumTokenBudgetQuantity`.

---

## 3. Seguridad e Inmutabilidad

- **Redacción Preventiva (`RedactSensitiveSecrets`):** Neutraliza `11` patrones (`PEM`, `AIza*`,
  `AQ.*`, `hf_*`, `re_*`, `AKIA`/`ASIA`, `sb_secret_*`, `EAA*`, JWT, `Bearer`, URIs PostgreSQL con
  credenciales) antes de tokenizar o anexar a la bitácora.
- **Bitácora Append-Only (`VerboseJournalManager`):** Valida contra `VerboseJournalEntrySchema` y
  regenera deterministamente `.docs/04-registro-historico/BITACORA_HIDRATACION.md`.
- **Dependencias Reales:** Consume únicamente `@floripa-dignidade/exceptions`,
  `@floripa-dignidade/telemetry`, `@nx/devkit`, `typescript`, `zod` y APIs nativas `node:*`.

---

## 4. Verificación (`pnpm`)

```bash
pnpm context:hydrate
pnpm context:snapshot --focus=libs/engines/context-snapshot-engine --depth=1
pnpm context:skeleton
pnpm journal:log
pnpm exec nx run-many -t lint typecheck --projects=@floripa-dignidade/context-snapshot-engine,@floripa-dignidade/scripts --parallel=1
pnpm test:unit
```
