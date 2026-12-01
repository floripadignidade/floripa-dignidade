# CONTEXT-context-snapshot-engine — Motor de Contexto Granular y Bitácora (`libs/engines/context-snapshot-engine`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `libs/engines/context-snapshot-engine`
- **Archivo conceptual:**
  `.docs-projects/libs/engines/context-snapshot-engine/CONTEXT-context-snapshot-engine.md`
- **Paquete:** `@floripa-dignidade/context-snapshot-engine` (`v1.0.0` sincronizada en `package.json`
  y `src/index.ts`, `private: true`, `type: "module"`, `sideEffects: false`,
  `exports: { ".": { "types": "./src/index.ts", "import": "./src/index.ts", "default": "./src/index.ts" } }`)
- **Tags Nx:** `scope:engines`, `type:tool`, `platform:node`
- **Verificación (`pnpm`):**
  - `pnpm exec nx typecheck @floripa-dignidade/context-snapshot-engine`
    (`tsc -p libs/engines/context-snapshot-engine/tsconfig.lib.json --noEmit`)
  - `pnpm exec nx lint @floripa-dignidade/context-snapshot-engine` (`@nx/eslint:lint`)
  - `pnpm exec nx build @floripa-dignidade/context-snapshot-engine` (`@nx/js:swc` $\rightarrow$
    `dist/libs/engines/context-snapshot-engine`)
  - `pnpm test:unit` (suite espejo en
    `tests/src/lib/engines/context-snapshot-engine/BuildGranularContextSnapshot.spec.ts`, `7` casos)
  - `pnpm audit:workspace`
- **Estándares aplicables:** OEDP-V18.1 (Source-First / Clean Paths / Arquitectura Hexagonal DIP),
  FD-STD-009 (`02_arquitectura_contexto_granular_y_consolidacion.md`), ISO/IEC 11179, ISO/IEC 25010,
  ISO/IEC 27001 (redacción preventiva de secretos), ISO/IEC 42010, LGPD (Lei 13.709/2018).

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Comprimir deterministamente el monorepo en snapshots granulares de
  hidratación en `4` capas bajo un presupuesto estricto de tokens (`4_000..800_000`, default
  `120_000`, `16_000` en `AI_HEALING_MINIMAL`), combinando esqueletos AST de TypeScript, grafo de
  impacto Nx dinámico, pruebas espejo en `tests/`, pulso de reportes, redacción de secretos y
  Bitácora Verbosa _append-only_ entre sesiones.
- **Lo que SÍ hace:**
  - Descubre archivos fuente relevantes (`DiscoverMonorepoFiles`) excluyendo cachés, emisiones
    `.tsbuildinfo`/`.map`, binarios, lockfiles, `payload-types.ts`, diccionarios compilados,
    cuarentena (`.docs/99-archivo-legado-para-purga`, `_docs`, `.docs/manifestos`) y `.env*` (salvo
    `.env.example`).
  - Calcula el radio de impacto (`BuildNxImpactGraph` + `ImpactGraphHelpers`) priorizando el mapa
    dinámico `projectGraph.nodes` (`readNxWorkspaceRootsMapAction` en
    `NodeContextEnvironmentAdapter`, con respaldo estático), expandiendo dependencias, consumidores
    inversos (`1` salto) y pruebas espejo bajo `tests/src/lib/` y `tests/src/apps/`.
  - Neutraliza `11` patrones de credenciales (`RedactSensitiveSecrets`) antes de emitir snapshots o
    persistir bitácora.
  - Extrae esqueletos AST con `typescript ~5.9.2` (`ExtractTypeScriptAstSkeleton` +
    `ExtractAstStatementSkeletons`) soportando múltiples declaradores por `VariableStatement`,
    elisión de `ArrowFunction` y `FunctionExpression`, y resume DDL SQL, claves hoja JSON i18n,
    reportes JSON con guardia estructural y hasta `30` líneas en `.docs/` y `.docs-projects/`
    (`SummarizeAuxiliaryArtifact`).
  - Empaqueta por prioridad arquitectónica (`PrioritizeAndPackWithinBudget`, ratio
    `3.8 chars/token`) degradando a esqueleto AST los `.ts`/`.tsx` de foco que excedan presupuesto y
    serializa en `JSON`, `MARKDOWN` o texto plano (`TEXT`) en `RenderContextSnapshotOutput`.
  - Gestiona `.docs/04-registro-historico/session-ledger.jsonl` (tolerante a líneas JSONL corruptas)
    y regenera `.docs/04-registro-historico/BITACORA_HIDRATACION.md` (`VerboseJournalManager`).
- **Lo que NO hace:**
  - No lee `process.env` ni realiza llamadas de red externas (opera en Node.js local sobre FS, Git
    CLI y grafo Nx).
  - No debe incluirse en bundles web de producción (`type:tool`, `platform:node`).
  - No implementa todavía servidor MCP local ni redacción automática de PII ciudadana.

---

## 3. Convenciones e Invariantes Obligatorios

1. **Arquitectura Hexagonal (Ports & Adapters):** Todo acceso físico a FS, Git y `@nx/devkit` pasa
   por `IContextEnvironmentPort` (`CreateNodeContextEnvironmentAdapter`), manteniendo opcional
   `readNxWorkspaceRootsMapAction?` para compatibilidad con adaptadores en memoria.
2. **Escudo Anti-Fugas (`RedactSensitiveSecrets`):** Ningún secreto (`PEM`, `AIza*`, `AQ.*`, `hf_*`,
   `re_*`, `AKIA`/`ASIA`, `sb_secret_*`, `EAA*`, JWT, `Bearer`, `postgres://...`) puede llegar al
   artefacto final ni a `session-ledger.jsonl`.
3. **Preservación de Cabeceras Git Porcelain:** `git status --porcelain` se captura sin recorte
   inicial, filtrando ruido efímero de caché Jest y `.tsbuildinfo` (`GitAndWorkspaceHelpers.ts`).
4. **Resiliencia en Bitácora (`ReadVerboseJournalEntries`):** Una línea JSONL malformada se descarta
   individualmente sin abortar la hidratación del monorepo.
5. **Reporte Forense Único:** `BuildGranularContextSnapshot` propaga `GlobalBaseException` sin
   re-reportar ni re-envolver fallos ya normalizados.
6. **Clean Paths & Source-First:** `tsconfig.json` y `tsconfig.lib.json` fijan `composite: false`,
   `noEmit: true`, `declaration: false`, `verbatimModuleSyntax: true`,
   `"include": ["src/**/*.ts", "src/**/*.json"]`, cero `"references"`, cero `outDir` residual y
   `tsc --noEmit` en `project.json`.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`25` archivos)

```text
libs/engines/context-snapshot-engine/
├── package.json | project.json | README.md | tsconfig.json | tsconfig.lib.json
└── src/
    ├── index.ts                                              # Master Barrel (v1.0.0)
    └── lib/
        ├── BuildGranularContextSnapshot.ts                   # Orquestador maestro <= 150 líneas + TraceExecutionTime
        ├── schemas/
        │   └── ContextSnapshot.schema.ts                     # Request (.readonly() en focusTargetsCollection), AST, Journal, Artifact
        ├── constants/
        │   └── SnapshotIgnoreCatalog.ts                      # Exclusiones SSOT, 11 regex secretos, ratio 3.8
        ├── ports/
        │   └── ContextEnvironmentPort.ts                     # IContextEnvironmentPort (+ readNxWorkspaceRootsMapAction?)
        ├── adapters/
        │   ├── NodeContextEnvironmentAdapter.ts              # Adaptador <= 150 líneas (FS, Git, grafo + caché graph)
        │   └── atoms/GitAndWorkspaceHelpers.ts               # Helpers puros Git porcelain, ruido efímero y raíz
        ├── journal/
        │   └── VerboseJournalManager.ts                      # .docs/04-registro-historico/ ledger + markdown
        └── pipeline/
            ├── AssembleSnapshotPayload.ts                    # Cápsula, topología y renderizado <= 150 líneas
            ├── DiscoverMonorepoFiles.ts                      # Descubrimiento y clasificación por workspace
            ├── BuildNxImpactGraph.ts                         # Orquestador radio de impacto <= 150 líneas
            ├── RedactSensitiveSecrets.ts                     # Aplicación de 11 reglas de redacción
            ├── ExtractTypeScriptAstSkeleton.ts               # Orquestador AST <= 115 líneas
            ├── SummarizeAuxiliaryArtifacts.ts                # DDL SQL, claves i18n, reportes JSON y 30L en .docs-projects/
            ├── ClassifyAndBuildSnapshotCandidates.ts         # Lectura, redacción y ruteo Capa 0 / 2 / 3
            ├── PrioritizeAndPackWithinBudget.ts              # Empaquetado por presupuesto + degradación AST
            ├── RenderContextSnapshotOutput.ts                # Renderizador dual MARKDOWN y TEXT plano
            └── atoms/
                ├── ExtractAstStatementSkeletons.ts           # Multi-declaradores, Arrow/FunctionExpression, Schema, Class
                └── ImpactGraphHelpers.ts                     # projectGraph.nodes + fallback, inversos y tests/src/{lib,apps}/
```

### 4.2. Ficha Funcional de Mejoras Consolidadas (`Ola 4.8`)

- **`NodeContextEnvironmentAdapter.ts` + `GitAndWorkspaceHelpers.ts`:** Unifica la carga de
  `createProjectGraphAsync` por invocación del adaptador, implementa `readNxWorkspaceRootsMapAction`
  desde `projectGraph.nodes` y separa helpers Git/raíz (`<= 150` líneas cada uno).
- **`BuildNxImpactGraph.ts` + `ImpactGraphHelpers.ts`:** Consume `nxWorkspaceRootsMap` dinámico con
  fallback estático y descubre carpetas espejo en `tests/src/apps/<app>/` además de
  `tests/src/lib/<lib>/`.
- **`ExtractTypeScriptAstSkeleton.ts` + `ExtractAstStatementSkeletons.ts`:** Soporta múltiples
  declaradores por `VariableStatement` y elisión de `ts.isFunctionExpression`.
- **`SummarizeAuxiliaryArtifacts.ts` & `RenderContextSnapshotOutput.ts`:** Preview ampliado a `30`
  líneas para `.docs-projects/`, guardia `isPlainJsonRecordGuard` sin casteos y salida diferenciada
  en texto plano para `outputFormatLiteral === 'TEXT'`.
- **`BuildGranularContextSnapshot.ts` + `AssembleSnapshotPayload.ts`:** Orquestador desacoplado
  (`<= 150` líneas) propagando `nxWorkspaceRootsMap` y preservando `GlobalBaseException` sin doble
  reporte forense.

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** **Ola 4.8 (`@floripa-dignidade/context-snapshot-engine`) completada:**
  - Purga léxica y `.readonly()` en `ContextSnapshot.schema.ts` (`focusTargetsCollection`).
  - `readNxWorkspaceRootsMapAction` (`projectGraph.nodes`) en puerto/adaptador y
    `BuildNxImpactGraph` con descubrimiento espejo en `tests/src/apps/`.
  - Soporte multi-declaradores y `FunctionExpression` en `ExtractTypeScriptAstSkeleton`, preview
    `30` líneas para `.docs-projects/` + guardia segura en `SummarizeAuxiliaryArtifacts`, formato
    `'TEXT'` plano en `RenderContextSnapshotOutput` y atomización `<= 150` líneas en adaptador, AST,
    grafo y orquestador maestro.
  - Retirada dependencia sin uso `@floripa-dignidade/contracts` de `package.json`, `project.json`
    (`--noEmit` sin `dist/out-tsc/`), `tsconfig.json`/`tsconfig.lib.json` (_Source-First_ puro),
    `README.md` (`OEDP-V18.1`) y ampliación de `BuildGranularContextSnapshot.spec.ts` (`7` casos).
- **`[PROYECTADO]`** Servidor MCP local, redacción PII ciudadana (`MaskCitizenIdentity`) e
  integración programática desde `@floripa-dignidade/health-analysis-engine`.

---

## 6. Dependencias y Flujo de Datos

- **Consume (en código real `src/`):**
  - `@floripa-dignidade/exceptions` (`GlobalBaseException`, `InternalSystemException`,
    `ValidationException`)
  - `@floripa-dignidade/telemetry` (`EmitTelemetrySignal`, `ModuleIdentifierSchema`,
    `OperationCodeSchema`, `ReportForensicException`, `ResolveCorrelationIdentifier`,
    `TraceExecutionTime`, tipos)
  - `@nx/devkit` (`22.6.5`), `typescript` (`~5.9.2`), `zod` (`^3.25.76`), `@swc/helpers`,
    `node:{fs,path,child_process,util,crypto}`
- **Consumido por:** `scripts/src/{generate-context-snapshot,record-verbose-journal}.ts` y
  verificado en
  `tests/src/lib/engines/context-snapshot-engine/BuildGranularContextSnapshot.spec.ts`.

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos en Ola 4.8

- **Dependencia sin uso `@floripa-dignidade/contracts` en `package.json`:** Retirada.
- **Preview truncado de `.docs-projects/` y casteo en `SummarizeAuxiliaryArtifacts.ts`:** Ampliado a
  `30` líneas y protegido con `isPlainJsonRecordGuard`.
- **Mapeo heurístico y espejo solo `libs/` en `BuildNxImpactGraph.ts`:** Resuelto con
  `projectGraph.nodes` (`readNxWorkspaceRootsMapAction`) y soporte `tests/src/apps/`.
- **Declaradores múltiples, `FunctionExpression` y formato `'TEXT'`:** Implementados en
  `ExtractAstStatementSkeletons.ts` y `RenderContextSnapshotOutput.ts`.
- **Complejidad estructural (`401`/`330`/`318`/`233` líneas), doble reporte forense,
  `tsconfig*.json`, `project.json` y `README.md`:** Atomizados `<= 150` líneas y nivelados bajo
  `OEDP-V18.1`.

### Mejoras Pendientes (Olas Posteriores)

1. **Dependencias en manifiestos consumidores (`Ola 6.3` / `Ola 6.4`):**
   - _Propuesta gradual:_ Declarar `zod` en `scripts/package.json` y
     `@floripa-dignidade/context-snapshot-engine` + hermanos en `tests/package.json` junto con la
     actualización del lockfile.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\engines\context-snapshot-engine
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\tests\src\lib\engines\context-snapshot-engine\BuildGranularContextSnapshot.spec.ts
```
