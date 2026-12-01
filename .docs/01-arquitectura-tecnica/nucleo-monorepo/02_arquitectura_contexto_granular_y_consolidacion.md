# 02. ARQUITECTURA DE CONTEXTO GRANULAR, BITÁCORA VERBOSA Y CONSOLIDACIÓN DRY/SOLID/ISO

**Código:** FD-STD-009 / OEDP-V18.1  
**Estado de Verificación:** AUDITADO CONTRA CÓDIGO REAL  
**Ámbito de Aplicación:** `@floripa-dignidade/context-snapshot-engine`,
`@floripa-dignidade/scripts`, `@floripa-dignidade/telemetry`, `@floripa-dignidade/qa-mirror`,
`apps/floripa-dignidade`, `apps/content-manager-system`  
**Normas de Referencia:** ISO/IEC 25010 (Calidad de Producto de Software), ISO/IEC 11179
(Nomenclatura Técnica), ISO/IEC 27001 y LGPD (Lei 13.709/2018), ISO/IEC/IEEE 42010 (Descripción
Arquitectónica), ISO/IEC 12207 (Trazabilidad del Ciclo de Vida).  
**Última Evidencia Auditada:** `2026-11-21` (`libs/engines/context-snapshot-engine/*` [20 archivos],
`scripts/src/{generate-context-snapshot,record-verbose-journal}.ts`, `tests/README.md`,
`tests/src/**/*` [6 suites], `.docs/journal/session-ledger.jsonl`, `.docs/BITACORA_HIDRATACION.md`,
`libs/core/telemetry/src/{index,lib/logic/atomic/ResolveCorrelationIdentifier}.ts`,
`apps/floripa-dignidade/src/app/api/{telemetry/ingest,analytics/events}/*`,
`apps/floripa-dignidade/src/app/[locale]/logic/*`,
`libs/modules/messaging-engine/src/lib/logic/atomic/CalculatePresence*Signature.ts`, y barrels
`src/index.ts` de `environment-validator`, `routing`, `utility`, `search-engine`,
`messaging-engine`)

---

## 1. Propósito Arquitectónico y Alcance

Este estándar documenta y gobierna tres pilares operativos del monorepo **Floripa Dignidade**:

1. **Motor de Contexto Granular (`@floripa-dignidade/context-snapshot-engine`):** Compresor
   semántico hexagonal en `4` capas con extracción AST mediante la _TypeScript Compiler API_,
   expansión automática del radio de impacto sobre el grafo Nx, escudo preventivo contra filtración
   de credenciales y empaquetado determinista bajo presupuesto estricto de tokens.
2. **Bitácora Verbosa de Hidratación (`.docs/journal/session-ledger.jsonl` +
   `.docs/BITACORA_HIDRATACION.md`):** Memoria técnica _append-only_ validada por Zod para
   garantizar continuidad verificable entre sesiones de ingeniería asistida por IA.
3. **Programa de Consolidación DRY/SOLID sin Regresiones (Olas 0 a 3):** Hoja de ruta verificada
   para unificar utilidades duplicadas, completar la cobertura espejo en
   `@floripa-dignidade/qa-mirror` (`tests/`) y retirar gradualmente alias `@deprecated` o
   terminología heredada.

_(Alineación con el entorno base: `Nx 22.6.5`, `pnpm 10.26.1`, `TypeScript ~5.9.2`, `Zod ^3.25.76`,
`Next.js ~16.1.7`, `React ^19.0.0`, `Payload CMS ^3.84.1`, `33/33` workspaces conformantes y
doctrina Source-First detallada en
`.docs/01-arquitectura-tecnica/nucleo-monorepo/01_arquitectura_monorepo_source_first_y_limites_nx.md`)._

---

## 2. Mapa Real de Implementación (Estado Verificado)

### 2.1. Motor de Contexto Granular y Runners CLI

- `[IMPLEMENTADO]` **Workspace `@floripa-dignidade/context-snapshot-engine`
  (`libs/engines/context-snapshot-engine`, `v1.0.0`, `15` archivos fuente en `src/`):**
  - **Arquitectura Hexagonal y Contratos:** `ports/ContextEnvironmentPort.ts`
    (`IContextEnvironmentPort`, `IContextFileSystemPort`, `IGitContextSnapshot`),
    `adapters/NodeContextEnvironmentAdapter.ts` (`node:fs`, `git` CLI con timeout `5000 ms`,
    `@nx/devkit` `createProjectGraphAsync`), y `schemas/ContextSnapshot.schema.ts` (contratos Zod
    `.readonly()` para solicitudes, esqueletos AST, compuertas de verificación, entradas de bitácora
    y artefactos finales).
  - **Catálogo SSOT y Redacción de Secretos:** `constants/SnapshotIgnoreCatalog.ts` define listas de
    exclusión de directorios/prefijos/extensiones, ratio de `3.8` caracteres por token y `11`
    expresiones regulares ejecutadas por `pipeline/RedactSensitiveSecrets.ts` (`PEM_PRIVATE_KEY`,
    `GOOGLE_API_KEY`, `GOOGLE_AUTH_KEY`, `HUGGING_FACE_TOKEN`, `RESEND_API_KEY`,
    `AWS_ACCESS_KEY_IDENTIFIER`, `SUPABASE_SECRET_KEY`, `META_WHATSAPP_ACCESS_TOKEN`,
    `JWT_OR_BEARER_TOKEN`, `HTTP_AUTHORIZATION_BEARER`, `POSTGRES_CREDENTIALS_URI`).
  - **Pipeline de 8 Átomos y Orquestador:** `DiscoverMonorepoFiles.ts`, `BuildNxImpactGraph.ts`
    (resuelve `--focus`, rutas `/[locale]/*`, dependencias salientes según
    `dependencyDepthQuantity`, consumidores inversos a `1` salto y pruebas espejo en `tests/`),
    `ExtractTypeScriptAstSkeleton.ts`, `SummarizeAuxiliaryArtifacts.ts`,
    `ClassifyAndBuildSnapshotCandidates.ts`, `PrioritizeAndPackWithinBudget.ts` (tier `0..3` +
    degradación de `.ts`/`.tsx` desbordados a esqueleto AST), `RenderContextSnapshotOutput.ts` y
    `BuildGranularContextSnapshot.ts` (bajo `TraceExecutionTime` y emisión SRE).
  - **Gestor de Bitácora (`journal/VerboseJournalManager.ts`):** `ReadVerboseJournalEntries`,
    `RenderVerboseJournalMarkdown` y `AppendVerboseJournalEntry` con redacción preventiva de
    secretos antes de persistir `.docs/journal/session-ledger.jsonl` y regenerar
    `.docs/BITACORA_HIDRATACION.md`.
- `[IMPLEMENTADO]` **Disparadores CLI en `@floripa-dignidade/scripts`:**
  - `scripts/src/generate-context-snapshot.ts` (`pnpm context:hydrate`, `pnpm context:snapshot`,
    `pnpm context:skeleton`) con banderas `--mode`, `--format`, `--focus`, `--depth`,
    `--no-affected`, `--no-docs`, `--max-tokens`, `--objective`, `--output`.
  - `scripts/src/record-verbose-journal.ts` (`pnpm journal:log`) con captura interactiva TTY
    (`readline/promises`) y modo declarativo `--non-interactive`.
- `[IMPLEMENTADO]` **Red de Pruebas Espejo en `@floripa-dignidade/qa-mirror` (`tests/src/`, `6`
  suites, `34` casos verificados):**
  - `tests/src/lib/core/exceptions/GlobalBaseException.spec.ts` (`4` casos): identidad,
    `ExceptionContractSchema`, sellado `Object.isFrozen` y protección de claves núcleo.
  - `tests/src/lib/core/telemetry/ResolveCorrelationIdentifier.spec.ts` (`7` casos): UUID v4
    nominal, _trimming_, nulos, tipos inválidos e intentos de inyección SQL.
  - `tests/src/lib/core/telemetry/TransmitClientTelemetryBatch.spec.ts` (`7` casos): lote vacío,
    ausencia de `fetch`, umbral `keepalive` (`<= 60_000` bytes UTF-8), fragmentación en sub-lotes de
    `20` señales, HTTP `500` y errores de red.
  - `tests/src/lib/core/telemetry/LogTransportDriver.spec.ts` (`5` casos, `@jest-environment node`):
    asimetría servidor PostgREST vs navegador, cadena Merkle FIFO en Web Worker simulado, debounce
    `5000 ms`, vaciado al llegar a `20` señales y recuperación `visibilitychange: hidden`
    $\rightarrow$ `online`.
  - `tests/src/lib/core/telemetry/ExtractTelemetryIngestBatch.spec.ts` (`6` casos,
    `@jest-environment node`): escudo anti-DoS `64 KiB` (`content-length` y UTF-8 multibyte ->
    `413`), cuerpo vacío/JSON inválido/`> 25` señales (`400`) y normalización polimórfica.
  - `tests/src/lib/engines/context-snapshot-engine/BuildGranularContextSnapshot.spec.ts` (`5`
    casos): adaptador virtual `IContextEnvironmentPort` en memoria validando las `4` capas, elisión
    AST, redacción de credenciales, modo `AI_HEALING_MINIMAL` JSON (`16_000` tokens + consumidores
    inversos + tests espejo), degradación por presupuesto (`4_000`) y `ValidationException`.

### 2.2. Avance Real de las Olas de Consolidación DRY/SOLID

- **OLA 0 — Cimiento de Contexto, Hidratación y Bitácora:**
  - `[IMPLEMENTADO]` Motor `context-snapshot-engine`, runners CLI y saneamiento manual de `66` rutas
    `.cache/jest/` en `.docs/journal/session-ledger.jsonl`.
  - `[PARCIAL]` Pendiente automatizar la exclusión de cachés Jest en la captura Git de
    `record-verbose-journal.ts` y migrar la ubicación física de `journal/` y
    `BITACORA_HIDRATACION.md` hacia `.docs/04-registro-historico/`.
- **OLA 1 — Observabilidad SRE Íntegra y Red de Pruebas Espejo:**
  - `[IMPLEMENTADO]` Centralización de `ResolveCorrelationIdentifier` en
    `@floripa-dignidade/telemetry`.
  - `[IMPLEMENTADO]` Gateways Edge `POST /api/telemetry/ingest` (`64 KiB`, `<= 25` señales hacia
    `system_telemetry_logs`) y `POST /api/analytics/events` (`16 KiB`, digest SHA-256 de
    `userIdentifier` y redacción PII recursiva hasta profundidad `4`).
  - `[PARCIAL]` Cobertura espejo activa en `3` librerías + `1` helper de app (`6` suites, `34`
    casos), faltando los demás workspaces y correcciones de `tests/`. Remediación de emisiones
    periféricas en módulos secundarios en progreso.
- **OLA 2 — Unificación DRY / SOLID de Motores Duplicados:**
  - `[PROYECTADO]` Consolidación de cargadores i18n (`LoadFrontpageDictionaries`,
    `LoadNavigationHeaderDictionary` y `7` rutas adicionales en `apps/floripa-dignidade`) y
    constructores SEO (`Build*Metadata.ts`) mediante factoría genérica compatible con análisis
    estático de Turbopack.
  - `[PROYECTADO]` Factoría unificada para resolvedores de diccionario en `health-analysis` y
    `health-monitor`.
  - `[PROYECTADO]` Retiro del archivo duplicado `CalculatePresenceSovereignSignature.ts`
    `[DEUDA_NOMENCLATURA_PARA_PURGA]` en `libs/modules/messaging-engine`, consolidando sobre
    `CalculatePresenceStateSignature.ts`.
  - `[PROYECTADO]` Reducción de duplicación de `paths` en `apps/*/tsconfig.app.json`.
- **OLA 3 — Purga de Legado, Higiene Estructural y Cierre Funcional:**
  - `[IMPLEMENTADO]` Rutas `/[locale]/prensa`, `/[locale]/denuncia` y `POST /api/analytics/events`.
  - `[PROYECTADO]` Retiro verificado de alias `@deprecated` aún exportados
    (`ValidateEnvironmentAduana`, `SovereignEmergencyTokenSchema`, `MaskSovereignIdentity`,
    `TransformToSovereignBinary`, `GenerateSovereignStoragePath`,
    `ClearSovereignTelemetryVaultAction`, `ManageSovereignMembership`,
    `SovereignAuthorityRoleLiteral`, `ROUTING_TRACE_TTL_MILLISECONDS`,
    `LegacySearchAuthorityRoleAliasSchema`, `CITIZEN_ANONYMOUS` `[DEUDA_NOMENCLATURA_PARA_PURGA]`) y
    depuración de directorios vacíos en `libs/`.

---

## 3. Reglas de Inviolabilidad, Contratos y Límites Modulares

### 3.1. Topología Interna Verificada de `@floripa-dignidade/context-snapshot-engine`

```text
libs/engines/context-snapshot-engine/src/
├── index.ts                                  # Barril único (v1.0.0)
└── lib/
    ├── BuildGranularContextSnapshot.ts       # Orquestador maestro bajo TraceExecutionTime
    ├── schemas/
    │   └── ContextSnapshot.schema.ts         # Request, Artifact, AST Skeleton y VerboseJournalEntry
    ├── constants/
    │   └── SnapshotIgnoreCatalog.ts          # Exclusiones SSOT, 11 regex de secretos y ratio 3.8 chars/tok
    ├── ports/
    │   └── ContextEnvironmentPort.ts         # Puertos hexagonales FS, Git y Grafo Nx (DIP)
    ├── adapters/
    │   └── NodeContextEnvironmentAdapter.ts  # Implementación Node.js + git CLI + @nx/devkit
    ├── journal/
    │   └── VerboseJournalManager.ts          # Lectura, renderizado y append en session-ledger.jsonl
    └── pipeline/
        ├── DiscoverMonorepoFiles.ts          # Descubrimiento determinista y clasificación por workspace
        ├── BuildNxImpactGraph.ts             # Expansión --focus, dependencias Nx y pruebas espejo
        ├── RedactSensitiveSecrets.ts         # Neutralización preventiva de credenciales (ISO 27001)
        ├── ExtractTypeScriptAstSkeleton.ts   # Compresión AST vía TypeScript Compiler API
        ├── SummarizeAuxiliaryArtifacts.ts    # Resumen SQL DDL, claves i18n JSON y reportes
        ├── ClassifyAndBuildSnapshotCandidates.ts # Ruteo hacia Capa 0 / Capa 2 / Capa 3
        ├── PrioritizeAndPackWithinBudget.ts  # Empaquetado por prioridad y degradación AST
        └── RenderContextSnapshotOutput.ts    # Emisor textual de 4 capas y comandos de expansión
```

### 3.2. Fronteras Nx y Seguridad de Ejecución

1. **Aislamiento Node-Only (`["scope:engines", "type:tool", "platform:node"]`):** El motor puede ser
   invocado desde `scripts/` (`scope:tools`) y motores de servidor (`health-analysis`,
   `adversarial-simulation-engine`), quedando vedado en bundles web cliente de `apps/*`.
2. **Inyección de Puertos (DIP):** Todo acceso a disco, Git y `@nx/devkit` pasa por
   `IContextEnvironmentPort`, garantizando ejecución de pruebas en memoria sin efectos secundarios.
3. **Escudo Preventivo de Secretos (ISO/IEC 27001 / LGPD):** Tanto
   `ClassifyAndBuildSnapshotCandidates` como `AppendVerboseJournalEntry` ejecutan
   `RedactSensitiveSecrets` antes de empaquetar o escribir en disco; adicionalmente
   `DiscoverMonorepoFiles` bloquea archivos `.env*` (salvo `.env.example`), lockfiles y diccionarios
   compilados redundantes.
4. **Arquitectura de Revelación Progresiva en 4 Capas:**
   - **Capa 0 (Cápsula de Hidratación y Salud):** Metadatos Git, últimas `N` sesiones de bitácora
     (`3` en modo estándar, `1` en `AI_HEALING_MINIMAL`) y pulso escalar de `reports/`.
   - **Capa 1 (Topología y Grafo Nx):** Conteo de archivos indexados por workspace y aristas
     internas de `@nx/devkit`.
   - **Capa 2 (Esqueleto AST Semántico y Resúmenes Auxiliares):** Conserva JSDoc, imports internos
     `@floripa-dignidade/*`, `export`, `interface`, `type`, esquemas Zod (`*Schema`) completos y
     constantes `<= 25` líneas; elide cuerpos de funciones/clases (`/* [BODY_ELIDED: N lines] */` /
     `/* [CLASS_MEMBERS_ELIDED] */`), resumiendo `.sql` (DDL) e `i18n/*.json` (claves hoja).
   - **Capa 3 (Foco Quirúrgico):** Código fuente completo de `--focus`, cambios Git activos
     (`--affected`), contratos/barriles dependientes y consumidores inversos a `1` salto más sus
     pruebas espejo en `tests/`; si un `.ts`/`.tsx` de foco excede el presupuesto restante
     (`maximumTokenBudgetQuantity`), se degrada automáticamente a su esqueleto AST.

### 3.3. Reglas de Consolidación Segura (Strangler Fig + Pruebas de Caracterización)

1. **Caracterización Previa:** Ningún módulo productivo se unifica sin pruebas espejo previas en
   `tests/src/` cubriendo rutas nominales, rechazos Zod y fallbacks.
2. **Compatibilidad con Turbopack:** Al consolidar cargadores i18n en `apps/floripa-dignidade`, los
   bloques `import(...)` dinámicos con literales estáticos deben permanecer analizables en tiempo de
   compilación (inyectando lambdas desde cada ruta hacia la factoría compartida).
3. **Protocolo de Consumo para IA:** Leer Capa 0 y Capa 1 antes de operar sobre Capa 3; solicitar
   expansión explícita (`pnpm context:snapshot --focus=<ruta>`) para cualquier archivo elidido en
   Capa 2 necesario para un diagnóstico; registrar hitos de cierre mediante `pnpm journal:log`.

---

## 4. Brechas Detectadas entre Código y Estándar (Deuda Activa)

1. **`[BRECHA_DETECTADA]` Defecto de Truncamiento Git y Ruido de Caché en Hidratación:**
   - `NodeContextEnvironmentAdapter.ts` (`runGitCommandSafelyAction`) ejecuta `stdout.trim()`,
     eliminando el espacio inicial de la primera fila de `git status --porcelain` (ej. `" M ruta"`
     $\rightarrow$ `"M ruta"`). Al aplicar luego `lineLiteral.slice(3)` en
     `parseGitStatusPathsCollection`, se recorta el primer carácter de esa primera ruta, impidiendo
     su emparejamiento con `--affected`.
   - Ni `NodeContextEnvironmentAdapter.ts` ni `scripts/src/record-verbose-journal.ts`
     (`parseDeltaCollection`) filtran rutas `.cache/`, `cache/`, `dist/`, `.next/` o `*.tsbuildinfo`
     al capturar deltas de Git, exponiendo a `.docs/journal/session-ledger.jsonl` a contaminación
     recurrente.
2. **`[BRECHA_DETECTADA]` Desalineación Documental en `SnapshotIgnoreCatalog.ts` y
   `VerboseJournalManager.ts`:**
   - `SnapshotIgnoreCatalog.ts` ignora `.docs/manifestos` (carpeta heredada), pero aún no excluye
     `.docs/99-archivo-legado-para-purga/` ni `_docs/`, y tampoco otorga tratamiento de prioridad a
     `.docs-projects/` (cuyos `CONTEXT-*.md` quedan truncados a `12` líneas en
     `SummarizeAuxiliaryArtifacts.ts`).
   - `VerboseJournalManager.ts` mantiene las rutas `.docs/journal/session-ledger.jsonl` y
     `.docs/BITACORA_HIDRATACION.md` fuera de `.docs/04-registro-historico/`, y
     `ReadVerboseJournalEntries` ejecuta `JSON.parse` sin `try/catch` individual por línea.
3. **`[BRECHA_DETECTADA]` Complejidad de Tamaño SRP (`> 150` líneas), Formatos y Dependencias en
   Motor/Runners:**
   - Superan el objetivo SRP de `150` líneas: `scripts/src/record-verbose-journal.ts` (`411`),
     `BuildGranularContextSnapshot.ts` (`401`), `ExtractTypeScriptAstSkeleton.ts` (`330`),
     `BuildNxImpactGraph.ts` (`318`), `scripts/src/generate-context-snapshot.ts` (`242`),
     `ContextSnapshot.schema.ts` (`241`), `ClassifyAndBuildSnapshotCandidates.ts` (`218`),
     `SnapshotIgnoreCatalog.ts` (`209`), `DiscoverMonorepoFiles.ts` (`208`),
     `PrioritizeAndPackWithinBudget.ts` (`189`), `NodeContextEnvironmentAdapter.ts` (`184`) y
     `VerboseJournalManager.ts` (`164`).
   - `ExtractTypeScriptAstSkeleton.ts` omite el hash SHA-256 dentro del marcador
     `/* [BODY_ELIDED: N lines] */` (aunque lo emite en el encabezado de cada bloque), solo procesa
     el primer declarador de un `VariableStatement` y no elide `FunctionExpression`;
     `RenderContextSnapshotOutput.ts` produce exactamente el mismo Markdown para
     `outputFormatLiteral: 'TEXT'` que para `'MARKDOWN'`.
   - `scripts/package.json` omite `"zod"` (importado en `generate-context-snapshot.ts`), mientras
     `libs/engines/context-snapshot-engine/package.json` declara `@floripa-dignidade/contracts` sin
     consumirlo.
   - `libs/engines/context-snapshot-engine/README.md`, `ContextSnapshot.schema.ts` y
     `SnapshotIgnoreCatalog.ts` conservan términos heredados (`Sovereign`, `Zenith`, `Aduana`,
     `Búnker`, `Neural Sentinel` `[DEUDA_NOMENCLATURA_PARA_PURGA]`).
4. **`[BRECHA_DETECTADA]` Deuda Activa en `tests/` (`@floripa-dignidade/qa-mirror`) y Gateways OLA
   1–3:**
   - `tests/src/index.ts` no existe (rompe `nx build @floripa-dignidade/qa-mirror`),
     `tests/jest.config.ts` fija umbral global del `80%` sobre todo `libs/**/*.{ts,tsx}` contando
     solo con `6` suites espejo (`34` casos), `ExtractTelemetryIngestBatch.spec.ts` importa
     `apps/floripa-dignidade` con `eslint-disable-next-line @nx/enforce-module-boundaries` en vez de
     residir bajo una ruta espejo `apps/`, y `tests/README.md` conserva `Bunker`, `Zenith` y
     `Sovereign` `[DEUDA_NOMENCLATURA_PARA_PURGA]`.
   - En `/api/telemetry/ingest` y `/api/analytics/events`: `ExtractTelemetryIngestBatch.ts` (`195`
     líneas) y `ExtractAnalyticsEventPayload.ts` (`211` líneas) superan `150` líneas, duplican la
     lógica de verificación anti-DoS (`content-length` + bytes UTF-8), y ambos endpoints escriben
     con `SUPABASE_SERVICE_ROLE_KEY` sin Rate Limiting ni validación `Origin`/`Referer`.
   - Permanecen abiertas las tareas de consolidación de OLA 2 (cargadores i18n duplicados en
     `apps/floripa-dignidade`, archivo dual `CalculatePresenceSovereignSignature.ts`
     `[DEUDA_NOMENCLATURA_PARA_PURGA]` vs `CalculatePresenceStateSignature.ts`, factoría de
     diccionarios en `health-analysis`/`health-monitor`, `tsconfig.app.json`) y OLA 3 (retiro de
     `@deprecated` y carpetas vacías).

---

## 5. Protocolo de Verificación Terminal (`pnpm`)

```bash
pnpm context:hydrate
pnpm context:snapshot --mode=SKELETON_ONLY
pnpm exec nx run-many -t lint typecheck --projects=@floripa-dignidade/context-snapshot-engine,@floripa-dignidade/scripts,@floripa-dignidade/qa-mirror,@floripa-dignidade/telemetry --parallel=1
pnpm test:unit
pnpm format:check
```

---

## 6. Mejoras Futuras e Implementación Gradual

1. **Correcciones Quirúrgicas en Hidratación y Bitácora (Corto Plazo):**
   - Preservar el espacio inicial de `git status --porcelain` en `NodeContextEnvironmentAdapter.ts`
     (evitando `.trim()` sobre la salida completa) y filtrar `.cache/`, `cache/`, `dist/`, `.next/`
     y `*.tsbuildinfo` tanto en el adaptador como en `record-verbose-journal.ts`.
   - Envolver el parseo de líneas JSONL en `ReadVerboseJournalEntries` con `try/catch` individual,
     excluir `.docs/99-archivo-legado-para-purga/` y `_docs/` en `SnapshotIgnoreCatalog.ts`, y
     planificar el traslado coordinado de `journal/` y `BITACORA_HIDRATACION.md` hacia
     `.docs/04-registro-historico/`.
2. **Saneamiento de `tests/` y Escudo Perimetral de Gateways (Corto Plazo):**
   - Resolver `tests/src/index.ts` (o retirar el target `build` de `tests/project.json`), declarar
     dependencias omitidas en `tests/package.json` y `scripts/package.json`, ajustar
     `coverageDirectory`/`collectCoverageFrom` mientras crece la cobertura espejo hacia el resto de
     workspaces, y añadir protección `Origin`/Rate Limiting a `/api/telemetry/ingest` y
     `/api/analytics/events` extrayendo un helper compartido de lectura anti-DoS.
3. **Ejecución de OLA 2 y OLA 3 con Pruebas de Caracterización (Mediano Plazo):**
   - Unificar los cargadores i18n y constructores SEO de `apps/floripa-dignidade`, unificar los
     resolvedores de diccionario de `health-analysis` y `health-monitor`, retirar
     `CalculatePresenceSovereignSignature.ts` y los alias `@deprecated` tras verificar `0`
     consumidores, y atomizar los archivos > `150` líneas de `context-snapshot-engine` y `scripts/`
     purgando terminología heredada.
4. **Evolución MCP y Auto-Diagnóstico Autónomo (Largo Plazo):**
   - Exponer `BuildGranularContextSnapshot` mediante un servidor MCP local y conectarlo en modo
     `AI_HEALING_MINIMAL` con `@floripa-dignidade/health-analysis-engine` para diagnósticos SRE
     acotados por presupuesto.
