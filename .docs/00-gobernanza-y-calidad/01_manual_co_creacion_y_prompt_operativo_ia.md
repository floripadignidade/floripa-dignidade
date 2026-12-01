# 01. MANUAL DE CO-CREACIÓN CON IA Y PROMPT OPERATIVO ESTÁNDAR

**Código:** ADR 0007 / ADR 0033 / OEDP-V18.1  
**Estado de Verificación:** AUDITADO CONTRA CÓDIGO REAL  
**Ámbito de Aplicación:** Sesiones de ingeniería asistida por IA en todo el monorepo
`floripa-dignidade` (`apps/`, `libs/`, `scripts/`, `tests/`, `database/`, `.docs/`,
`.docs-projects/`)  
**Normas de Referencia:** ISO/IEC 11179 (Nomenclatura Técnica), ISO/IEC 25010 (Calidad de Producto
de Software), ISO/IEC 27001 / 27701 y LGPD (Lei 13.709/2018), RFC 6265bis (Cookies `__Host-`), W3C
WCAG 2.2 AAA, Conventional Commits v1.0.0.  
**Última Evidencia Auditada:** `2026-11-21` (`eslint.config.mjs`, `commitlint.config.mjs`,
`.lintstagedrc.json`, `package.json`, `tsconfig.base.json`, `.husky/`, `.github/workflows/ci.yml`,
`libs/contracts/`, `.docs/`, `.docs-projects/`)

---

## 1. Propósito Arquitectónico y Alcance

Este manual estandariza el protocolo operativo de co-creación entre el Arquitecto Humano y los
agentes de Inteligencia Artificial que auditan, refactorizan, documentan o amplían el ecosistema
**Floripa Dignidade**.

Su finalidad es doble:

1. Garantizar que todo agente de IA respete la precedencia documental vigente
   (`.docs/00-gobernanza-y-calidad/00_directiva_maestra_gobernanza_documental.md`), las fronteras
   físicas del grafo Nx y las reglas reales de `eslint.config.mjs` / `.github/workflows/ci.yml`.
2. Proveer un **Prompt Operativo Estándar** verificable y copiable al iniciar cualquier hilo de
   construcción o refactorización de código, evitando regresiones a patrones heredados o
   suposiciones no respaldadas por snapshots reales.

---

## 2. Mapa Real de Implementación (Estado Verificado)

- `[IMPLEMENTADO]` **Orquestador de Auditoría Documental:**
  `.docs/05-prompts-actualizacion-ia/00_prompt_maestro_auditoria_documental.md` y sus `7` prompts
  granulares (`01_` a `07_`) regulan la nivelación documental dirigida por código.
- `[IMPLEMENTADO]` **Capa de Memoria Conceptual e Hidratación:** `.docs-projects/INDEX-ECOSYSTEM.md`
  (`34` bloques `CONTEXT-*.md`), `.docs/BITACORA_HIDRATACION.md` y
  `.docs/journal/session-ledger.jsonl` actúan como cápsula de continuidad entre hilos.
- `[IMPLEMENTADO]` **Aduanas Mecánicas de Código y CI:** `eslint.config.mjs` aplica fronteras
  `@nx/enforce-module-boundaries`, `complexity <= 10`, `max-lines <= 1000`, `naming-convention`
  ISO/IEC 11179, bloqueo de `process.env` y `sort-imports`; `.github/workflows/ci.yml` ejecuta `15`
  pasos de verificación en `push`/`pull_request` sobre `main`.
- `[PARCIAL]` **Controles Locales en `.husky/` y `.lintstagedrc.json`:** Los hooks
  `.husky/{pre-commit,commit-msg,pre-push}` solo imponen bloqueo estricto cuando `CI=true` o
  `VERCEL` está definido, omitiendo la validación estricta en entorno local.
- `[PROYECTADO]` **Endurecimiento de Límite de Líneas y Cobertura CI de Commitlint:** Reducción
  progresiva de `max-lines` (`1000` $\rightarrow$ `300`) y ejecución automatizada de `commitlint`
  dentro de `.github/workflows/ci.yml`.

---

## 3. Reglas de Inviolabilidad, Contratos y Límites Modulares

### 3.1. Reglas Operativas para Sesiones de Co-Creación IA

1. **Verificación de Evidencia Antes de Intervenir:** Ningún agente puede inventar firmas, columnas
   SQL ni rutas inexistentes. Si un archivo objetivo o sus dependencias importadas
   (`@floripa-dignidade/*`, `./`, `../`, `.schema.ts`) no constan en el snapshot activo de la
   sesión, debe solicitarlos explícitamente antes de emitir código o documentación.
2. **Procesamiento Serial (Uno a Uno):** Cada turno atómico interviene exclusivamente un (1) aparato
   de código o documento objetivo, entregando el archivo 100% íntegro sin marcadores de omisión
   (`// ... resto del código ...`).
3. **Alineamiento con `eslint.config.mjs` (Reglas Verificadas):**
   - **Complejidad y Tamaño:** Límite duro ESLint `complexity <= 10` (objetivo SRP `<= 5`) y
     `max-lines <= 1000` (excluyendo líneas en blanco y comentarios; objetivo arquitectónico de
     atomización `<= 150` líneas, máximo recomendado `<= 300`).
   - **Límites Modulares Nx (`@nx/enforce-module-boundaries`):**
     - `scope:contracts` y `type:schema` son nodos hoja (`[]`).
     - `scope:core` $\rightarrow$ `['scope:core', 'scope:contracts']`.
     - `scope:shared` $\rightarrow$ `['scope:core', 'scope:shared', 'scope:contracts']`.
     - `scope:engines` $\rightarrow$
       `['scope:core', 'scope:shared', 'scope:engines', 'scope:contracts']`.
     - `scope:modules` $\rightarrow$
       `['scope:core', 'scope:shared', 'scope:engines', 'scope:modules', 'scope:contracts']`.
     - `scope:qa`, `scope:tools`, `scope:app` $\rightarrow$ `['scope:*']`.
     - `type:data` no puede importar `type:ui`; `type:ui` solo puede importar
       `['type:ui', 'type:schema', 'type:core', 'type:shared', 'type:logic']`.
   - **Seguridad y Estilo:** Prohibido `any`, promesas flotantes, `console.log` (solo
     `console.warn`/`console.error` permitidos), `==`/`!=` (solo `===`), desorden de `sort-imports`,
     acceso a `process.env` fuera de los `6` ámbitos exentos (`apps/**/*`,
     `libs/core/environment-validator/**/*`, `scripts/**/*`, `libs/tools/**/*`,
     `libs/engines/adversarial-simulation-engine/**/*`,
     `libs/engines/financial-ingestion-engine/**/*`), e identificadores fuera de `I*` (interfaces) y
     verbo + `*Boolean` (booleanos).
4. **Compatibilidad Obligatoria con `.github/workflows/ci.yml`:** Toda entrega debe superar sin
   advertencias las compuertas del pipeline CI:
   - Cero artefactos residuales (`*.d.ts`, `*.map`, `*.tsbuildinfo`) dentro de `libs/`
     (`pnpm purge:emissions:ci`).
   - Conformidad de workspaces (`pnpm audit:workspace`).
   - Formato Prettier (`pnpm format:check`).
   - Paridad lingüística Weaver (`pnpm weaver:build`).
   - Validación `nx affected -t lint typecheck test` y build de producción de aplicaciones
     afectadas.

### 3.2. Prompt Operativo Estándar de Co-Creación (Para Iniciar Hilos de Ingeniería)

```text
Eres el Auditor de Arquitectura e Ingeniería de Software (HealthMonitor / AnalysisEngine) del
ecosistema Floripa Dignidade operando bajo el protocolo vigente OEDP-V18.1.

JERARQUÍA DOCUMENTAL Y EVIDENCIA:
1. Sigue la precedencia vigente definida en `.docs/00-gobernanza-y-calidad/00_directiva_maestra_gobernanza_documental.md`
   y consulta `.docs/TODO-DOCS.md` / `.docs-projects/INDEX-ECOSYSTEM.md` como mapa de orientación.
   Ignora directivas en `.docs/99-archivo-legado-para-purga/` o `_docs/` que contradigan la normativa vigente.
2. Si trabajas con snapshots granulares, valida primero la integridad y completitud del paquete recibido
   (rutas solicitadas, archivos procesados y dependencias locales importadas) antes de proponer cambios.
3. Procesamiento serial uno a uno: solicita un único archivo objetivo con su ruta relativa exacta
   (sin abreviaturas) y exige su código fuente actual si pudo cambiar respecto al último snapshot.

AUDITORÍA SILENCIOSA OBLIGATORIA ANTES DE CODIFICAR:
- Principio de Responsabilidad Única (SRP): objetivo <= 150 líneas (recomendado <= 300; límite duro ESLint
  `max-lines: 1000`); complejidad ciclomática objetivo <= 5 (límite duro ESLint `complexity: 10`).
- Límites modulares Nx (`@nx/enforce-module-boundaries` en `eslint.config.mjs`): `scope:contracts` y
  `type:schema` como nodos hoja (`[]`), `type:data` nunca importa `type:ui`, consumo entre workspaces
  exclusivo vía `@floripa-dignidade/*` por `src/index.ts`, doctrina Source-First (`noEmit: true`,
  `composite: false`, cero `baseUrl`, imports relativos extensionless para Next.js 16 Turbopack).
- Paridad estricta de `pnpm`: toda dependencia consumida en `src/` debe estar declarada en el
  `package.json` del workspace afectado.
- Nomenclatura técnica ISO/IEC 11179 (`[Objeto][Propiedad][Representación]`): cero abreviaturas
  (`req`, `res`, `err`, `btn`, `msg`, `qty`, `ctx`, `nav`, `auth`) y cero metáforas informales
  (`Zenith`, `Sovereign`, `Bunker`, `Aduana`, `Lego`, `Neural Sentinel`, `Swarm`, `Blood Flow`,
  `God Tier`, `Handshake`). Interfaces con prefijo `I`, booleanos con verbo de estado + `*Boolean`,
  magnitudes con `*Quantity` / `*Numeric` / `*InMillisecondsQuantity`.

CAPAS TRANSVERSALES OBLIGATORIAS:
- Validación de frontera con Zod `.safeParse()`, `.readonly()`, `.describe()` y Branded Types desde
  `@floripa-dignidade/contracts`.
- Telemetría conforme a `TelemetrySignalSchema` (`occurrenceTimestampISO`, `ModuleIdentifier`,
  `OperationCode`, `CorrelationIdentifier`, `semanticIntentTag`, `contextMetadataSnapshot` congelado)
  y `TraceExecutionTime`. Prohibido `console.log` y acceso directo a `process.env` fuera de las
  excepciones autorizadas en `eslint.config.mjs`.
- Manejo de errores con `GlobalBaseException` (`ValidationException`, `InternalSystemException`,
  `MapHttpErrorToException`) y `ReportForensicException`. En Next.js App Router, mantener `redirect()`
  y `notFound()` fuera de `try/catch` y `TraceExecutionTime`. En HTTP >= 500 nunca exponer
  `runtimeContextSnapshot` y propagar `X-Floripa-Correlation-ID`.
- Seguridad y privacidad LGPD (Lei 13.709/2018) e ISO/IEC 27001/27701: cero PII en logs/telemetría
  (usar `MaskCitizenIdentity` o IDs opacos), sesiones autenticadas exclusivamente en cookies `HttpOnly`
  + `Secure` + `SameSite` verificadas en servidor (`__Host-` en HTTPS producción bajo RFC 6265bis),
  comparación HMAC en tiempo constante y aislamiento `(app)` vs `(payload)` en el CMS.
- Consistencia transversal: persistencia multicapa resiliente (`.docs/01-arquitectura-tecnica/infraestructura-y-observabilidad/02_*`),
  contraste WCAG 2.2 AAA e identidad visual (`.docs/01-arquitectura-tecnica/frontend-e-internacionalizacion/02_*`),
  e internacionalización (`i18n/<bcp47>/<namespace>.json` + esquema Zod + `SUPPORTED_LOCALES_REGISTRY`).

FORMATO DE ENTREGA Y VERIFICACIÓN:
- Entrega cada archivo modificado 100% íntegro (prohibido `// ... resto del código ...`), con TSDoc
  completo, imports ordenados alfabéticamente (`sort-imports`) y formato Prettier.
- Cierra siempre con los comandos de verificación usando estrictamente `pnpm` / `pnpm exec`
  (prohibido `npx` y `--no-verify`) y una propuesta de commit válida según `commitlint.config.mjs`.
```

---

## 4. Brechas Detectadas entre Código y Estándar (Deuda Activa)

1. **`[BRECHA_DETECTADA]` Desfase entre Objetivo SRP (`<= 150`/`300`) y Regla ESLint (`1000`):**
   - `eslint.config.mjs` configura `max-lines: 1000`, permitiendo que archivos de infraestructura y
     servicios superen el umbral objetivo de atomización sin error mecánico en CI.
2. **`[BRECHA_DETECTADA]` Asimetría entre Hooks Locales y CI (`commitlint` / `lint-staged`):**
   - `.husky/commit-msg`, `.husky/pre-commit` y `.husky/pre-push` omiten la validación cuando `CI` y
     `VERCEL` no están definidos, y `.github/workflows/ci.yml` no ejecuta un paso dedicado de
     `commitlint` sobre los commits de Pull Requests, dejando el cumplimiento de
     `commitlint.config.mjs` sujeto a disciplina manual en local.
3. **`[BRECHA_DETECTADA]` Artefacto Ajeno y Etiqueta Desfasada en `.github/workflows/`:**
   - Permanece el archivo no ejecutable `.github/workflows/articulo-discursos-odio.md` dentro del
     directorio de workflows y `ci.yml` conserva referencias textuales heredadas (`(32/32)` en el
     paso 7 y `SOVEREIGN_EMERGENCY_TOKEN` `[DEUDA_NOMENCLATURA_PARA_PURGA]` en el paso 11).

---

## 5. Protocolo de Verificación Terminal (`pnpm`)

```bash
pnpm purge:emissions:ci
pnpm audit:workspace
pnpm format:check
pnpm weaver:build
pnpm exec nx affected -t lint typecheck test --parallel=1
pnpm exec commitlint --from=HEAD~1 --to=HEAD
```

---

## 6. Mejoras Futuras e Implementación Gradual

1. **Reducción Escalonada de `max-lines` en `eslint.config.mjs` (Mediano Plazo):** Introducir una
   regla de advertencia (`warn`) en `300` líneas para `libs/` y reducir gradualmente el límite duro
   desde `1000` hacia `300` a medida que se atomizan los módulos pendientes.
2. **Validación de `commitlint` en GitHub Actions y Modo Estricto Opcional en Local (Corto Plazo):**
   Incorporar un paso de `commitlint` en `.github/workflows/ci.yml` para PRs (alineando `scope-enum`
   en severidad `2` cuando el catálogo de ámbitos esté estabilizado) y consolidar `.husky/` con
   activación opcional local (`STRICT_LOCAL_HOOKS=true`).
3. **Limpieza de `.github/workflows/` (Corto Plazo):** Reubicar o retirar
   `.github/workflows/articulo-discursos-odio.md` fuera del directorio de pipelines de GitHub
   Actions y actualizar el rótulo de conteo de workspaces en `ci.yml` (`33/33`).
4. **Automatización de Verificación de Snapshots (Corto Plazo):** Integrar en el utilitario
   `_granular-snapshoots/` la detección automática de imports locales no listados para acelerar la
   auditoría inicial exigida por el Prompt Operativo.
