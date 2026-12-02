# CONTEXT-tests — Suite Espejo de Aseguramiento de Calidad (`tests`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `tests`
- **Archivo conceptual:** `.docs-projects/tests/CONTEXT-tests.md`
- **Paquete:** `@floripa-dignidade/qa-mirror` (`v1.1.0`, `private: true`, `type: "module"`,
  `sideEffects: false`)
- **Tags Nx:** `scope:qa`, `type:tool`, `platform:isomorphic`
- **Motor QA:** Jest `^30.0.2`, `@swc/jest ~0.2.38`, `jest-environment-jsdom ^30.0.2`,
  `@testing-library/react 16.3.0`, `@testing-library/dom 10.4.0`, `@testing-library/jest-dom 6.6.3`,
  `@types/jest ^30.0.0`.
- **Verificación (`pnpm`):**
  - `pnpm test:unit` / `pnpm exec nx test @floripa-dignidade/qa-mirror` (`@nx/jest:jest`,
    `tests/jest.config.ts`, `passWithNoTests: true`)
  - `pnpm exec nx test @floripa-dignidade/qa-mirror --codeCoverage`
  - `pnpm exec nx typecheck @floripa-dignidade/qa-mirror`
    (`tsc -p tests/tsconfig.spec.json --noEmit`)
  - `pnpm exec nx lint @floripa-dignidade/qa-mirror` (`@nx/eslint:lint`)
- **Estándares aplicables:** OEDP-V18.1 (Source-First & Mirror Testing), ADR 0018 (Cero `baseUrl`),
  FD-STD-009 (`02_arquitectura_contexto_granular_y_consolidacion.md`), ISO/IEC 11179, ISO/IEC 25010,
  ISO/IEC 27001.

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Proveer la suite centralizada de aseguramiento de calidad mediante
  pruebas unitarias y de integración (_Mirror Testing_) físicamente aislada de `libs/` y `apps/`
  para mantener despliegues Vercel limpios, validando contratos Zod, invariantes de
  memoria/criptografía, transporte telemétrico offline, escudos anti-DoS, módulos de dominio y
  generación granular de contexto.
- **Lo que SÍ hace:**
  - Deriva dinámicamente `moduleNameMapper` desde `tsconfig.base.json` mediante el parser JSONC
    oficial de `typescript` (`tests/jest.config.ts`), resuelve imports relativos `.js`, mockea
    `.css` con `identity-obj-proxy` y transpilación aislada vía `@swc/jest` (`swcrc: false`,
    `configFile: false`, `commonjs`).
  - Precarga polyfills estándar de plataforma (`TextEncoder`, `TextDecoder`, `webcrypto`,
    `AbortSignal.timeout`) y alinea `Uint8Array` / `ArrayBuffer` entre Node.js y `jsdom`
    (`tests/src/test-setup.ts`).
  - Mide cobertura (`80%` global en branches, functions, lines, statements) acotada en
    `collectCoverageFrom` sobre los `11` ámbitos bajo prueba activa (`exceptions`, `telemetry`,
    `context-snapshot-engine`, `identity`, `interaction-engine`, `messaging-engine`, `newsletter`,
    `reputation-engine`, `territorial-engine`, `whatsapp/communication-service` y
    `apps/floripa-dignidade/src/app/api/telemetry/ingest`).
  - Ejecuta **`13` suites espejo (`69` casos `it()` en total)** `100%` offline con stubs
    deterministas:
    - `apps/floripa-dignidade/api/telemetry/ExtractTelemetryIngestBatch.spec.ts` (`6` casos)
    - `lib/core/exceptions/GlobalBaseException.spec.ts` (`4` casos)
    - `lib/core/telemetry/LogTransportDriver.spec.ts` (`5` casos)
    - `lib/core/telemetry/ResolveCorrelationIdentifier.spec.ts` (`7` casos)
    - `lib/core/telemetry/TransmitClientTelemetryBatch.spec.ts` (`7` casos)
    - `lib/engines/context-snapshot-engine/BuildGranularContextSnapshot.spec.ts` (`7` casos)
    - `lib/modules/identity/IdentityModule.spec.ts` (`4` casos)
    - `lib/modules/interaction-engine/usePublicReaction.spec.ts` (`4` casos)
    - `lib/modules/messaging-engine/MessagingEngineModule.spec.ts` (`5` casos)
    - `lib/modules/newsletter/NewsletterModule.spec.ts` (`4` casos)
    - `lib/modules/reputation-engine/ReputationEngineModule.spec.ts` (`6` casos)
    - `lib/modules/territorial-engine/TerritorialEngineModule.spec.ts` (`6` casos)
    - `lib/modules/whatsapp/WhatsAppCommunicationServiceModule.spec.ts` (`4` casos)
- **Lo que NO hace:**
  - No ejecuta pruebas E2E contra navegador real (Playwright/Cypress) ni llamadas de red reales
    contra Supabase, Resend, Meta WhatsApp o proveedores de IA.
  - No cubre todavía con suite directa a `contracts`, `routing`, `environment-validator`,
    `analytics`, `resend-provider`, `shared/*`, `health-monitor`, `health-analysis`,
    `data-ingestion-engine`, `financial-ingestion-engine`, `impact-analytics-engine`,
    `search-engine`, `adversarial-simulation-engine`, `social-media`, `tools`, `scripts`,
    `content-manager-system` ni el resto de rutas/APIs de `apps/floripa-dignidade`.

---

## 3. Convenciones e Invariantes Obligatorios

1. **Zero Contamination (`tests/README.md`):** Prohibido alojar archivos `*.spec.ts` o `*.test.ts`
   dentro de `libs/`; las suites espejo replican la topología de `libs/` y `apps/` bajo
   `tests/src/lib/` y `tests/src/apps/`.
2. **Aislamiento SWC en Jest (`tests/jest.config.ts`):** `@swc/jest` desactiva `.swcrc` raíz
   (`swcrc: false`, `configFile: false`) y emite `commonjs` para compatibilidad con
   `verbatimModuleSyntax: true` y Jest `30`.
3. **Importaciones Estáticas Uniformes (`@nx/enforce-module-boundaries`):** Todas las
   especificaciones consumen los paquetes `@floripa-dignidade/*` mediante importación estática y
   reinicio de estado explícito (`ResetTelemetryTransportStateAction`,
   `ClearOfflineReactionsQueueAction`).
4. **Resolución SSOT de Alias:** `buildModuleNameMapperFromTsconfigBase()` lee `tsconfig.base.json`
   evitando duplicar alias manualmente.
5. **Determinismo Sin Red ni Disco Real:** Las pruebas emplean puertos virtuales en memoria
   (`IContextEnvironmentPort`), `webcrypto`, mocks de `@floripa-dignidade/environment-validator` y
   relojes simulados (`jest.useFakeTimers()`).
6. **Validación de Tipos en Especificaciones (`tests/project.json`):** `typecheck` ejecuta
   `tsc -p tests/tsconfig.spec.json --noEmit` con `cache: true`.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`21` archivos)

```text
tests/
├── package.json (62) | project.json (34) | README.md (36)
├── jest.config.ts (151)
├── tsconfig.json (30) | tsconfig.lib.json (26) | tsconfig.spec.json (26)
└── src/
    ├── test-setup.ts (80)                                                    # Polyfills WebCrypto / TextEncoder / AbortSignal.timeout
    ├── apps/
    │   └── floripa-dignidade/api/telemetry/
    │       └── ExtractTelemetryIngestBatch.spec.ts (220)                     # 6 casos: 413 UTF-8/content-length, 400, <=25 señales
    └── lib/
        ├── core/
        │   ├── exceptions/
        │   │   └── GlobalBaseException.spec.ts (119)                         # 4 casos: Error, Zod contract, Object.freeze, claves núcleo
        │   └── telemetry/
        │       ├── LogTransportDriver.spec.ts (344)                          # 5 casos: server vs browser, Merkle FIFO, 5s, 20-flush, hidden/online
        │       ├── ResolveCorrelationIdentifier.spec.ts (94)                 # 7 casos: UUID v4, Brand, trim, null/SQLi
        │       └── TransmitClientTelemetryBatch.spec.ts (206)                # 7 casos: vacío, sin fetch, keepalive<=60KB, chunks 20, 500/red
        ├── engines/
        │   └── context-snapshot-engine/
        │       └── BuildGranularContextSnapshot.spec.ts (424)                # 7 casos: 4 capas, secretos, AI_HEALING_MINIMAL, AST, TEXT, nxGraph, Zod
        └── modules/
            ├── identity/
            │   └── IdentityModule.spec.ts (231)                              # 4 casos: TTL, tokens fd1.*, WebCrypto, multi-tenancy/RBAC/LGPD
            ├── interaction-engine/
            │   └── usePublicReaction.spec.ts (260)                           # 4 casos: pesos ISO 20488, /api/..., offline queue, rollback
            ├── messaging-engine/
            │   └── MessagingEngineModule.spec.ts (263)                       # 5 casos: v1.8.0, contratos, buzón, anti-SQLi, Content-Range
            ├── newsletter/
            │   └── NewsletterModule.spec.ts (234)                            # 4 casos: v1.2.0/i18n, enlace confirm, 409 idempotente, activación
            ├── reputation-engine/
            │   └── ReputationEngineModule.spec.ts (181)                      # 6 casos: i18n, cuantitativo, structuredJsonOutput, observation, FLAG_FOR_REVIEW, errores
            ├── territorial-engine/
            │   └── TerritorialEngineModule.spec.ts (220)                     # 6 casos: v1.2.1/i18n, NFD, cotas 32/160, Process-or-Skip, ?on_conflict, errores
            └── whatsapp/
                └── WhatsAppCommunicationServiceModule.spec.ts (220)          # 4 casos: v1.3.0/E.164, HMAC-SHA256, triaje/statuses, sobre completo
```

### 4.2. Ficha Funcional por Capa

- **Infraestructura (`jest.config.ts`, `test-setup.ts`, `tsconfig*.json`, `project.json`,
  `package.json`):** `project.json` elimina el target roto `build` y ejecuta `typecheck` sobre
  `tsconfig.spec.json --noEmit`; `package.json` declara los `14` workspaces consumidos/mockeados,
  `typescript` e `identity-obj-proxy` sin `main`/`exports`; `jest.config.ts` alinea
  `coverageDirectory` a `<rootDir>/coverage/tests/qa-mirror` y acota `collectCoverageFrom` a los
  `11` ámbitos activos.
- **Suites Espejo (`13` archivos / `69` casos):** Cubren capa core (`exceptions`, `telemetry`),
  gateway Edge (`ExtractTelemetryIngestBatch`), motor de contexto (`BuildGranularContextSnapshot`) y
  `7` módulos de dominio (`identity`, `interaction-engine`, `messaging-engine`, `newsletter`,
  `reputation-engine`, `territorial-engine`, `whatsapp/communication-service`).

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** **Ola 6.3 (`@floripa-dignidade/qa-mirror`) consolidada en disco:**
  - `13` suites espejo (`69` casos `it()`) alineadas con `tests/src/test-setup.ts`.
  - Retirado target `build` de `tests/project.json` y `main`/`exports` de `tests/package.json`.
  - Declaradas todas las dependencias en `tests/package.json` (`14` workspaces + `typescript` +
    `identity-obj-proxy`).
  - Alineados `coverageDirectory` (`coverage/tests/qa-mirror`), `collectCoverageFrom` (`11`
    ámbitos), `typecheck` (`tests/tsconfig.spec.json --noEmit`) y `tests/README.md` (`OEDP-V18.1`).
  - Reubicado `ExtractTelemetryIngestBatch.spec.ts` bajo `tests/src/apps/floripa-dignidade/` y
    eliminado el duplicado previo en `tests/src/lib/core/telemetry/`.
- **`[PROYECTADO]`** Ampliación gradual de specs espejo para `contracts`, `routing`,
  `environment-validator`, `health-analysis`, `health-monitor`, `impact-analytics-engine`,
  `financial-ingestion-engine`, `ui-foundry`, `tools` y rutas/APIs adicionales de `apps/*`.

---

## 6. Dependencias y Flujo de Datos

- **Declarado en `tests/package.json` (`devDependencies`):**
  `@floripa-dignidade/context-snapshot-engine`, `@floripa-dignidade/contracts`,
  `@floripa-dignidade/environment-validator`, `@floripa-dignidade/exceptions`,
  `@floripa-dignidade/health-analysis-engine`, `@floripa-dignidade/identity`,
  `@floripa-dignidade/interaction-engine`, `@floripa-dignidade/messaging-engine`,
  `@floripa-dignidade/newsletter`, `@floripa-dignidade/reputation-engine`,
  `@floripa-dignidade/shared-state-store`, `@floripa-dignidade/telemetry`,
  `@floripa-dignidade/territorial-engine`, `@floripa-dignidade/whatsapp-communication-service`,
  `jest`, `@swc/jest`, `@testing-library/*`, `identity-obj-proxy`, `typescript`.
- **Consumido por:** `pnpm test:unit`, `pnpm preflight`, CI (`.github/workflows/ci.yml`) y
  `BuildNxImpactGraph` (`context-snapshot-engine`).

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos en Ola 5 + Ola 6.3

- **Target `build` roto (`tests/src/index.ts` inexistente), `coverageThreshold` bloqueante, desfase
  `coverageDirectory`, dependencias faltantes en `package.json`, `tsconfig.spec.json` ignorado en
  `typecheck`, duplicado `ExtractTelemetryIngestBatch.spec.ts` y `README.md` roto:** Resueltos al
  `100%`.

### Mejoras Pendientes (No Bloqueantes / Post-Deploy)

1. **Detalles menores de configuración:** `tests/jest.config.ts` conserva sintaxis CommonJS
   (`require` / `module.exports`) bajo `"type": "module"`, `ExtractTelemetryIngestBatch.spec.ts`
   conserva dos directivas `eslint-disable-next-line @nx/enforce-module-boundaries` sobre rutas
   relativas hacia `apps/floripa-dignidade`, y `@floripa-dignidade/health-analysis-engine` figura en
   `devDependencies` (usado en mock dentro de `ReputationEngineModule.spec.ts`) a la espera de su
   suite unitaria directa.
2. **Expansión progresiva de cobertura:** Incorporar progresivamente al arreglo
   `collectCoverageFrom` y a `tests/src/` los workspaces aún sin spec dedicada (`health-analysis`,
   `routing`, `contracts`, `ui-foundry`, `tools`, `apps/content-manager-system`).

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\tests
```
