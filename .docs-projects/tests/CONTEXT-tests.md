# CONTEXT-tests — Suite Espejo de Aseguramiento de Calidad (`tests`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `tests`
- **Archivo conceptual:** `.docs-projects/tests/CONTEXT-tests.md`
- **Paquete:** `@floripa-dignidade/qa-mirror` (`v1.1.0`, `private: true`, `type: "module"`,
  `sideEffects: false`, `main/types/exports: ./src/index.ts`)
- **Tags Nx:** `scope:qa`, `type:tool`, `platform:isomorphic`
- **Motor QA:** Jest `^30.0.2`, `@swc/jest ~0.2.38`, `jest-environment-jsdom ^30.0.2`,
  `@testing-library/react 16.3.0`, `@testing-library/dom 10.4.0`, `@testing-library/jest-dom 6.6.3`,
  `@types/jest ^30.0.0`.
- **Verificación (`pnpm`):**
  - `pnpm test:unit` / `pnpm exec nx test @floripa-dignidade/qa-mirror` (`@nx/jest:jest`,
    `tests/jest.config.ts`, `passWithNoTests: true`)
  - `pnpm exec nx test @floripa-dignidade/qa-mirror --codeCoverage`
  - `pnpm exec nx typecheck @floripa-dignidade/qa-mirror` (`tsc -p tests/tsconfig.lib.json`)
  - `pnpm exec nx lint @floripa-dignidade/qa-mirror` (`@nx/eslint:lint`)
  - `pnpm exec nx build @floripa-dignidade/qa-mirror` _(`@nx/js:swc`, actualmente roto por ausencia
    de `tests/src/index.ts`)_
- **Estándares aplicables:** OEDP-V18.1 (Source-First & Mirror Testing), ADR 0018 (Cero `baseUrl`),
  FD-STD-009 (`02_arquitectura_contexto_granular_y_consolidacion.md`), ISO/IEC 11179, ISO/IEC 25010,
  ISO/IEC 27001.

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Proveer la suite centralizada de aseguramiento de calidad mediante
  pruebas unitarias y de integración (_Mirror Testing_) físicamente aislada de `libs/` y `apps/`
  para mantener despliegues Vercel limpios, validando contratos Zod, invariantes de
  memoria/criptografía, transporte telemétrico offline, escudos anti-DoS y generación granular de
  contexto.
- **Lo que SÍ hace:**
  - Deriva dinámicamente `moduleNameMapper` desde `tsconfig.base.json` mediante el parser JSONC
    oficial de `typescript` (`tests/jest.config.ts`), resuelve imports relativos `.js`, mockea
    `.css` con `identity-obj-proxy` y transpilación aislada vía `@swc/jest` (`swcrc: false`,
    `configFile: false`, `commonjs`).
  - Ejecuta `6` suites espejo (`34` casos `it()` en total) `100%` offline con stubs deterministas
    (`fetch`, `localStorage`, `Worker`, `fakeTimers`, `webcrypto`, `IContextEnvironmentPort` en
    memoria) y aislamiento estático de módulo mediante `ResetTelemetryTransportStateAction`:
    - `GlobalBaseException.spec.ts` (`4` casos)
    - `ResolveCorrelationIdentifier.spec.ts` (`7` casos)
    - `TransmitClientTelemetryBatch.spec.ts` (`7` casos)
    - `LogTransportDriver.spec.ts` (`5` casos, `@jest-environment node`)
    - `ExtractTelemetryIngestBatch.spec.ts` (`6` casos, `@jest-environment node`)
    - `BuildGranularContextSnapshot.spec.ts` (`5` casos)
  - Configura cobertura objetivo (`80%` en branches, functions, lines, statements) sobre
    `libs/**/*.{ts,tsx}`.
- **Lo que NO hace:**
  - No ejecuta pruebas E2E contra navegador real (Playwright/Cypress) ni llamadas de red reales
    contra Supabase/Resend/WhatsApp/IA.
  - No cubre todavía `30` de los `33` workspaces Nx (`contracts`, `routing`,
    `environment-validator`, `analytics`, `resend-provider`, `shared/*`, `engines/*` restantes,
    `modules/*`, `apps/content-manager-system`, `tools`, `scripts`, ni rutas/APIs adicionales de
    `apps/floripa-dignidade`).
  - No posee punto de entrada `tests/src/index.ts`.

---

## 3. Convenciones e Invariantes Obligatorios

1. **Zero Contamination (`tests/README.md`):** Prohibido alojar archivos `*.spec.ts` o `*.test.ts`
   dentro de `libs/`; las suites espejo replican la jerarquía de `libs/` bajo `tests/src/lib/`.
2. **Aislamiento SWC en Jest (`tests/jest.config.ts`):** `@swc/jest` desactiva `.swcrc` raíz
   (`swcrc: false`, `configFile: false`) y emite `commonjs` para compatibilidad con
   `verbatimModuleSyntax: true` y Jest `30`.
3. **Importaciones Estáticas Uniformes (`@nx/enforce-module-boundaries`):** Todas las
   especificaciones que consumen un mismo paquete `@floripa-dignidade/*` emplean importación
   estática y reinicio de estado explícito (`ResetTelemetryTransportStateAction`), evitando mezclar
   `await import(...)` dentro del workspace.
4. **Resolución SSOT de alias:** `buildModuleNameMapperFromTsconfigBase()` lee `tsconfig.base.json`
   evitando duplicar alias a mano.
5. **Determinismo sin red ni disco real:** Las pruebas emplean puertos virtuales en memoria
   (`IContextEnvironmentPort`), `webcrypto` y relojes simulados (`jest.useFakeTimers()`).
6. **Segregación de entorno (`jsdom` vs `node`):** `jsdom` por defecto con
   `@testing-library/jest-dom`; pruebas Edge/WebCrypto puras declaran `@jest-environment node`.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`13` archivos)

```text
tests/
├── package.json (56) | project.json (46) | README.md (51)
├── jest.config.ts (140)
├── tsconfig.json (33) | tsconfig.lib.json (39) | tsconfig.spec.json (53)
└── src/lib/
    ├── core/
    │   ├── exceptions/
    │   │   └── GlobalBaseException.spec.ts (119)            # 4 casos: Error, Zod contract, Object.freeze, claves núcleo
    │   └── telemetry/
    │       ├── ResolveCorrelationIdentifier.spec.ts (94)    # 7 casos: UUID v4, Brand, trim, null/SQLi
    │       ├── TransmitClientTelemetryBatch.spec.ts (206)   # 7 casos: vacío, sin fetch, keepalive<=60KB, chunks 20, 500/red
    │       ├── LogTransportDriver.spec.ts (351)             # 5 casos: server vs browser, Merkle FIFO, 5s, 20-flush, hidden/online
    │       └── ExtractTelemetryIngestBatch.spec.ts (220)    # 6 casos: 413 UTF-8/content-length, 400, <=25 señales, polimórfico
    └── engines/
        └── context-snapshot-engine/
            └── BuildGranularContextSnapshot.spec.ts (343)   # 5 casos: 4 capas + 04-registro-historico, secretos/cuarentena, AI_HEALING_MINIMAL, degradación, ValidationException
```

### 4.2. Ficha Funcional por Aparato

#### A. Infraestructura de Ejecución y TypeScript (`jest.config.ts`, `tsconfig*.json`, `project.json`)

- **`jest.config.ts` (`140` líneas):** Expone `jestConfigurationSnapshot` (`CommonJS`) con
  `roots: ['<rootDir>/tests']`, mapper dinámico desde `tsconfig.base.json`, `@swc/jest` aislado,
  `cacheDirectory: '<rootDir>/.cache/jest'` y `coverageThreshold` global `80%`.
- **`tsconfig.json` (`33`) / `tsconfig.lib.json` (`39`) / `tsconfig.spec.json` (`53`):** Configuran
  herencia desde `../tsconfig.base.json` sin `baseUrl` y `noEmit: true`. `tsconfig.spec.json`
  incluye `src/**/*.spec.ts{,x}` con tipos de `jest`, `react`, `react-dom` y
  `@testing-library/jest-dom`.

#### B. Suites Espejo (`tests/src/lib/` — `6` suites, `34` casos)

- **`GlobalBaseException.spec.ts` (`119` líneas):** Verifica herencia, timestamp ISO,
  `ExceptionContractSchema`, sellado `Object.isFrozen` (`TypeError` al mutar) y protección de claves
  núcleo.
- **`ResolveCorrelationIdentifier.spec.ts` (`94` líneas):** Verifica preservación de UUID v4 /
  `CorrelationIdentifier`, `.trim()` y regeneración ante nulos, no-strings e inyecciones.
- **`TransmitClientTelemetryBatch.spec.ts` (`206` líneas):** Verifica retorno `true` en vacío,
  `false` sin `fetch`, umbral `keepalive <= 60_000` bytes UTF-8, partición `[20, 20, 5]` con
  correlación única y contención de `500`/red.
- **`LogTransportDriver.spec.ts` (`351` líneas):** Importa estáticamente desde
  `@floripa-dignidade/telemetry`, reinicia estado con `ResetTelemetryTransportStateAction()` en
  `beforeEach`/`afterEach` y usa `MockTelemetryWorker` con contador por caso
  (`activeWorkerCallCounterReference`). Verifica despacho PostgREST en servidor vs cola Merkle FIFO,
  debounce `5000 ms`, flush al llegar a `20` señales y retención/reintento `hidden` $\rightarrow$
  `online`.
- **`ExtractTelemetryIngestBatch.spec.ts` (`220` líneas):** Verifica en `Request` Edge real el
  escudo `413` (`content-length` y multibyte UTF-8 `> 64 KiB`), `400` (vacío, JSON inválido, `> 25`
  señales) y normalización congelada de señal única, array y sobre `{ signalsCollection }`.
- **`BuildGranularContextSnapshot.spec.ts` (`343` líneas):** Verifica con
  `createInMemoryEnvironmentPort` las `4` capas + hidratación desde
  `.docs/04-registro-historico/session-ledger.jsonl` tolerando líneas corruptas, redacción de
  secretos e ignorado de `.env`/diccionarios/cuarentena (`.docs/99-archivo-legado-para-purga`,
  `_docs`), modo `AI_HEALING_MINIMAL` JSON, degradación AST bajo presupuesto `4_000` y rechazo
  `ValidationException`.

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** Configuración Jest `30` + `@swc/jest` + `moduleNameMapper` dinámico desde
  `tsconfig.base.json`, y `6` suites espejo (`34` casos unitarios/integración en verde, incluyendo
  actualización de rutas `.docs/04-registro-historico/` en `BuildGranularContextSnapshot.spec.ts` y
  uniformidad de importación estática en `LogTransportDriver.spec.ts`).
- **`[PARCIAL]`** Cobertura del monorepo (`3` librerías + `1` helper de app de `33` workspaces Nx),
  manifiestos `package.json`/`project.json` y `tsconfig.spec.json`.
- **`[PROYECTADO]`** Ampliación progresiva de specs espejo para `contracts`, `routing`,
  `environment-validator`, `identity`, `newsletter`, `financial-ingestion-engine`,
  `impact-analytics-engine`, `adversarial-simulation-engine`, `ui-foundry`, `tools` y
  gateways/páginas de `apps/*`.

---

## 6. Dependencias y Flujo de Datos

- **Consume (en código real):**
  - `@floripa-dignidade/exceptions` _(declarada en `package.json`)_
  - `@floripa-dignidade/telemetry` _(omitida en `package.json`)_
  - `@floripa-dignidade/context-snapshot-engine` _(omitida en `package.json`)_
  - `apps/floripa-dignidade/src/app/api/telemetry/ingest/...` _(importación relativa con override
    ESLint)_
  - `typescript` (`jest.config.ts`, _omitida en `package.json`_), `identity-obj-proxy`
    (`jest.config.ts`, _omitida en `package.json`_), `jest`, `@swc/jest`, `@testing-library/*`,
    `node:crypto`, `node:path`.
- **Consumido por:** `pnpm test:unit`, `pnpm preflight`, CI (`.github/workflows/ci.yml`) y
  `BuildNxImpactGraph` (`context-snapshot-engine`).

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos en Nivelación de Build (Aparato 8/8)

- **Mezcla de importación estática y dinámica de `@floripa-dignidade/telemetry`:** Migrado
  `LogTransportDriver.spec.ts` a importación estática con `ResetTelemetryTransportStateAction()` en
  `beforeEach`/`afterEach`, eliminando los `3` avisos de `@nx/enforce-module-boundaries` en
  `ExtractTelemetryIngestBatch.spec.ts`, `ResolveCorrelationIdentifier.spec.ts` y
  `TransmitClientTelemetryBatch.spec.ts`.

### Desalineamientos Vivos Pendientes

1. **`[P0 — Build Roto]` `tests/src/index.ts` inexistente:**
   - _Hallazgo:_ `tests/package.json` (`main`, `types`, `exports`) y `tests/project.json`
     (`build.options.main`) apuntan a `tests/src/index.ts`, ausente en disco, haciendo fallar
     `nx build @floripa-dignidade/qa-mirror`.
   - _Propuesta gradual:_ Retirar el target `build` de `tests/project.json` (y `main`/`exports` de
     `tests/package.json`) al ser un runner QA, o crear un `tests/src/index.ts` mínimo de metadatos
     si CI exige `build`.
2. **`[P0 — Cobertura CI]` `coverageThreshold` `80%` global y desfase `coverageDirectory`:**
   - _Hallazgo:_ `jest.config.ts` exige `80%` global sobre todo `libs/**/*.{ts,tsx}` contando solo
     con `6` specs; además `coverageDirectory` (`coverage/tests`) difiere de `project.json`
     `outputs` (`coverage/tests/qa-mirror`).
   - _Propuesta gradual:_ Alinear `coverageDirectory` a `<rootDir>/coverage/tests/qa-mirror` y
     acotar temporalmente `collectCoverageFrom` a los módulos bajo prueba activa mientras se suman
     nuevas suites espejo.
3. **`[P1 — Dependencias faltantes y cruce de frontera en `ExtractTelemetryIngestBatch.spec.ts`]`:**
   - _Hallazgo:_ `tests/package.json` omite `@floripa-dignidade/telemetry`,
     `@floripa-dignidade/context-snapshot-engine`, `typescript` e `identity-obj-proxy`. Además,
     `ExtractTelemetryIngestBatch.spec.ts` reside en `tests/src/lib/core/telemetry/` pero importa
     `apps/floripa-dignidade` mediante `eslint-disable-next-line @nx/enforce-module-boundaries`.
   - _Propuesta gradual:_ Declarar las `4` dependencias omitidas en `devDependencies` de
     `tests/package.json` y reubicar `ExtractTelemetryIngestBatch.spec.ts` bajo
     `tests/src/apps/floripa-dignidade/api/telemetry/` (actualizando `BuildNxImpactGraph.ts` para
     descubrir specs bajo `tests/src/apps/`).
4. **`[P1 — Aislamiento del Singleton de Worker en `telemetry`]`:**
   - _Hallazgo:_ `TelemetryWorkerInstanceStore.ts` (`privateTelemetryWorkerInstance`) y
     `activeWorkerTransactionsMap` no son reiniciados aún por
     `ResetTelemetryTransportStateAction()`; mitigado en `LogTransportDriver.spec.ts` con
     `activeWorkerCallCounterReference`.
   - _Propuesta gradual:_ Exponer reinicio seguro de instancia Worker en
     `TelemetryWorkerInstanceStore.ts` y conectarlo en `ResetTelemetryTransportStateAction()`
     durante la Ola 2 (`libs/core/telemetry`).
5. **`[P2 — `tsconfig.spec.json`sin validar, CommonJS en ESM y`README.md` roto]`:**
   - _Hallazgo:_
     - `tests/project.json` `typecheck` ejecuta `tsc -p tests/tsconfig.lib.json` (sin `--noEmit` y
       con `outputs` en `dist/out-tsc/tests`), dejando `tests/tsconfig.spec.json` sin verificar en
       CI.
     - `tests/jest.config.ts` usa `require()`/`module.exports` bajo `"type": "module"`.
     - `tests/README.md` (`51` líneas) tiene el bloque ` ```bash ` sin cerrar (dejando
       `--codeCoverage` fuera del bloque) y conserva `OEDP-V10.0`, `Zenith`, `Búnker`,
       `Terreno Sagrado` y `Sovereign Paths`; `tests/tsconfig*.json` conserva `Búnker` y
       `SANEADO Zenith`.
   - _Propuesta gradual:_ Ejecutar `tsc -p tests/tsconfig.spec.json --noEmit` en `typecheck`, migrar
     `jest.config.ts` a `.cjs` o ESM nativo, reparar `README.md` y purgar términos legados.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

Para auditar o ampliar este workspace desde `_granular-snapshoots/targets-list.txt`
(`pnpm run granular`):

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\tests
```
