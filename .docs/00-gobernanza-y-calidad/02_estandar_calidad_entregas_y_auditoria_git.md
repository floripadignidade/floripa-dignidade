# 02. ESTÁNDAR DE CALIDAD DE ENTREGAS, HIGIENE DE COMPILACIÓN Y AUDITORÍA GIT

**Código:** ADR 0008 / ADR 0027 / OEDP-V18.1  
**Estado de Verificación:** AUDITADO CONTRA CÓDIGO REAL  
**Ámbito de Aplicación:** Todo el monorepo `floripa-dignidade` (`.husky/`, `.lintstagedrc.json`,
`commitlint.config.mjs`, `.github/workflows/`, `package.json`,
`libs/tools/src/lib/maintenance-tools/`, `scripts/src/purge-rogue-emissions.ts`)  
**Normas de Referencia:** ISO/IEC 25010 (Mantenibilidad y Confiabilidad), ISO/IEC 27001 (Seguridad
en Control de Versiones y CI), ISO/IEC 11179 (Nomenclatura Técnica), Conventional Commits v1.0.0.  
**Última Evidencia Auditada:** `2026-11-21` (`.lintstagedrc.json`, `.husky/*`,
`.github/workflows/*`, `commitlint.config.mjs`, `package.json`, `eslint.config.mjs`,
`libs/tools/src/lib/maintenance-tools/*`, `scripts/src/purge-rogue-emissions.ts`)

---

## 1. Propósito Arquitectónico y Alcance

Este estándar consolida en una única norma vigente las reglas operativas de entrega de código,
refactorización incremental segura, higiene de artefactos compilados en el repositorio y compuertas
automatizadas de Git y CI/CD en **Floripa Dignidade**.

Absorbe y reemplaza definitivamente a los siguientes artefactos en cuarentena de
`.docs/99-archivo-legado-para-purga/`:

- `manifestos-deprecados/ai-interaction-protocol.md`
- `manifestos-deprecados/trace-refactoring-manifesto.md`
- `manifestos-deprecados/git-hooks-quality-shield.md`
- `notas-obsoletas/_NOTAS.MD` (reemplazado por `pnpm purge:emissions` / `pnpm purge:emissions:ci`)

---

## 2. Mapa Real de Implementación (Estado Verificado)

- `[IMPLEMENTADO]` **Escudo de Staging (`lint-staged` `^17.6.0` en `.lintstagedrc.json`):** Audita y
  formatea archivos preparados en escena (`eslint.js --fix --no-warn-ignored --max-warnings=0` +
  `prettier.cjs --write --ignore-unknown` para JS/TS; `prettier.cjs` para JSON/MD/CSS/HTML/YAML).
- `[IMPLEMENTADO]` **Gobernanza de Mensajes (`commitlint` `^21.2.4` en `commitlint.config.mjs`):**
  Exige Conventional Commits v1.0.0 (`11` tipos permitidos, cabecera `<= 100` caracteres, asunto en
  minúsculas sin punto final y catálogo de `28` ámbitos oficiales en severidad `1`).
- `[IMPLEMENTADO]` **Motor de Higiene _Source-First_ (`purge-rogue-emissions.ts` +
  `maintenance-tools`):** `ExecutePurgeOrchestrator` y `ExecuteRecursiveEmissionsPurge` eliminan
  `.js`, `.d.ts`, `.map` y `.tsbuildinfo` huérfanos en código fuente (`libs/` en modo `--ci` no
  interactivo), protegiendo `next-env.d.ts`, `jest.preset.js`, `*.config.*`, archivos ocultos y
  directorios de sistema.
- `[IMPLEMENTADO]` **Pipeline de Integración Continua (`.github/workflows/ci.yml`):** Ejecuta `15`
  compuertas en `push`/`pull_request` sobre `main`: historial completo,
  `pnpm install --frozen-lockfile`, detección `find` de cero emisiones en `libs/`,
  `pnpm audit:workspace`, `pnpm format:check`, `pnpm weaver:build`,
  `nx affected -t lint typecheck test`, build de producción de aplicaciones afectadas,
  `pnpm audit:infrastructure` en `main` y custodia de artefactos (`reports/`, `coverage/`).
- `[IMPLEMENTADO]` **Baterías de Verificación en `package.json`:** `preflight` (completa),
  `preflight:vercel` (omite `test:unit` durante builds de despliegue), `prepush:check`
  (`nx affected`), `audit:full` y `workspace:clean` (elimina `dist`, `.nx`, `tmp` preservando
  `reports/`).
- `[PARCIAL]` **Hooks Locales `.husky/` (`pre-commit`, `commit-msg`, `pre-push`):** Instalados por
  `"prepare": "husky"` (`^9.1.7`), pero configurados para ejecutarse **solo cuando `$CI = "true"` o
  `-n "$VERCEL"`**, omitiendo el bloqueo estricto en commits/pushes locales. Coexisten borradores no
  activos `.husky/{pre-commit,commit-msg,pre-push}.md` con protecciones adicionales.

---

## 3. Reglas de Inviolabilidad, Contratos y Límites Modulares

### 3.1. Protocolo de Refactorización y Calidad de Entregas (Serial & Holístico)

Toda modificación de código o refactorización atómica debe cumplir este ciclo estricto:

1. **Análisis de Radio de Impacto (Visión Sistémica):** Antes de editar un módulo, evaluar su
   impacto en límites Nx (`@nx/enforce-module-boundaries`), bundles cliente vs. servidor/Edge y
   pruebas espejo en `tests/`.
2. **Procesamiento Serial (Uno a Uno):** Se audita y entrega un único aparato objetivo por turno,
   verificando previamente su código fuente real en el snapshot vigente.
3. **Atomización SRP y Limpieza de Flujo:** Si un archivo mezcla validación, I/O, mapeo o
   presentación, se descompone en átomos puros (`complexity <= 10`, objetivo `<= 5`; objetivo
   `<= 150` líneas). Se aplica _Return Early_ y separación estricta de `redirect()`/`notFound()`
   fuera de `try/catch` en Next.js App Router.
4. **Inyección de Capas Transversales:** Validación Zod `.safeParse()`, telemetría
   `EmitTelemetrySignal` + `TraceExecutionTime` (`TelemetrySignalSchema`), excepciones
   `GlobalBaseException` + `ReportForensicException`, diccionarios `i18n/<locale>/<namespace>.json`
   sin literales fijos para UI/humanos y enmascaramiento PII bajo LGPD.
5. **Entrega Íntegra (Cero Elisiones):** Prohibido entregar fragmentos truncados
   (`// ... resto del código ...`). Todo archivo entregado debe ser 100% compilable, con TSDoc
   completo, `sort-imports` y formato Prettier.

### 3.2. Disciplina de Control de Versiones y Hooks Git

1. **Prohibición de Evasión (`--no-verify`):** Queda estrictamente prohibido usar
   `git commit --no-verify`, `git commit -n` o `git push --no-verify`.
2. **Prohibición de `npm` / `yarn` / `npx`:** Toda ejecución de scripts y herramientas en terminal,
   hooks y pipelines usa exclusivamente `pnpm` o `pnpm exec`.
3. **Protección de Secretos en Staging:** Queda terminantemente prohibido añadir al área de staging
   archivos `.env`, `.env.*` (salvo `.env.example`), `*.pem`, `*.p12` o `*.pfx`.
4. **Taxonomía Conventional Commits (`commitlint.config.mjs`):**
   - Formato obligatorio: `<tipo>(<ámbito-opcional>): <descripción-en-minúsculas>` (máx. `100`
     caracteres, sin punto final `.`).
   - Tipos autorizados: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`,
     `chore`, `revert`.
   - Ámbitos oficiales: `portal`, `cms`, `contracts`, `core`, `telemetry`, `exceptions`,
     `environment`, `routing`, `analytics`, `engines`, `identity`, `interaction`, `messaging`,
     `newsletter`, `reputation`, `territorial`, `whatsapp`, `design-system`, `ui-foundry`,
     `state-store`, `utility`, `tools`, `scripts`, `database`, `deps`, `release`, `infra`.

### 3.3. Higiene _Source-First_ y Purga de Emisiones Residuales

Queda prohibido el uso de comandos destructivos manuales del sistema operativo (como los antiguos
comandos batch de `_NOTAS.MD`). La limpieza de artefactos huérfanos en fuentes (`.js`, `.d.ts`,
`.map`, `.tsbuildinfo`) se realiza exclusivamente mediante:

- `pnpm purge:emissions:ci`: modo automático no interactivo en CI/preflight sobre `libs/`.
- `pnpm purge:emissions`: modo interactivo con confirmación y verificación física
  (`isPathWithinWorkspaceBoolean`) para evitar salidas fuera del monorepo.

---

## 4. Brechas Detectadas entre Código y Estándar (Deuda Activa)

1. **`[BRECHA_DETECTADA]` Hooks Locales `.husky/` Permisivos y Carga Deprecada:**
   - `.husky/pre-commit`, `.husky/commit-msg` y `.husky/pre-push` devuelven salida limpia cuando no
     existen `CI=true` ni `VERCEL`, desactivando en local el escudo anti-secretos, `lint-staged` y
     `commitlint`.
   - `.husky/commit-msg` y `.husky/pre-push` invocan `. "$(dirname -- "$0")/_/husky.sh"`, patrón
     deprecado que fallará en Husky v10 (`husky.sh` emite advertencia explícita).
   - Existen scripts paralelos no ejecutados (`.husky/pre-commit.md`, `.husky/commit-msg.md`,
     `.husky/pre-push.md`) que sí contienen el chequeo de `.env`/`.pem` en staging y la verificación
     de diccionarios compilados sin commit, pero no están activos en los hooks reales.
2. **`[BRECHA_DETECTADA]` `.lintstagedrc.json` con Rutas Directas `node ./node_modules/...`:**
   - En lugar de invocar `pnpm exec eslint` y `pnpm exec prettier`, apunta directamente a binarios
     internos en `./node_modules/`, lo cual diverge del mandato estricto `pnpm exec`.
3. **`[BRECHA_DETECTADA]` Pipeline CI (`.github/workflows/ci.yml`) y Carpeta de Workflows:**
   - `.github/workflows/ci.yml` no ejecuta `commitlint` sobre los commits de Pull Requests, dejando
     sin compuerta obligatoria en GitHub el formato Conventional Commits; mantiene `scope-enum` en
     severidad `1` (warning) en `commitlint.config.mjs`.
   - El paso 7 de `ci.yml` conserva la etiqueta `(32/32)` aunque el reporte actual cubre `33/33`
     workspaces, el paso 11 referencia `SOVEREIGN_EMERGENCY_TOKEN`
     `[DEUDA_NOMENCLATURA_PARA_PURGA]`, y dentro de `.github/workflows/` persiste el texto ajeno
     `articulo-discursos-odio.md` (`401` líneas).
4. **`[BRECHA_DETECTADA]` Higiene y Límites en `maintenance-tools` y `purge-rogue-emissions.ts`:**
   - `scripts/src/purge-rogue-emissions.ts` imprime el prefijo `[ZENITH SENTRY]`
     `[DEUDA_NOMENCLATURA_PARA_PURGA]`.
   - `ExecutePurgeOrchestrator.ts` (`168` líneas) usa `process.cwd()` en vez de
     `ResolveWorkspaceRootDirectory()`, y junto con `ExecuteRecursiveEmissionsPurge.ts` (`165`
     líneas) supera levemente el objetivo SRP de `<= 150` líneas.

---

## 5. Protocolo de Verificación Terminal (`pnpm`)

```bash
pnpm purge:emissions:ci
pnpm audit:workspace
pnpm format:check
pnpm weaver:build
pnpm prepush:check
pnpm preflight
pnpm exec commitlint --from=HEAD~1 --to=HEAD
```

---

## 6. Mejoras Futuras e Implementación Gradual

1. **Consolidación y Limpieza de `.husky/` y `.lintstagedrc.json` (Corto Plazo):**
   - Eliminar la línea deprecada `_/husky.sh` en `commit-msg` y `pre-push`.
   - Consolidar la lógica de `.husky/*.md` (bloqueo de secretos `.env`/`.pem` en staging y chequeo
     de sincronía de diccionarios Weaver) dentro de los hooks reales, activable en local vía bandera
     explícita (`STRICT_LOCAL_HOOKS=true` o por defecto en `pre-commit` y `commit-msg`).
   - Migrar `.lintstagedrc.json` de `node ./node_modules/...` hacia `pnpm exec`.
2. **Saneamiento de `.github/workflows/` y Cobertura CI de Commitlint (Corto Plazo):**
   - Retirar `.github/workflows/articulo-discursos-odio.md` fuera de `.github/workflows/`.
   - Añadir un paso en `ci.yml` para validar commits de Pull Requests con `pnpm exec commitlint` y
     promover `scope-enum` en `commitlint.config.mjs` de severidad `1` a `2`.
   - Actualizar el rótulo `33/33` en el paso 7 de `ci.yml`.
3. **Purga Semántica y Portabilidad en `maintenance-tools` (Mediano Plazo):**
   - Reemplazar `[ZENITH SENTRY]` por `[MAINTENANCE_SENTRY]` en
     `scripts/src/purge-rogue-emissions.ts` y adoptar `ResolveWorkspaceRootDirectory()` en
     `ExecutePurgeOrchestrator.ts`.

---
