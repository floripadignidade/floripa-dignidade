# CONTEXT-scripts — Disparadores CLI y Orquestación Nx (`scripts`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `scripts`
- **Archivo conceptual:** `.docs-projects/scripts/CONTEXT-scripts.md`
- **Paquete:** `@floripa-dignidade/scripts` (`v1.1.1`, `private: true`, `type: "module"`,
  `sideEffects: false`,
  `exports: { ".": { "import": "./src/run-weaver.ts", "default": "./src/run-weaver.ts" } }`)
- **Tags Nx:** `scope:tools`, `type:tool`, `platform:node`
- **Runtime:** Node.js `20+` + `tsx ^4.19.0` ejecutando directamente fuentes TypeScript
  (`--tsconfig ./tsconfig.base.json`) bajo doctrina _Source-First_.
- **Verificación (`pnpm`):**
  - `pnpm exec nx typecheck @floripa-dignidade/scripts`
    (`tsc -p scripts/tsconfig.lib.json --noEmit`, con `dependsOn` `typecheck` de
    `@floripa-dignidade/context-snapshot-engine` y `@floripa-dignidade/tools`)
  - `pnpm exec nx lint @floripa-dignidade/scripts` (`@nx/eslint:lint`)
  - `12` targets CLI en `scripts/project.json`
    (`pnpm exec nx run @floripa-dignidade/scripts:<target>`)
- **Estándares aplicables:** OEDP-V18.1 (Source-First / Trigger Pattern), ADR 0002, ADR 0003
  (Separación Gatillo vs Motor), ADR 0027 (Rigor SRE de consola `console.warn`/`console.error` y
  códigos de salida), ADR 0030 (Compilación Weaver Fail-Fast), FD-STD-009
  (`02_arquitectura_contexto_granular_y_consolidacion.md`), ISO/IEC 11179, ISO/IEC 25010,
  ISO/IEC 27001.

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Proveer los puntos de entrada CLI (`12` targets en `project.json`) para
  desarrolladores, hooks de Git/Husky y pipelines CI/CD (GitHub Actions / Vercel), conectando la
  terminal con los motores en `@floripa-dignidade/tools` y
  `@floripa-dignidade/context-snapshot-engine`, gestionando argumentos, carga condicional
  `--env-file-if-exists=.env`, salida ANSI/stdout y códigos de salida (`0` / `1`).
- **Lo que SÍ hace:**
  - Expone `12` runners ejecutados vía `tsx --tsconfig ./tsconfig.base.json`: Weaver i18n
    (`run-weaver.ts`, cacheable en Nx con `inputs`/`outputs`), auditoría cloud
    (`audit-cloud-infrastructure-secrets.ts`), suite Supabase (`audit-supabase-connection.ts`,
    `audit-supabase-resources.ts`, `dump-supabase-snapshot.ts`, `provision-supabase-database.ts`),
    conformidad (`audit-workspace-conformance.ts`), artefactos exceptions (`audit-exceptions.ts`),
    purga Source-First (`purge-rogue-emissions.ts`), ingesta presupuestaria
    (`ingest-financial-budget.ts`), snapshots granulares (`generate-context-snapshot.ts`) y bitácora
    verbosa (`record-verbose-journal.ts`).
  - Emite telemetría de disparo/cierre (`CLI_*`) hacia `@floripa-dignidade/telemetry` en `10` de los
    `12` scripts.
  - Respeta la prohibición ESLint de `console.log` usando `console.warn` para tablas/diagnósticos,
    `process.stdout.write` para volcado de snapshots y `console.error` para fallos críticos.
- **Lo que NO hace:**
  - No debe alojar lógica pesada de dominio, consultas SQL directas ni algoritmos criptográficos
    (delegados a `libs/tools` y `libs/engines/*`, salvo desviaciones actuales en
    `record-verbose-journal.ts` y `generate-context-snapshot.ts`).
  - No genera artefactos `dist/` ni posee target `build` en `project.json`.
  - No ejecuta suites unitarias ni E2E (responsabilidad de `tests/`).

---

## 3. Convenciones e Invariantes Obligatorios

1. **Patrón Gatillo (_The Trigger Pattern_, ADR 0003):** Todo script se invoca con
   `void <RunnerAction>()` (sin promesas flotantes) y cierra deterministamente con `process.exit(0)`
   o `process.exit(1)`.
2. **Provisión SQL Segura por Defecto (`provision-supabase-database.ts`):** Opera en `--dry-run` por
   defecto; si se combinan `--apply` y `--dry-run`, prevalece `--dry-run`
   (`isApplyModeBoolean: false`). Soporta `--no-direct` para desactivar `DIRECT_DATABASE_URL`.
3. **Purga Segura en CI (`purge-rogue-emissions.ts`):** Ante `--ci`, `--yes`, `-y` o `CI=true`,
   purga exclusivamente `libs/` sin esperar confirmación interactiva.
4. **Compilación Weaver Fail-Fast (`run-weaver.ts`):** Ejecuta siempre
   `BuildInternationalizationDictionaries` con `isFailFastOnParityViolationBoolean: true`, abortando
   el build ante cualquier violación de paridad frente a `pt-BR`.
5. **Control de Caché Nx (`scripts/project.json`):** `internationalization-build` declara
   `cache: true` con `inputs` de `i18n/**/*.json` y `outputs` hacia `dictionaries/*.json` +
   `reports/internationalization-audit-report.json`; los targets de red/BD/Git fijan `cache: false`.
6. **Filtrado Anti-Ruido en Bitácora (`record-verbose-journal.ts`):** Excluye rutas efímeras
   (`.cache/`, `cache/`, `dist/`, `.next/`, `coverage/`, `tmp/`, `.husky/_/`, `*.tsbuildinfo`,
   `*.map`) antes de persistir en `.docs/04-registro-historico/session-ledger.jsonl` y
   `.docs/04-registro-historico/BITACORA_HIDRATACION.md`.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`17` archivos)

```text
scripts/
├── package.json (31) | project.json (136) | README.md (71) | tsconfig.json (27) | tsconfig.lib.json (50)
└── src/
    ├── run-weaver.ts (113)                        # Target: internationalization-build (cache: true)
    ├── audit-cloud-infrastructure-secrets.ts (200)# Target: audit-infrastructure (.env)
    ├── audit-supabase-connection.ts (202)         # Target: audit-supabase-connection (.env)
    ├── audit-supabase-resources.ts (189)          # Target: audit-supabase-resources (.env)
    ├── dump-supabase-snapshot.ts (145)            # Target: dump-supabase-snapshot (.env)
    ├── provision-supabase-database.ts (179)       # Target: provision-supabase-database (.env, DRY_RUN/APPLY)
    ├── audit-workspace-conformance.ts (166)       # Target: audit-workspace
    ├── audit-exceptions.ts (61)                   # Target: audit-exceptions
    ├── purge-rogue-emissions.ts (120)             # Target: purge-rogue-emissions (CI / interactivo)
    ├── ingest-financial-budget.ts (38)            # Target: ingest-financial-budget (.env)
    ├── generate-context-snapshot.ts (242)         # Target: generate-context-snapshot
    └── record-verbose-journal.ts (455)            # Target: record-verbose-journal
```

### 4.2. Ficha Funcional por Grupo de Runners

#### A. Compilación Lingüística e Higiene (`run-weaver.ts`, `purge-rogue-emissions.ts`, `audit-exceptions.ts`)

- **`run-weaver.ts` (`113` líneas):** Emite `WEAVER_START_SIGNAL`, invoca
  `BuildInternationalizationDictionaries({ isFailFastOnParityViolationBoolean: true })`, imprime
  conteo de módulos e idiomas, emite `WEAVER_SUCCESS_SIGNAL` (o `WEAVER_CRITICAL_COLLAPSE` con
  `runtimeContextSnapshot` si es `GlobalBaseException`) y sale `0`/`1`.
- **`purge-rogue-emissions.ts` (`120` líneas):** En modo no interactivo
  (`--ci`/`--yes`/`-y`/`CI=true`) ejecuta `ExecuteRecursiveEmissionsPurge` sobre `libs/` y emite
  `AUTOMATED_PURGE_COMPLETED`; en modo manual delega a `ExecutePurgeOrchestrator()`.
- **`audit-exceptions.ts` (`61` líneas):** Dispara `AuditExceptionsBuildArtifacts()` y cierra con
  `0` o `1`.

#### B. Auditoría Cloud, Supabase y Conformidad (`audit-*`, `dump-*`, `provision-*`)

- **`audit-cloud-infrastructure-secrets.ts` (`200` líneas):** Ejecuta
  `AuditCloudInfrastructureSecrets()`, renderiza matriz ANSI (`NOMINAL_OPERATIONAL`,
  `DEGRADED_LATENCY`, `AUTHENTICATION_REJECTED`, `UNREACHABLE_FAILURE`, `UNCONFIGURED_CREDENTIALS`)
  y sale `0` solo si `isInfrastructureFullyOperationalBoolean` es `true`.
- **`audit-supabase-connection.ts` (`202` líneas):** Ejecuta `AuditSupabaseConnection()`, imprime
  capas SQL/HTTP/recomendaciones y sale `0` si `isOverallConnectionHealthyBoolean` es `true`.
- **`audit-supabase-resources.ts` (`189` líneas):** Ejecuta `AuditSupabaseResources()`, imprime
  inventario, brechas por categoría y alertas de seguridad; sale `0` si `isFullyProvisionedBoolean`
  es `true`.
- **`dump-supabase-snapshot.ts` (`145` líneas):** Ejecuta `AuditSupabaseDumpSnapshot()`, muestra
  métricas de tablas muestreadas, límite por tabla (`20`), máscara LGPD, extensiones, buckets,
  funciones y triggers.
- **`provision-supabase-database.ts` (`179` líneas):** Parsea `--apply`, `--dry-run`, `--no-direct`,
  invoca `ProvisionInitialSupabaseDatabase()`, agrupa salidas `APPLIED`, `SKIPPED_ALREADY_APPLIED` y
  `PENDING_DRY_RUN`.
- **`audit-workspace-conformance.ts` (`166` líneas):** Invoca
  `AuditWorkspaceConformance(process.cwd(), correlationIdentifier)`, imprime `✔`/`✖` por workspace
  con sugerencias y sale `0` solo si `isMonorepoFullyAlignedBoolean` es `true`.

#### C. Ingesta Financiera y Contexto/Bitácora (`ingest-*`, `generate-*`, `record-*`)

- **`ingest-financial-budget.ts` (`38` líneas):** Gatillo puro que delega en
  `ExecuteFinancialIngestionOrchestrator()`.
- **`generate-context-snapshot.ts` (`242` líneas):** Valida argumentos CLI contra
  `ContextSnapshotCliArgumentsSchema` (`zod`: `--mode`, `--format`, `--focus`, `--depth`,
  `--no-affected`, `--no-docs`, `--max-tokens`, `--objective`, `--output`), llama a
  `BuildGranularContextSnapshot`, escribe en `--output` o `process.stdout.write`, imprime
  `[CONTEXT_METRICS]` y emite telemetría `CLI_CONTEXT_SNAPSHOT_COMPLETED`.
- **`record-verbose-journal.ts` (`455` líneas):** Soporta modo interactivo TTY (`readline/promises`)
  y `--non-interactive` (`--phase`, `--objective`, `--decision`/`--decisions`,
  `--invariant`/`--invariants`, `--delta`, `--next`, `--risk`/`--risks`, `--all-gates-passed`,
  `--gate-*`), filtra rutas de caché (`isEphemeralNoisePathBoolean`), valida contra
  `VerboseJournalEntrySchema`, mide con `TraceExecutionTime` y llama `AppendVerboseJournalEntry`
  sobre `.docs/04-registro-historico/{session-ledger.jsonl,BITACORA_HIDRATACION.md}`.

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** Los `12` runners CLI están operativos y cableados en `scripts/project.json`
  (`typecheck` y `lint` incluidos con `cache: true`), con carga `.env` en los `6` comandos de
  red/BD.
- **`[IMPLEMENTADO]`** Cierre de Fase `5.3.2-E` en `record-verbose-journal.ts`: migrado a
  `.docs/04-registro-historico/` y equipado con filtro anti-ruido de caché Jest/TS.
- **`[PARCIAL]`** Alineación del _Trigger Pattern_ y dependencias: `zod` omitido en `package.json`,
  lógica pesada en `record-verbose-journal.ts` (`455`) y `generate-context-snapshot.ts` (`242`),
  duplicación ANSI en `6` scripts, inconsistencia de telemetría en `2` scripts y deuda
  documental/OEDP-V18.1.

---

## 6. Dependencias y Flujo de Datos

- **Consume (en código real `src/`):**
  - `@floripa-dignidade/tools` (`10` runners)
  - `@floripa-dignidade/context-snapshot-engine` (`generate-context-snapshot.ts`,
    `record-verbose-journal.ts`)
  - `@floripa-dignidade/telemetry` (`10` runners; omitido en `audit-exceptions.ts` e
    `ingest-financial-budget.ts`)
  - `@floripa-dignidade/exceptions` (`run-weaver.ts`, `record-verbose-journal.ts`)
  - `zod` (`generate-context-snapshot.ts` — _omitido en `scripts/package.json`!_)
  - `tsx` (ejecutor en `scripts/project.json`), APIs nativas
    `node:{fs,path,process,readline/promises}`.
- **Consumido por:** Scripts raíz en `package.json`, hooks de build (`vercel:build:portal` /
  `preflight`), pipelines GitHub Actions (`ci.yml`) y operadores/IA.

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos en el Código Actual

- **Migración y filtro anti-ruido en `record-verbose-journal.ts` (Fase `5.3.2-E`):** Confirmado
  físicamente que ya apunta a
  `.docs/04-registro-historico/{session-ledger.jsonl,BITACORA_HIDRATACION.md}` y filtra `.cache/`,
  `cache/`, `dist/`, `.next/`, `coverage/`, `tmp/`, `.husky/_/`, `*.tsbuildinfo` y `*.map`.

### Desalineamientos Vivos Pendientes

1. **Dependencia fantasma `zod` en `generate-context-snapshot.ts` y `exports` con efecto secundario
   (`[P1 pnpm]`):**
   - _Hallazgo:_ `generate-context-snapshot.ts` importa `{ z } from 'zod'`, ausente en
     `scripts/package.json`. Además `scripts/package.json` declara `"sideEffects": false` mientras
     exporta `"." -> "./src/run-weaver.ts"`, archivo que ejecuta `void ExecuteWeaverTriggerAction()`
     y `process.exit()` al importarse.
   - _Propuesta gradual:_ Declarar `"zod": "^3.25.76"` en `scripts/package.json` (o mover
     `ContextSnapshotCliArgumentsSchema` a `context-snapshot-engine`/`libs/tools`) y retirar
     `"exports"` ejecutable o ajustar `"sideEffects"`.
2. **Violación del _Trigger Pattern_ y tamaño `> 150` líneas en `7` de `12` runners (`[P1]`):**
   - _Hallazgo:_ Superan `150` líneas: `record-verbose-journal.ts` (`455`),
     `generate-context-snapshot.ts` (`242`), `audit-supabase-connection.ts` (`202`),
     `audit-cloud-infrastructure-secrets.ts` (`200`), `audit-supabase-resources.ts` (`189`),
     `provision-supabase-database.ts` (`179`) y `audit-workspace-conformance.ts` (`166`).
   - _Propuesta gradual:_ Extraer parsers CLI/prompts hacia `libs/tools` (`context-tools/`) y
     unificar el renderizado ANSI de los `6` scripts duplicados en un formateador común dentro de
     `libs/tools`, dejando los runners en `< 60` líneas.
3. **Asimetrías de telemetría, rutas `process.cwd()` y casteos:**
   - _Hallazgo:_
     - `audit-exceptions.ts` e `ingest-financial-budget.ts` no importan `node:process`
       explícitamente ni emiten telemetría `CLI_*` en el runner.
     - `audit-workspace-conformance.ts` y `purge-rogue-emissions.ts` (modo CI) usan `process.cwd()`
       en lugar de `ResolveWorkspaceRootDirectory()`.
     - `audit-cloud-infrastructure-secrets.ts`, `audit-workspace-conformance.ts`,
       `purge-rogue-emissions.ts` y `run-weaver.ts` castean `as ModuleIdentifier` /
       `as OperationCode` en lugar de usar `.parse()`, y los últimos dos no congelan
       `contextMetadataSnapshot` con `Object.freeze`.
   - _Propuesta gradual:_ Homogeneizar uso de `ModuleIdentifierSchema.parse`, `Object.freeze`,
     `node:process` y `ResolveWorkspaceRootDirectory()`.
4. **Herencia TS indirecta, `README.md` desactualizado y deuda `OEDP-V18.1`:**
   - _Hallazgo:_
     - `scripts/tsconfig.lib.json` extiende `../tsconfig.base.json` saltando `./tsconfig.json` (que
       mantiene `"references": [{ "path": "./tsconfig.lib.json" }]` y `OEDP-V17.0 - Zenith`).
     - `scripts/README.md` cita `OEDP-V13.0`, `Búnker`, `Neural Sentinel`, `Ejecución Soberana`,
       marca módulos activos como `- Futuro` y solo documenta `run-weaver.ts`.
     - Persisten `[ZENITH SENTRY]`, `búnker` y `OEDP-V17.0` en `audit-exceptions.ts`,
       `ingest-financial-budget.ts`, `purge-rogue-emissions.ts` y
       `audit-cloud-infrastructure-secrets.ts`.
   - _Propuesta gradual:_ Actualizar `scripts/README.md` con los `12` targets reales, alinear
     `tsconfig*.json` y purgar referencias `Zenith`/`búnker`.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

Para auditar o refactorizar este paquete desde `_granular-snapshoots/targets-list.txt`
(`pnpm run granular`):

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\scripts
```
