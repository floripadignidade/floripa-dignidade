# 02. PROMPT GRANULAR: ACTUALIZACIÓN DE NÚCLEO MONOREPO, SOURCE-FIRST, LÍMITES NX Y MOTOR DE CONTEXTO GRANULAR

**Identificador:** FD-PROMPT-GRANULAR-02  
**Protocolo:** OEDP-V18.1  
**Prompt Maestro Padre:**
`.docs/05-prompts-actualizacion-ia/00_prompt_maestro_auditoria_documental.md`  
**Raíz Oficial del Monorepo:**
`C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade`

---

## 1. OBJETIVO Y ALCANCE DOCUMENTAL

Auditar, redactar y nivelar **uno a uno** los dos estándares técnicos residentes en
`.docs/01-arquitectura-tecnica/nucleo-monorepo/`, asegurando fidelidad total frente a Nx `22.6.5`,
pnpm `10.26.1`, TypeScript `~5.9.2` (_Source-First_), límites modulares en `eslint.config.mjs` y la
implementación física de `@floripa-dignidade/context-snapshot-engine`:

1. `.docs/01-arquitectura-tecnica/nucleo-monorepo/01_arquitectura_monorepo_source_first_y_limites_nx.md`
   _(Crear desde 0)_
   - **Absorbe de cuarentena:** `_manifiesto-de-resolucion-y-simplificacion.md`,
     `modern-typescript-resolution-standard.md` y `module-boundaries.md` (corrigiendo su matriz
     contra el `eslint.config.mjs` real).
   - **Desautoriza explícitamente para purga directa (sin absorber reglas obsoletas):**
     `zenith-architecture-standard.md` (compilación compuesta obsoleta con `composite: true` /
     `dist/out-tsc`) y `architecture.md` (topología v1.0.0 obsoleta).
2. `.docs/01-arquitectura-tecnica/nucleo-monorepo/02_arquitectura_contexto_granular_y_consolidacion.md`
   _(Actualizar)_
   - Reemplaza las marcas `[ESPECIFICACIÓN_BASE_POR_VERIFICAR]` por la topología real verificada de
     `libs/engines/context-snapshot-engine` y `scripts/src/`.

---

## 2. PRECONDICIÓN DE EVIDENCIA (SNAPSHOT GRANULAR OBLIGATORIO)

Antes de editar cualquiera de los 2 documentos objetivo, exige un snapshot granular actualizado
(`_granular-snapshoots/targets-list.txt`) con estas rutas exactas:

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\nx.json
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\tsconfig.base.json
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\tsconfig.json
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\pnpm-workspace.yaml
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\eslint.config.mjs
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\floripa-dignidade\tsconfig.app.json
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\content-manager-system\tsconfig.app.json
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\engines\context-snapshot-engine
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\scripts\src\generate-context-snapshot.ts
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\scripts\src\record-verbose-journal.ts
```

_(Si aún no dispones en sesión del inventario actualizado de los 33 `project.json` o `package.json`,
añade también `\reports\conformance\workspace-conformance-audit-report.json` y los archivos fuente
de `.docs/99-archivo-legado-para-purga/manifestos-deprecados/` correspondientes)._

---

## 3. LÍNEA BASE DE VERDAD Y BRECHAS VERIFICADAS EN CÓDIGO (OBLIGATORIO DOCUMENTAR)

1. **Doctrina _Source-First_ y Configuración TypeScript (`tsconfig.base.json`, `tsconfig.json`,
   `nx.json`, `pnpm-workspace.yaml`):**
   - `[IMPLEMENTADO]` `tsconfig.base.json`: `target: "ES2022"`, `module: "esnext"`,
     `moduleResolution: "bundler"`, `strict: true`, `noEmit: true`, `isolatedModules: true`,
     `verbatimModuleSyntax: true`, `rootDir: "."`, cero `baseUrl` y **30 alias
     `@floripa-dignidade/*`** apuntando a `./libs/.../src/index.ts`.
   - `[IMPLEMENTADO]` `nx.json`: desactiva `typescript-sync` (`applyChanges: false`,
     `disabledTaskSyncGenerators: ["@nx/js:typescript-sync"]`) y configura
     `"@nx/next:build": { "dependsOn": [] }`.
   - `[IMPLEMENTADO]` `pnpm-workspace.yaml`: 10 globs de paquetes cubriendo los **33 workspaces** (2
     apps, 1 `contracts`, 6 `core`, 8 `engines`, 8 `modules`, 5 `shared`, `tools`, `scripts`,
     `tests`).
   - `[BRECHA_DETECTADA]` `tsconfig.base.json` y `apps/floripa-dignidade/tsconfig.app.json`
     mantienen el alias puente `@floripa-dignidade/pmf-open-data-engine` hacia
     `data-ingestion-engine`; `apps/content-manager-system/tsconfig.app.json` omite
     `context-snapshot-engine` y `pmf-open-data-engine`, mantiene `allowJs: true` y
     `tsBuildInfoFile` en `../../dist/out-tsc/...`.
   - `[BRECHA_DETECTADA]` Existen dependencias declaradas en `package.json` sin consumo real o con
     cruce potencial de capas (`libs/engines/data-ingestion-engine/package.json` $\rightarrow$
     `territorial-engine`; `libs/modules/messaging-engine/package.json` $\rightarrow$
     `shared-ui-foundry`) y directorios vacíos residuales en `libs/`.

2. **Límites Modulares Reales (`eslint.config.mjs` vs. `module-boundaries.md` legado):**
   - `[IMPLEMENTADO]` `scope:contracts` $\rightarrow$ `[]`; `scope:core` $\rightarrow$
     `['scope:core', 'scope:contracts']`; `scope:shared` $\rightarrow$
     `['scope:core', 'scope:shared', 'scope:contracts']`; `scope:engines` $\rightarrow$
     `['scope:core', 'scope:shared', 'scope:engines', 'scope:contracts']`; `scope:modules`
     $\rightarrow$
     `['scope:core', 'scope:shared', 'scope:engines', 'scope:modules', 'scope:contracts']`;
     `scope:qa | scope:tools | scope:app` $\rightarrow$ `['scope:*']`; `type:data` bloquea
     `type:ui`; `type:schema` $\rightarrow$ `[]`.

3. **Motor de Contexto Granular (`libs/engines/context-snapshot-engine` y `scripts/src/`):**
   - `[IMPLEMENTADO]` 15 archivos fuente en `src/` bajo arquitectura hexagonal
     (`ports/ContextEnvironmentPort.ts`, `adapters/NodeContextEnvironmentAdapter.ts`,
     `constants/SnapshotIgnoreCatalog.ts`, `schemas/ContextSnapshot.schema.ts`,
     `journal/VerboseJournalManager.ts`, 8 átomos en `pipeline/`, `BuildGranularContextSnapshot.ts`,
     `index.ts`) + runners `generate-context-snapshot.ts` y `record-verbose-journal.ts`.
   - `[IMPLEMENTADO]` Compresión AST con TypeScript Compiler API
     (`ExtractTypeScriptAstSkeleton.ts`), redacción preventiva de 11 patrones de secretos
     (`RedactSensitiveSecrets.ts`) y resumen SQL/i18n/reportes (`SummarizeAuxiliaryArtifacts.ts`).
   - `[BRECHA_DETECTADA]` `NodeContextEnvironmentAdapter.ts` (`parseGitStatusPathsCollection`) y
     `record-verbose-journal.ts` no filtran `.cache/jest/`, `cache/jest/` ni `*.tsbuildinfo` al
     registrar deltas en `session-ledger.jsonl`.
   - `[BRECHA_DETECTADA]` `SnapshotIgnoreCatalog.ts` referencia las rutas legadas
     `.docs/manifestos`, `.docs/journal`, `.docs/BITACORA_HIDRATACION.md`; tras reorganizar
     `.docs/`, debe actualizarse para ignorar `.docs/99-archivo-legado-para-purga` y coordinar el
     traslado de `journal/` y `BITACORA_HIDRATACION.md` hacia `.docs/04-registro-historico/`.
   - `[BRECHA_DETECTADA]` `BuildGranularContextSnapshot.ts` (401 líneas),
     `record-verbose-journal.ts` (411 líneas), `ExtractTypeScriptAstSkeleton.ts` (330 líneas),
     `BuildNxImpactGraph.ts` (318 líneas) y varios átomos superan el objetivo SRP (`<= 150` líneas);
     `ContextSnapshot.schema.ts`, `README.md` y `project.json` conservan terminología heredada
     (`Sovereign`, `Zenith`, `Búnker`, `Aduana`, `Neural Sentinel`) o configuración residual en
     `dist/out-tsc`.

---

## 4. INSTRUCCIONES DE EJECUCIÓN PARA LA IA CONSUMIDORA

1. **Procesamiento Serial:** Redacta y entrega **un solo documento por turno** (`01_` primero, luego
   `02_`).
2. **Estructura Obligatoria:** Usa la plantilla de 6 secciones definida en
   `00_prompt_maestro_auditoria_documental.md` con etiquetas `[IMPLEMENTADO]`, `[PARCIAL]`,
   `[PROYECTADO]` y `[BRECHA_DETECTADA]`.
3. **Control de Cuarentena:** Al completar `01_`, autoriza el marcado en
   `04_checklist_nivelacion_documental_docs.md` de los 5 manifiestos correspondientes
   (`_manifiesto-de-resolucion-y-simplificacion.md`, `modern-typescript-resolution-standard.md`,
   `module-boundaries.md`, `zenith-architecture-standard.md`, `architecture.md`).

---

## 5. PROTOCOLO DE VERIFICACIÓN TERMINAL (`pnpm`)

```bash
pnpm audit:workspace
pnpm purge:emissions:ci
pnpm exec nx typecheck @floripa-dignidade/context-snapshot-engine
pnpm exec nx lint @floripa-dignidade/context-snapshot-engine
pnpm context:hydrate
```

---

## 6. MEJORAS FUTURAS E IMPLEMENTACIÓN GRADUAL

1. **Filtro de Caché en `record-verbose-journal.ts` y `NodeContextEnvironmentAdapter.ts` (Corto
   Plazo):** Excluir `.cache/`, `cache/`, `dist/`, `.next/` y `*.tsbuildinfo` al construir
   `apparatusDeltaCollection`.
2. **Sincronización de `SnapshotIgnoreCatalog.ts` y `VerboseJournalManager.ts` con la Nueva
   Jerarquía `.docs/` (Corto Plazo):** Excluir `.docs/99-archivo-legado-para-purga/` en snapshots
   automáticos y mover `.docs/journal/` y `.docs/BITACORA_HIDRATACION.md` dentro de
   `.docs/04-registro-historico/`.
3. **Unificación de `tsconfig.app.json` y Depuración de `project.json` (Mediano Plazo):** Heredar
   `paths` desde `tsconfig.base.json` sin colisionar con `@/*`, retirar el alias
   `@floripa-dignidade/pmf-open-data-engine` tras verificar cero usos y alinear los `project.json`
   de librerías a _Source-First_ puro.
4. **Atomización de `BuildGranularContextSnapshot.ts` y `record-verbose-journal.ts` (Mediano
   Plazo):** Pulverizar ambos archivos por debajo de `150` líneas purificando los términos heredados
   en `ContextSnapshot.schema.ts` y `README.md`.

---
