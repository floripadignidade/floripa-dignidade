# 01. ARQUITECTURA DE MONOREPO SOURCE-FIRST, RESOLUCIÓN TYPESCRIPT Y LÍMITES MODULARES NX

**Código:** ADR 0003 / ADR 0018 / OEDP-V18.1  
**Estado de Verificación:** AUDITADO CONTRA CÓDIGO REAL  
**Ámbito de Aplicación:** Todo el monorepo `floripa-dignidade` (`nx.json`, `pnpm-workspace.yaml`,
`tsconfig.base.json`, `tsconfig.json`, `eslint.config.mjs`, `package.json`,
`.github/workflows/ci.yml`, `apps/*`, `libs/*`, `scripts/`, `tests/`)  
**Normas de Referencia:** ISO/IEC/IEEE 42010 (Descripción Arquitectónica), ISO/IEC 25010
(Mantenibilidad y Modularidad), ISO/IEC 11179 (Nomenclatura Técnica), ISO/IEC 27001 (Seguridad en
Pipeline CI/CD).  
**Última Evidencia Auditada:** `2026-11-21` (`nx.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`,
`tsconfig.json`, `eslint.config.mjs`, `package.json`, `.github/workflows/ci.yml`, `jest.config.ts`,
`jest.preset.js`, `reports/conformance/workspace-conformance-audit-report.json`,
`libs/tools/src/lib/workspace-conformance/*`, y los `package.json`, `project.json`, `tsconfig*.json`
de los `33` workspaces)

---

## 1. Propósito Arquitectónico y Alcance

Este estándar define la topología física del monorepo **Floripa Dignidade**, la doctrina de
compilación y verificación de tipos **_Source-First_** sobre TypeScript `~5.9.2`, el sistema de
clasificación y fronteras modulares de **Nx `22.6.5`** y el gobierno determinista de dependencias
con **pnpm `10.26.1`**.

### 1.1. Absorción y Desautorización Documental (Cuarentena)

- **Documentos absorbidos y reemplazados definitivamente:**
  - `.docs/99-archivo-legado-para-purga/manifestos-deprecados/_manifiesto-de-resolucion-y-simplificacion.md`:
    Se integra la doctrina de simplicidad estructural (separación de responsabilidades entre Nx,
    `tsc --noEmit`, SWC/Turbopack y validación runtime con Zod), resolución directa desde código
    fuente y rutas relativas limpias sin extensión sintética `.js`, depurando metáforas informales
    heredadas.
  - `.docs/99-archivo-legado-para-purga/manifestos-deprecados/modern-typescript-resolution-standard.md`:
    Se integra la prohibición absoluta de `baseUrl` (ADR 0018) y el mapeo explícito hacia
    `./libs/.../src/index.ts`.
  - `.docs/99-archivo-legado-para-purga/manifestos-deprecados/module-boundaries.md`: Se integra el
    sistema tridimensional de etiquetas Nx (`scope:*`, `type:*`, `platform:*`), actualizando y
    corrigiendo la matriz de restricciones de dependencia contra las reglas reales ejecutadas por
    `eslint.config.mjs`.
- **Documentos desautorizados para purga directa sin absorción técnica:**
  - `.docs/99-archivo-legado-para-purga/manifestos-deprecados/zenith-architecture-standard.md`
    (`OEDP-V17.0`): Contradice la doctrina _Source-First_ vigente al exigir compilación compuesta
    (`composite: true`, `noEmit: false`, `declaration: true`, `emitDeclarationOnly: true`,
    `rootDir: "src"`, punteros hacia `dist/out-tsc/*.d.ts` y `references` cruzadas entre librerías),
    configuración causante de colisiones `TS6059`, `TS6305`, `TS6306`, `TS6310` y `TS2307`.
  - `.docs/99-archivo-legado-para-purga/manifestos-deprecados/architecture.md` (`v1.0.0`): Describe
    una topología obsoleta (`apps/blog-noticias`, `@floripa/core-logger`, `.eslintrc.json`,
    `.cache/i18n-dictionaries/`) sustituida por completo por la arquitectura actual de `33`
    workspaces.

---

## 2. Mapa Real de Implementación (Estado Verificado)

### 2.1. Estado de Cimientos del Monorepo

- `[IMPLEMENTADO]` **Orquestación pnpm y Node.js (`package.json` + `pnpm-workspace.yaml`):**
  - `packageManager`: `pnpm@10.26.1`; `engines`: `node >= 20.9.0`, `pnpm >= 10.0.0`.
  - `pnpm-workspace.yaml` declara `10` patrones de paquetes (`apps/*`, `libs/*`, `libs/core/*`,
    `libs/core/communication-providers/*`, `libs/engines/*`, `libs/modules/*`,
    `libs/modules/whatsapp/*`, `libs/shared/*`, `scripts`, `tests`), `autoInstallPeers: true` y
    `onlyBuiltDependencies` (`@parcel/watcher`, `@swc/core`, `esbuild`, `less`, `nx`, `sharp`,
    `unrs-resolver`).
- `[IMPLEMENTADO]` **Grafo Nx y Desactivación de Sincronización Compuesta (`nx.json`):**
  - `defaultBase: "main"`, caché habilitado en `build`, `@nx/next:build`, `typecheck`, `lint`,
    `@nx/eslint:lint`, `test`, `@nx/jest:jest` y `@nx/js:swc`.
  - `"@nx/next:build": { "dependsOn": [] }`: las aplicaciones Next.js `~16.1.7` compilan y
    transpilan directamente desde los archivos `.ts`/`.tsx` de `libs/*` (`transpilePackages`), sin
    ejecutar builds previos `@nx/js:swc`.
  - `sync`: `{ "applyChanges": false, "disabledTaskSyncGenerators": ["@nx/js:typescript-sync"] }`,
    bloqueando la inyección automática de `references` cruzadas incompatibles con `noEmit: true`.
- `[IMPLEMENTADO]` **Resolución _Source-First_ Raíz (`tsconfig.base.json` + `tsconfig.json`):**
  - `tsconfig.base.json` fija `target: "ES2022"`, `module: "esnext"`, `moduleResolution: "bundler"`,
    `jsx: "react-jsx"`, `strict: true`, `noEmit: true`, `isolatedModules: true`,
    `verbatimModuleSyntax: true`, `rootDir: "."`, ausencia total de `baseUrl` y **30 alias
    `@floripa-dignidade/*`** apuntando a `./libs/.../src/index.ts`.
  - `tsconfig.json` raíz extiende `./tsconfig.base.json` con `files: []`, `include: []`,
    `references: []` y patrón de respaldo `"@floripa-dignidade/*": ["./libs/*/src/index.ts"]`.
- `[IMPLEMENTADO]` **Gobierno Linter y Fronteras (`eslint.config.mjs`):**
  - Flat Config ESLint 9 con `@typescript-eslint/parser` (`projectService` + override sin
    `projectService` para archivos `*.config.*`), `@nx/enforce-module-boundaries`, `complexity: 10`,
    `max-lines: 1000`, `no-restricted-syntax` sobre `process.env` con `6` ámbitos exentos y
    nomenclatura ISO/IEC 11179.
- `[IMPLEMENTADO]` **Auditor de Conformidad (`libs/tools/src/lib/workspace-conformance/` +
  `reports/conformance/workspace-conformance-audit-report.json`):**
  - Audita los **`33/33` workspaces** (`isMonorepoFullyAlignedBoolean: true`, `0` violaciones
    registradas al `2026-11-19`) verificando `"type": "module"`, paridad de versiones `@nx/*`,
    tríada de tags `scope:*`/`type:*`/`platform:*`, `extends` relativo hacia `tsconfig.base.json`,
    ausencia de `baseUrl`, visibilidad de Project Service y ausencia de autorreferencias circulares.
- `[IMPLEMENTADO]` **Pipeline de Calidad CI (`.github/workflows/ci.yml`):**
  - Ejecuta en `push`/`pull_request` sobre `main`: detección `find` de cero emisiones residuales
    (`.d.ts`, `.map`, `.tsbuildinfo`) en `libs/`, `pnpm audit:workspace`, `pnpm format:check`,
    `pnpm weaver:build`, `pnpm exec nx affected -t lint typecheck test --parallel=2`, build de
    producción de apps afectadas y `pnpm audit:infrastructure` en `main`.
- `[PARCIAL]` **Homogeneidad de `tsconfig*.json`, `project.json` y `package.json` entre
  Workspaces:** Existen asimetrías entre los `tsconfig.app.json` de las dos aplicaciones,
  configuraciones heredadas en `social-media`, ausencia de target `lint` en `shared/design-system`,
  dependencias declaradas sin uso o omitidas en `package.json`, y un entrypoint roto en `tests/`
  (`tests/src/index.ts`).

### 2.2. Inventario Verificado de los 33 Workspaces del Monorepo

| #   | Nombre Oficial del Paquete                          | Ruta Real                                     | Tags Nx (`scope` · `type` · `platform`)                   | Targets en `project.json`                                      |
| :-- | :-------------------------------------------------- | :-------------------------------------------- | :-------------------------------------------------------- | :------------------------------------------------------------- |
| 1   | `@floripa-dignidade/content-manager-system`         | `apps/content-manager-system`                 | `scope:app` · `type:app` · `platform:node`                | `build`, `serve`, `lint`, `typecheck` (`--noEmit`)             |
| 2   | `@floripa-dignidade/floripa-dignidade`              | `apps/floripa-dignidade`                      | `scope:app` · `type:app` · `platform:web`                 | `build`, `serve`, `lint`, `typecheck` (`--noEmit`)             |
| 3   | `@floripa-dignidade/contracts`                      | `libs/contracts`                              | `scope:contracts` · `type:schema` · `platform:isomorphic` | `typecheck` (`--noEmit`), `lint`                               |
| 4   | `@floripa-dignidade/analytics`                      | `libs/core/analytics`                         | `scope:core` · `type:logic` · `platform:web`              | `build`, `typecheck`, `lint`                                   |
| 5   | `@floripa-dignidade/resend-provider`                | `libs/core/communication-providers/resend`    | `scope:core` · `type:data` · `platform:node`              | `build`, `typecheck`, `lint`                                   |
| 6   | `@floripa-dignidade/environment-validator`          | `libs/core/environment-validator`             | `scope:core` · `type:logic` · `platform:isomorphic`       | `build`, `typecheck`, `lint`                                   |
| 7   | `@floripa-dignidade/exceptions`                     | `libs/core/exceptions`                        | `scope:core` · `type:logic` · `platform:isomorphic`       | `build` (`skipTypeCheck`), `typecheck` (`--noEmit`), `lint`    |
| 8   | `@floripa-dignidade/routing`                        | `libs/core/routing`                           | `scope:core` · `type:logic` · `platform:isomorphic`       | `build`, `typecheck`, `lint`                                   |
| 9   | `@floripa-dignidade/telemetry`                      | `libs/core/telemetry`                         | `scope:core` · `type:core` · `platform:isomorphic`        | `build` (`skipTypeCheck`), `typecheck` (`--noEmit`), `lint`    |
| 10  | `@floripa-dignidade/adversarial-simulation-engine`  | `libs/engines/adversarial-simulation-engine`  | `scope:engines` · `type:tool` · `platform:node`           | `build`, `typecheck`, `lint`                                   |
| 11  | `@floripa-dignidade/context-snapshot-engine`        | `libs/engines/context-snapshot-engine`        | `scope:engines` · `type:tool` · `platform:node`           | `build`, `typecheck`, `lint`                                   |
| 12  | `@floripa-dignidade/data-ingestion-engine`          | `libs/engines/data-ingestion-engine`          | `scope:engines` · `type:data` · `platform:isomorphic`     | `build`, `typecheck`, `lint`                                   |
| 13  | `@floripa-dignidade/financial-ingestion-engine`     | `libs/engines/financial-ingestion-engine`     | `scope:engines` · `type:logic` · `platform:node`          | `build`, `typecheck` (`--noEmit`), `lint`                      |
| 14  | `@floripa-dignidade/health-analysis-engine`         | `libs/engines/health-analysis`                | `scope:engines` · `type:logic` · `platform:isomorphic`    | `build`, `typecheck`, `lint`                                   |
| 15  | `@floripa-dignidade/health-monitor`                 | `libs/engines/health-monitor`                 | `scope:engines` · `type:logic` · `platform:isomorphic`    | `build`, `typecheck`, `lint`                                   |
| 16  | `@floripa-dignidade/impact-analytics-engine`        | `libs/engines/impact-analytics-engine`        | `scope:engines` · `type:logic` · `platform:isomorphic`    | `build`, `typecheck`, `lint`                                   |
| 17  | `@floripa-dignidade/search-engine`                  | `libs/engines/search-engine`                  | `scope:engines` · `type:logic` · `platform:isomorphic`    | `build`, `typecheck`, `lint`                                   |
| 18  | `@floripa-dignidade/identity`                       | `libs/modules/identity`                       | `scope:modules` · `type:logic` · `platform:isomorphic`    | `build`, `typecheck`, `lint`                                   |
| 19  | `@floripa-dignidade/interaction-engine`             | `libs/modules/interaction-engine`             | `scope:modules` · `type:logic` · `platform:isomorphic`    | `build`, `typecheck`, `lint`                                   |
| 20  | `@floripa-dignidade/messaging-engine`               | `libs/modules/messaging-engine`               | `scope:modules` · `type:logic` · `platform:isomorphic`    | `build`, `typecheck`, `lint`                                   |
| 21  | `@floripa-dignidade/newsletter`                     | `libs/modules/newsletter`                     | `scope:modules` · `type:logic` · `platform:isomorphic`    | `build`, `typecheck`, `lint`                                   |
| 22  | `@floripa-dignidade/reputation-engine`              | `libs/modules/reputation-engine`              | `scope:modules` · `type:logic` · `platform:isomorphic`    | `build`, `typecheck`, `lint`                                   |
| 23  | `@floripa-dignidade/social-media`                   | `libs/modules/social-media`                   | `scope:modules` · `type:logic` · `platform:isomorphic`    | `build`, `typecheck` (`--noEmit`), `lint`                      |
| 24  | `@floripa-dignidade/territorial-engine`             | `libs/modules/territorial-engine`             | `scope:modules` · `type:logic` · `platform:isomorphic`    | `build`, `typecheck`, `lint`                                   |
| 25  | `@floripa-dignidade/whatsapp-communication-service` | `libs/modules/whatsapp/communication-service` | `scope:modules` · `type:logic` · `platform:isomorphic`    | `build`, `typecheck`, `lint`                                   |
| 26  | `@floripa-dignidade/shared-design-system`           | `libs/shared/design-system`                   | `scope:shared` · `type:logic` · `platform:isomorphic`     | `build`, `typecheck` _(sin `lint`)_                            |
| 27  | `@floripa-dignidade/shared-state-store`             | `libs/shared/state-store`                     | `scope:shared` · `type:logic` · `platform:web`            | `build`, `typecheck`, `lint`                                   |
| 28  | `@floripa-dignidade/shared-ui-contracts`            | `libs/shared/ui-contracts`                    | `scope:shared` · `type:schema` · `platform:isomorphic`    | `build` (`skipTypeCheck`), `typecheck` (`--noEmit`), `lint`    |
| 29  | `@floripa-dignidade/shared-ui-foundry`              | `libs/shared/ui-foundry`                      | `scope:shared` · `type:ui` · `platform:web`               | `build`, `typecheck` (`--noEmit`), `lint`                      |
| 30  | `@floripa-dignidade/shared-utility`                 | `libs/shared/utility`                         | `scope:shared` · `type:logic` · `platform:isomorphic`     | `build`, `typecheck`, `lint`                                   |
| 31  | `@floripa-dignidade/tools`                          | `libs/tools`                                  | `scope:tools` · `type:tool` · `platform:node`             | `build`, `typecheck` (`--noEmit`), `lint`                      |
| 32  | `@floripa-dignidade/scripts`                        | `scripts`                                     | `scope:tools` · `type:tool` · `platform:node`             | 12 runners `nx:run-commands`, `typecheck` (`--noEmit`), `lint` |
| 33  | `@floripa-dignidade/qa-mirror`                      | `tests`                                       | `scope:qa` · `type:tool` · `platform:isomorphic`          | `build`, `typecheck`, `test`, `lint`                           |

---

## 3. Reglas de Inviolabilidad, Contratos y Límites Modulares

### 3.1. Doctrina _Source-First_ y División de Responsabilidades

1. **Separación de Herramientas:**
   - **Nx (`22.6.5`):** Orquesta el grafo de dependencias, ejecuta tareas afectadas y aplica caché
     determinista.
   - **`tsc` (`~5.9.2`):** Actúa exclusivamente como verificador estático de tipos (`noEmit: true`,
     `composite: false`, `declaration: false`, `references: []`). Queda prohibido emitir `.d.ts`,
     `.js`, `.map` o `.tsbuildinfo` dentro de `libs/`, `scripts/` o `tests/`.
   - **SWC / Turbopack / Next.js (`~16.1.7`):** Transpilan directamente desde las fuentes
     `.ts`/`.tsx` en build de aplicaciones y paquetes.
   - **Zod (`^3.25.76`):** Única aduana de validación estructural en tiempo de ejecución.
2. **Prohibición de `baseUrl` e Importaciones Limpias (_Extensionless_):**
   - Queda prohibido declarar `"baseUrl"` en cualquier `tsconfig*.json` del repositorio (ADR 0018).
   - Toda ruta en `paths` de `tsconfig.base.json` debe iniciar con `./` y apuntar a
     `./libs/.../src/index.ts`.
   - Bajo `"moduleResolution": "bundler"` y `"verbatimModuleSyntax": true`, las importaciones
     relativas internas omiten extensiones (`.ts` o `.js`) y los imports exclusivos de tipos
     declaran `import type`.
3. **Encapsulamiento por Barril y Package Exports:**
   - Todo consumo entre workspaces emplea exclusivamente el alias `@floripa-dignidade/*` resuelto
     hacia su punto de entrada `src/index.ts` (prohibidas importaciones relativas cruzadas tipo
     `../../libs/...`).
   - Todo `package.json` de librería declara `"type": "module"`, `"sideEffects": false` y
     `"exports": { ".": { "types": "./src/index.ts", "import": "./src/index.ts", "default": "./src/index.ts" } }`
     (o `"./src/index.ts"` en `contracts`).

### 3.2. Matriz Oficial de Límites Modulares (`eslint.config.mjs`)

Todo workspace debe declarar en `project.json` la tríada obligatoria de etiquetas (`scope:*`,
`type:*`, `platform:*`). La regla `@nx/enforce-module-boundaries`
(`enforceBuildableLibDependency: false`) impone las siguientes restricciones verificadas en código:

#### Restricciones por Ámbito (`scope`)

| Etiqueta Origen   | Dependencias Permitidas (`onlyDependOnLibsWithTags`)                              | Regla Arquitectónica                                                               |
| :---------------- | :-------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------- |
| `scope:contracts` | `[]` _(ninguna librería)_                                                         | Nodo hoja puro de contratos Zod e interfaces nominales.                            |
| `scope:core`      | `scope:core`, `scope:contracts`                                                   | Infraestructura base; prohíbe importar `shared`, `engines`, `modules` o `apps`.    |
| `scope:shared`    | `scope:core`, `scope:shared`, `scope:contracts`                                   | Utilidades, diseño y UI transversal; prohíbe depender de `engines` o `modules`.    |
| `scope:engines`   | `scope:core`, `scope:shared`, `scope:engines`, `scope:contracts`                  | Motores algorítmicos y de IA agnósticos al dominio de negocio (`modules`).         |
| `scope:modules`   | `scope:core`, `scope:shared`, `scope:engines`, `scope:modules`, `scope:contracts` | Dominios de negocio; pueden componer capas inferiores y contratos.                 |
| `scope:qa`        | `scope:*`                                                                         | Suite espejo (`tests/`) autorizada a verificar cualquier librería bajo escrutinio. |
| `scope:tools`     | `scope:*`                                                                         | Herramientas CLI y auditores (`libs/tools`, `scripts`) con acceso transversal.     |
| `scope:app`       | `scope:*`                                                                         | Aplicaciones desplegables que ensamblan módulos, motores y UI.                     |

#### Restricciones por Tipo (`type`)

| Etiqueta Origen | Restricción Aplicada en `eslint.config.mjs`                                                      | Propósito                                                                          |
| :-------------- | :----------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------- |
| `type:schema`   | `onlyDependOnLibsWithTags: []`                                                                   | Contratos puros aislados de lógica, I/O y UI (`contracts`, `shared-ui-contracts`). |
| `type:data`     | `notDependOnLibsWithTags: ['type:ui']`                                                           | Impide fugas de componentes visuales dentro de adaptadores de datos o ingesta.     |
| `type:ui`       | `onlyDependOnLibsWithTags: ['type:ui', 'type:schema', 'type:core', 'type:shared', 'type:logic']` | Impide que capas presentacionales importen directamente `type:data` o `type:tool`. |

_(Excepción explícita en `allow` de ESLint: archivos de configuración raíz/app
`eslint.config._`, `next.config._`, `postcss.config._`, `tailwind.config._`)._

### 3.3. Reglas de Conformidad Estructural (`AuditWorkspaceConformance`)

1. Todo workspace bajo `apps/`, `libs/`, `scripts` o `tests` con `project.json` debe cumplir:
   - `package.json`: `"type": "module"` y versiones `@nx/*` sincronizadas con la raíz (`22.6.5`).
   - `project.json`: tríada completa de tags (`scope:*`, `type:*`, `platform:*`).
   - `tsconfig.json`: propiedad `extends` exactamente calculada hacia `tsconfig.base.json` (según
     profundidad relativa), ausencia de `baseUrl`, y presencia de `include` o `references` no vacíos
     para visibilidad del TypeScript Project Service en ESLint.
   - `tsconfig.lib.json`: ausencia de autorreferencia circular hacia `./tsconfig.lib.json`.
2. **Aislamiento de Pruebas y Cero Contaminación:** Toda especificación `.spec.ts`/`.spec.tsx`
   reside en `tests/` (`@floripa-dignidade/qa-mirror`), donde `tests/jest.config.ts` deriva
   dinámicamente `moduleNameMapper` leyendo `tsconfig.base.json` mediante el parser oficial
   `typescript` (sin duplicar alias a mano).

---

## 4. Brechas Detectadas entre Código y Estándar (Deuda Activa)

1. **`[BRECHA_DETECTADA]` Asimetrías y Duplicación en `tsconfig.app.json` y `tsconfig*.json`:**
   - `apps/floripa-dignidade/tsconfig.app.json` (`30` alias) y
     `apps/content-manager-system/tsconfig.app.json` (`28` alias) replican manualmente los `paths`
     de `tsconfig.base.json` (sobrescribiéndolos al definir `@/*`). El CMS omite
     `@floripa-dignidade/context-snapshot-engine` y `@floripa-dignidade/pmf-open-data-engine`,
     mantiene `"allowJs": true` y fija `"tsBuildInfoFile"` hacia
     `../../dist/out-tsc/apps/content-manager-system/tsconfig.app.tsbuildinfo`.
   - `apps/floripa-dignidade/tsconfig.json` declara `"index.d.ts"` inexistente y omite
     `"noEmit": true` explícito.
   - `tsconfig.base.json` conserva el alias puente legado `@floripa-dignidade/pmf-open-data-engine`
     apuntando a `data-ingestion-engine`.
   - `libs/modules/social-media/tsconfig.json` y `tsconfig.lib.json` omiten `"composite": false`,
     `"strict": true`, `"verbatimModuleSyntax": true`, `"isolatedModules": true` y conservan
     `"tsBuildInfoFile"` hacia `dist/out-tsc/`.
   - Variación de valores entre librerías: `libs/shared/ui-foundry/tsconfig.lib.json` usa
     `"module": "esnext"` en lugar de `"Preserve"`, `libs/core/exceptions/tsconfig.lib.json`
     conserva `../../../../dist` en `exclude`, y `libs/shared/state-store/tsconfig.lib.json` +
     `libs/modules/identity/tsconfig.lib.json` omiten `"src/**/*.json"` en `include`.
2. **`[BRECHA_DETECTADA]` Inconsistencias en `project.json` y Entrypoint Roto en `tests/`:**
   - `libs/shared/design-system/project.json` **carece de target `lint`** y no habilita
     `"cache": true` en `build` ni `typecheck`.
   - `22` workspaces declaran `"outputs": ["{workspaceRoot}/dist/out-tsc/..."]` en `typecheck` y
     ejecutan `tsc -p .../tsconfig.lib.json` sin `--noEmit` explícito (dependiendo solo de
     `tsconfig.lib.json`), mientras `11` workspaces sí pasan `--noEmit`.
   - `tests/package.json` (`main`/`types`/`exports`) y `tests/project.json` (`build.options.main`)
     apuntan a `tests/src/index.ts`, archivo inexistente en disco que provoca fallo en
     `nx build @floripa-dignidade/qa-mirror`; además `tests/project.json` `typecheck` ejecuta
     `tsc -p tests/tsconfig.lib.json`, dejando `tests/tsconfig.spec.json` sin validación directa.
3. **`[BRECHA_DETECTADA]` Desalineamiento de Dependencias en `package.json` y Cruces Potenciales de
   Frontera:**
   - **Dependencia cruzada ilegal sin uso:** `libs/engines/data-ingestion-engine/package.json`
     declara `"@floripa-dignidade/territorial-engine": "workspace:*"` (`scope:engines` hacia
     `scope:modules`), prohibida por `eslint.config.mjs` si llegara a importarse en código.
   - **Dependencias declaradas sin consumo en código:** `libs/modules/messaging-engine/package.json`
     incluye `@floripa-dignidade/shared-ui-foundry`; `libs/shared/ui-foundry/package.json` incluye
     `@floripa-dignidade/shared-state-store`; `libs/engines/context-snapshot-engine/package.json`
     incluye `@floripa-dignidade/contracts`; `libs/modules/interaction-engine/package.json` incluye
     `@floripa-dignidade/shared-utility`.
   - **Dependencias omitidas en `package.json` (expuestas al fallo bajo `pnpm` estricto sin
     _hoisting_):** `libs/contracts/package.json` omite `zod` (además de `sideEffects: false` y
     `nx.tags`); `libs/modules/identity/package.json` omite `@floripa-dignidade/contracts` y
     `@floripa-dignidade/shared-utility`; `scripts/package.json` omite `zod` (y exporta
     `./src/run-weaver.ts` con `sideEffects: false` pese a ejecutar `process.exit()`);
     `tests/package.json` omite `@floripa-dignidade/telemetry`,
     `@floripa-dignidade/context-snapshot-engine`, `typescript` e `identity-obj-proxy`.
   - **Ausencia de restricciones `platform:*` en `eslint.config.mjs`:**
     `@nx/enforce-module-boundaries` no restringe `platform:isomorphic` frente a `platform:node`,
     permitiendo acoplamientos como `libs/modules/newsletter` (`platform:isomorphic`) consumiendo
     `@floripa-dignidade/resend-provider` (`platform:node`) o `libs/modules/identity`
     (`platform:isomorphic`) usando `node:crypto`.
4. **`[BRECHA_DETECTADA]` Vacíos en Auditoría de Conformidad, CI y Higiene de Árbol:**
   - `AuditWorkspaceConformance.ts` utiliza `process.cwd()` en lugar de
     `ResolveWorkspaceRootDirectory()`; `ConformanceDimensionSchema` define `'ROOT_PATHS_SYMMETRY'`
     pero ningún átomo audita la simetría entre `tsconfig.base.json` y `tsconfig.app.json`, ni
     detecta divergencias de dependencias en `package.json` o `noEmit: false` dentro de
     `tsconfig.lib.json`.
   - `AuditWorkspaceTypeScriptConfig.ts` (`192` líneas) supera el umbral objetivo SRP (`<= 150`
     líneas); `.github/workflows/ci.yml` conserva el rótulo `(32/32)` en el paso 7 frente a `33/33`
     workspaces reales; persiste el directorio vacío `libs/engines/territorial/` y subcarpetas
     vacías en `contracts/`, `core/`, `health-analysis/` y `social-media/`.
   - Diversos archivos `tsconfig*.json`, `package.json` y `workspace-conformance` conservan en
     comentarios o descripciones los términos heredados `Zenith`, `Búnker`, `Soberano`, `Swarm` y
     `Aduana` `[DEUDA_NOMENCLATURA_PARA_PURGA]`.

---

## 5. Protocolo de Verificación Terminal (`pnpm`)

```bash
pnpm purge:emissions:ci
pnpm audit:workspace
pnpm format:check
pnpm exec nx run-many -t lint typecheck --parallel=1
pnpm exec nx graph --file=tmp/nx-graph.json
pnpm prepush:check
```

---

## 6. Mejoras Futuras e Implementación Gradual

1. **Saneamiento Inmediato de Dependencias y Targets Nx (Corto Plazo):**
   - Retirar `@floripa-dignidade/territorial-engine` de
     `libs/engines/data-ingestion-engine/package.json`, `@floripa-dignidade/shared-ui-foundry` de
     `messaging-engine/package.json` y demás dependencias sin uso en `src/`.
   - Declarar explícitamente las dependencias omitidas en `libs/contracts/package.json` (`zod`),
     `libs/modules/identity/package.json`, `scripts/package.json` (`zod`, corrigiendo `exports`) y
     `tests/package.json`.
   - Incorporar el target `lint` y `"cache": true` en `libs/shared/design-system/project.json`, y
     resolver el entrypoint/target `build` y `tsconfig.spec.json` en `tests/`.
2. **Unificación de `tsconfig*.json` y Retiro de Alias Puente (Mediano Plazo):**
   - Estandarizar `libs/modules/social-media/tsconfig*.json`,
     `libs/shared/ui-foundry/tsconfig.lib.json` y el uso uniforme de `--noEmit` en todos los
     `project.json` (eliminando `outputs` residuales hacia `dist/out-tsc/` en `typecheck`).
   - Retirar `@floripa-dignidade/pmf-open-data-engine` de `tsconfig.base.json` y
     `apps/floripa-dignidade/tsconfig.app.json` tras validar cero referencias, y alinear ambos
     `tsconfig.app.json` (evaluando heredar `paths` sin duplicación manual cuando Next.js/Turbopack
     lo soporte sin colisionar con `@/*`).
3. **Expansión de `AuditWorkspaceConformance` y Reglas `platform:*` (Mediano Plazo):**
   - Implementar la dimensión `ROOT_PATHS_SYMMETRY` para verificar paridad entre
     `tsconfig.base.json`, `apps/*/tsconfig.app.json` y `tests/jest.config.ts`, añadir validación de
     `noEmit: true` / ausencia de `baseUrl` en `tsconfig.lib.json`, adoptar
     `ResolveWorkspaceRootDirectory()` y atomizar `AuditWorkspaceTypeScriptConfig.ts` bajo `150`
     líneas.
   - Incorporar `depConstraints` para `platform:web` / `platform:isomorphic` frente a
     `platform:node` en `eslint.config.mjs` una vez separados los entrypoints `./server` de
     `newsletter`, `identity` y `shared-utility`.
4. **Higiene Estructural del Árbol y Purga Léxica (Largo Plazo):**
   - Eliminar el directorio stub vacío `libs/engines/territorial/`, actualizar el comentario `33/33`
     en `.github/workflows/ci.yml` y depurar las referencias léxicas heredadas en `package.json` y
     `tsconfig*.json`.

   ***
