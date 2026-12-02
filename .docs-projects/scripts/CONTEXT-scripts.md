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
    (`audit-cloud-infrastructure-secrets.ts`, reducido a Trigger Pattern puro de `73` líneas
    delegando el renderizado en `RenderCloudInfrastructureAuditMatrix`), suite Supabase
    (`audit-supabase-connection.ts`, `audit-supabase-resources.ts`, `dump-supabase-snapshot.ts`,
    `provision-supabase-database.ts`), conformidad (`audit-workspace-conformance.ts`), artefactos
    exceptions (`audit-exceptions.ts`), purga Source-First (`purge-rogue-emissions.ts`), ingesta
    presupuestaria (`ingest-financial-budget.ts`), snapshots granulares
    (`generate-context-snapshot.ts`) y bitácora verbosa (`record-verbose-journal.ts`).
  - Emite telemetría de disparo/cierre (`CLI_*`) hacia `@floripa-dignidade/telemetry` y usa
    `console.warn`/`process.stdout.write`/`console.error` (cero `console.log`).
- **Lo que NO hace:**
  - No debe alojar lógica pesada de dominio, consultas SQL directas ni renderizados tabulados (la
    matriz cloud ya reside en `@floripa-dignidade/tools`).
  - No genera artefactos `dist/` ni posee target `build` en `project.json`.
  - No ejecuta suites unitarias ni E2E (responsabilidad de `tests/`).

---

## 3. Convenciones e Invariantes Obligatorios

1. **Patrón Gatillo (_The Trigger Pattern_, ADR 0003):** Todo script se invoca con
   `void <RunnerAction>()` (sin promesas flotantes) y cierra deterministamente con `process.exit(0)`
   o `process.exit(1)`.
2. **Provisión SQL Segura por Defecto (`provision-supabase-database.ts`):** Opera en `--dry-run` por
   defecto; si se combinan `--apply` y `--dry-run`, prevalece `--dry-run`. Soporta `--no-direct`
   para desactivar `DIRECT_DATABASE_URL`.
3. **Purga Segura en CI (`purge-rogue-emissions.ts`):** Ante `--ci`, `--yes`, `-y` o `CI=true`,
   purga exclusivamente `libs/` sin esperar confirmación interactiva.
4. **Compilación Weaver Fail-Fast (`run-weaver.ts`):** Ejecuta siempre
   `BuildInternationalizationDictionaries` con `isFailFastOnParityViolationBoolean: true`.
5. **Control de Caché Nx (`scripts/project.json`):** `internationalization-build` declara
   `cache: true` con `inputs` de `i18n/**/*.json` y `outputs` hacia `dictionaries/*.json` +
   `reports/internationalization-audit-report.json`; los targets de red/BD/Git fijan `cache: false`.
6. **Filtrado Anti-Ruido en Bitácora (`record-verbose-journal.ts`):** Excluye rutas efímeras
   (`.cache/`, `cache/`, `dist/`, `.next/`, `coverage/`, `tmp/`, `.husky/_/`, `*.tsbuildinfo`,
   `*.map`) antes de persistir en `.docs/04-registro-historico/`.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`17` archivos)

```text
scripts/
├── package.json | project.json | README.md | tsconfig.json | tsconfig.lib.json
└── src/
    ├── run-weaver.ts                              # Target: internationalization-build (cache: true)
    ├── audit-cloud-infrastructure-secrets.ts      # 73 líneas — Trigger Pattern puro (audit-infrastructure, .env)
    ├── audit-supabase-connection.ts               # Target: audit-supabase-connection (.env)
    ├── audit-supabase-resources.ts                # Target: audit-supabase-resources (.env)
    ├── dump-supabase-snapshot.ts                  # Target: dump-supabase-snapshot (.env)
    ├── provision-supabase-database.ts             # Target: provision-supabase-database (.env, DRY_RUN/APPLY)
    ├── audit-workspace-conformance.ts             # Target: audit-workspace
    ├── audit-exceptions.ts                        # Target: audit-exceptions
    ├── purge-rogue-emissions.ts                   # Target: purge-rogue-emissions (CI / interactivo)
    ├── ingest-financial-budget.ts                 # Target: ingest-financial-budget (.env)
    ├── generate-context-snapshot.ts               # Target: generate-context-snapshot
    └── record-verbose-journal.ts                  # Target: record-verbose-journal
```

### 4.2. Ficha Funcional por Grupo de Runners

#### A. Compilación Lingüística e Higiene (`run-weaver.ts`, `purge-rogue-emissions.ts`, `audit-exceptions.ts`)

- **`run-weaver.ts`:** Emite `WEAVER_START_SIGNAL`, invoca
  `BuildInternationalizationDictionaries({ isFailFastOnParityViolationBoolean: true })`, reporta
  conteo de módulos e idiomas y retorna `0`/`1`.
- **`purge-rogue-emissions.ts`:** En modo no interactivo ejecuta `ExecuteRecursiveEmissionsPurge`
  sobre `libs/`; en modo manual delega a `ExecutePurgeOrchestrator()`.
- **`audit-exceptions.ts`:** Dispara `AuditExceptionsBuildArtifacts()` y cierra con `0` o `1`.

#### B. Auditoría Cloud, Supabase y Conformidad (`audit-*`, `dump-*`, `provision-*`)

- **`audit-cloud-infrastructure-secrets.ts` (`73` líneas):** Valida módulo/operación con
  `ModuleIdentifierSchema.parse` y `OperationCodeSchema.parse`, resuelve correlación con
  `ResolveCorrelationIdentifier`, ejecuta `AuditCloudInfrastructureSecrets(undefined, correlation)`,
  imprime la matriz vía `RenderCloudInfrastructureAuditMatrix(auditReportSnapshot)` de
  `@floripa-dignidade/tools` y cierra `0` si `isInfrastructureFullyOperationalBoolean` es `true` (o
  `1` en caso contrario).
- **`audit-supabase-connection.ts`, `audit-supabase-resources.ts`, `dump-supabase-snapshot.ts`,
  `provision-supabase-database.ts` y `audit-workspace-conformance.ts`:** Disparan sus respectivos
  orquestadores de `@floripa-dignidade/tools`, formatean resultados en consola y retornan `0` o `1`.

#### C. Ingesta Financiera y Contexto/Bitácora (`ingest-*`, `generate-*`, `record-*`)

- **`ingest-financial-budget.ts`:** Gatillo puro que delega en
  `ExecuteFinancialIngestionOrchestrator()`.
- **`generate-context-snapshot.ts`:** Valida argumentos CLI con Zod (`--mode`, `--format`,
  `--focus`, `--depth`, `--no-affected`, `--no-docs`, `--max-tokens`, `--objective`, `--output`) y
  ejecuta `BuildGranularContextSnapshot`.
- **`record-verbose-journal.ts`:** Captura sesión TTY o `--non-interactive`, filtra rutas efímeras
  de caché y llama `AppendVerboseJournalEntry` sobre `.docs/04-registro-historico/`.

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** Los `12` runners CLI están operativos y cableados en `scripts/project.json`
  (`typecheck` y `lint` incluidos con `cache: true`), con carga `.env` en los `6` comandos de
  red/BD.
- **`[IMPLEMENTADO]`** Refactorización de `audit-cloud-infrastructure-secrets.ts` (`73` líneas, Capa
  3 `2026-12-02`) a Trigger Pattern puro delegando el renderizado ANSI en
  `RenderCloudInfrastructureAuditMatrix` (`@floripa-dignidade/tools`), y saneamientos de Ola 6.4 en
  `purge-rogue-emissions.ts` / `audit-exceptions.ts` / `scripts/package.json`.
- **`[PARCIAL]`** Desacoplar las tablas ANSI restantes en los runners de Supabase/Conformidad y
  lógica CLI pesada en `record-verbose-journal.ts` / `generate-context-snapshot.ts`.

---

## 6. Dependencias y Flujo de Datos

- **Consume:** `@floripa-dignidade/tools`, `@floripa-dignidade/context-snapshot-engine`,
  `@floripa-dignidade/telemetry`, `@floripa-dignidade/exceptions`, `zod`, `tsx`, `node:*`.
- **Consumido por:** Scripts raíz en `package.json`, hooks de build, GitHub Actions (`ci.yml`) y
  operadores/IA.

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos (`Ola 6.4` y `Capa 3 — 2026-12-02`)

- **Trigger Pattern y desacople ANSI en `audit-cloud-infrastructure-secrets.ts`:** Reducido de `200`
  a `73` líneas usando `ModuleIdentifierSchema.parse`, `OperationCodeSchema.parse`,
  `ResolveCorrelationIdentifier` y `RenderCloudInfrastructureAuditMatrix` (sin casteos `as`).

### Mejoras Pendientes (No Bloqueantes / Post-Deploy)

1. **Extracción de renderizadores ANSI y parsers CLI restantes:** Delegar hacia `libs/tools` las
   tablas ANSI de `audit-supabase-*`, `provision-supabase-database.ts` y
   `audit-workspace-conformance.ts`, así como los parsers interactivos de
   `record-verbose-journal.ts` y `generate-context-snapshot.ts`, homogeneizando
   `ResolveWorkspaceRootDirectory()`.
2. **Actualización documental y herencia TS:** Sincronizar `scripts/README.md` con los `12` targets
   reales y revisar la herencia en `scripts/tsconfig.lib.json` / `"exports"` en
   `scripts/package.json`.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\scripts
```
