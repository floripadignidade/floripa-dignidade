# CONTEXT-interaction-engine — Motor de Reacciones Cívicas y UI Optimista (`libs/modules/interaction-engine`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `libs/modules/interaction-engine`
- **Archivo conceptual:**
  `.docs-projects/libs/modules/interaction-engine/CONTEXT-interaction-engine.md`
- **Paquete:** `@floripa-dignidade/interaction-engine` (`v1.2.0` sincronizada en `package.json` y
  `MODULE_INTERACTION_ENGINE_VERSION`, `private: true`, `type: "module"`, `sideEffects: false`,
  `exports: { ".": { "types": "./src/index.ts", "import": "./src/index.ts", "default": "./src/index.ts" } }`)
- **Tags Nx:** `scope:modules`, `type:logic`, `platform:isomorphic`
- **Peer Dependencies:** `react` (`^19.0.0`)
- **Verificación (`pnpm`):**
  - `pnpm exec nx run-many -t lint typecheck build --projects=@floripa-dignidade/interaction-engine --parallel=1`
  - `pnpm test:unit` (suite espejo en
    `tests/src/lib/modules/interaction-engine/usePublicReaction.spec.ts`)
  - `pnpm audit:workspace` · `pnpm weaver:build`
- **Estándares aplicables:** OEDP-V18.1 (Source-First / Clean Paths), FD-DOM-03
  (`03_inteligencia_territorial_y_registro_ciudadano.md`), ADR 0015, ADR 0025 (Resiliencia Offline
  en cliente), ADR 0030 (`FOLDER_PER_LOCALE`), ISO 20488, ISO/IEC 11179, ISO/IEC 25010, W3C WCAG
  2.2.

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Capturar, validar en frontera contra Zod, ponderar por nivel de
  identidad bajo ISO 20488, persistir en cola offline ante desconexión y despachar reacciones
  cívicas (`-1..1` y `5` intenciones: `RESPECT`, `SOLIDARITY`, `SKEPTICISM`, `INDIGNATION`,
  `TRANSPARENCY`), proveyendo el hook React `usePublicReaction` con Optimistic UI, rollback y
  normalización `[0, 1]` compatible con `IGlobalInfrastructureStore`.
- **Lo que SÍ hace:**
  - Valida reacciones entrantes con Branded Types (`PublicReactionIdentifierSchema`,
    `TargetEntityIdentifierSchema`, `IdentityIdentifierSchema`) e inmutabilidad integral
    (`PublicReactionSchema`) más diccionarios `FOLDER_PER_LOCALE` resueltos por
    `ResolveInteractionDictionary`.
  - Pondera cada reacción (`ProcessPublicReactionTransaction`): `0.1` si es anónima,
    `1.0 + identityTrustWeightScoreNumeric` (fallback `0.1`, hasta `2.0`) si existe identidad.
  - Parametriza `territorialContextLiteral` desde el payload, flujo y opciones del hook.
  - Admite rutas relativas (`/api/...`, anti-protocol-relative `//`) y URLs HTTPS/localhost en
    `ExecuteReactionParametersSchema`, despachando vía `TransmitPublicReactionToCloud` con
    `AbortSignal.timeout(8000)` y cabecera `X-Floripa-Correlation-ID`.
  - Persiste y reconcilia payloads en modo offline (`OfflineReactionQueueStorage` SSR-safe en
    `localStorage` + `ReconcilePendingOfflineReactions`) evitando duplicar
    `ReportForensicException`.
  - Normaliza el peso calculado al intervalo `[0, 1]` (`NormalizeOptimisticImpactScore`) antes de
    invocar `CacheImpactIndicatorAction` en `IGlobalInfrastructureStore`.
- **Lo que NO hace:**
  - No realiza agregaciones bayesianas históricas (responsabilidad de
    `@floripa-dignidade/impact-analytics-engine`).
  - No implementa aún el Route Handler receptor `/api/interactions` ni tabla SQL en `database/`
    (diferidos a Ola 6.1 / `04_*.sql`).

---

## 3. Convenciones e Invariantes Obligatorios

1. **Integridad de Caché `[0, 1]` (`ImpactCacheStateSchema`):** `usePublicReaction` normaliza
   `calculatedImpactWeightNumeric` (`[0.1..2.0]`) mediante `NormalizeOptimisticImpactScore`
   (`[0.05..1.0]`) antes de escribir en `shared-state-store`.
2. **Ponderación Responsable (ISO 20488):** Reacciones anónimas reciben `0.1`; identidades
   verificadas suman `1.0 + trustScore` (redondeado a `4` decimales).
3. **Reporte Forense Único:** `ProcessPublicReactionTransaction` y `TransmitPublicReactionToCloud`
   reportan sus excepciones una sola vez; `ExecutePublicReactionFlow` preserva `GlobalBaseException`
   sin re-reportar.
4. **Resiliencia Offline SSR-Safe (`ADR 0025`):** `OfflineReactionQueueStorage` verifica
   `!DetermineServerRuntime()` antes de tocar `localStorage`, valida cada entrada con Zod y acota la
   cola a `50` registros.
5. **Barril Nominal y Source-First (`OEDP-V18.1`):** `src/index.ts` exporta nominalmente todos los
   símbolos (`MODULE_INTERACTION_ENGINE_VERSION = '1.2.0'`, cero `export *`), `package.json` declara
   `react` en `peerDependencies` sin dependencias fantasma, `project.json` ejecuta `--noEmit`, y
   `tsconfig*.json` mantiene _Source-First_ puro con todos los aparatos `<= 150` líneas.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`22` archivos)

```text
libs/modules/interaction-engine/
├── package.json | project.json | README.md | tsconfig.json | tsconfig.lib.json
└── src/
    ├── index.ts                                                # Master Barrel nominal (v1.2.0)
    └── lib/
        ├── schemas/
        │   └── PublicReaction.schema.ts                        # Branded IDs + EmoticonIntentionSchema + PublicReactionSchema
        ├── i18n/
        │   ├── InteractionEngineI18n.schema.ts                 # Contrato Zod logs (3) + errors (3) .readonly()
        │   ├── ResolveInteractionDictionary.ts                 # Resolvedor trilingüe validado (ADR 0030)
        │   └── {pt-BR, es-ES, en-US}/interaction.json          # Silos FOLDER_PER_LOCALE
        └── logic/
            ├── ProcessPublicReactionTransaction.ts             # Validación + peso ISO 20488 + telemetría localizada
            ├── hooks/
            │   ├── usePublicReaction.ts                        # Hook cliente Optimistic UI + reconciliación offline
            │   └── usePublicReactionHelpers.ts                 # NormalizeOptimisticImpactScore [0..1] + telemetría
            └── atomic/
                ├── BuildPublicReactionPayload.ts               # Builder inmutable con territorialContextLiteral
                ├── CalculateOptimisticConsensus.ts             # Proyección [0.5 | 1.0]
                ├── ExecutePublicReactionFlow.ts                # Orquestador E2E (offline queue / HTTP, <= 150 líneas)
                ├── ExecutePublicReactionFlowHelpers.ts         # Schema rutas relativas/HTTPS + error normalizer
                ├── OfflineReactionQueueStorage.ts              # Cola persistente SSR-safe en localStorage (<= 50)
                ├── ReconcilePendingOfflineReactions.ts         # Drenado y reenvío al recuperar conectividad
                └── TransmitPublicReactionToCloud.ts            # POST con AbortSignal.timeout(8000) + X-Floripa-Correlation-ID
```

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** **Ola 5.2 (`@floripa-dignidade/interaction-engine`) completada:**
  - Corrección P0 de rango `[0, 1]` hacia `shared-state-store` (`NormalizeOptimisticImpactScore`) y
    migración a `IGlobalInfrastructureStore`.
  - Soporte de endpoints relativos `/api/...`, timeout SRE `8_000 ms`, cabecera
    `X-Floripa-Correlation-ID` y reporte forense único sin duplicación.
  - Persistencia y reconciliación de cola offline (`OfflineReactionQueueStorage` +
    `ReconcilePendingOfflineReactions`).
  - Unificación de `IUserIdentity` en `@floripa-dignidade/contracts`, retiro de dependencias
    fantasma (`shared-utility`, `identity`), `react` en `peerDependencies`, parametrización
    territorial, resolución localizada i18n, SRP `<= 150` líneas en todos los archivos, sincronía
    `v1.2.0`, _Source-First_ puro y suite espejo
    `tests/src/lib/modules/interaction-engine/usePublicReaction.spec.ts`.
- **`[PROYECTADO]`** Endpoint receptor `/api/interactions` y componentes UI consumidores en
  `apps/floripa-dignidade` (`Ola 6.1`) más migración/alta de tabla SQL en `database/04_*.sql`.

---

## 6. Dependencias y Flujo de Datos

- **Consume:** `@floripa-dignidade/contracts` (`IdentityIdentifierSchema`, `IUserIdentity`),
  `@floripa-dignidade/exceptions`, `@floripa-dignidade/shared-state-store` (`useGlobalStateStore`,
  `IGlobalInfrastructureStore`), `@floripa-dignidade/telemetry`, `react` (peer), `zod` (`^3.25.76`),
  `@swc/helpers`.
- **Consumido por:** Preparado para `apps/floripa-dignidade` y verificado por
  `tests/src/lib/modules/interaction-engine/usePublicReaction.spec.ts`.

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos en Ola 5.2

- **Desbordamiento P0 `[0..1]` hacia `CacheImpactIndicatorAction`:** Resuelto vía
  `NormalizeOptimisticImpactScore` y verificado junto a `createReputationSlice.ts`.
- **Rechazo de rutas relativas `/api/...`, ausencia de timeout/correlación y doble
  `ReportForensicException`:** Resueltos en `ExecutePublicReactionFlowHelpers.ts`,
  `TransmitPublicReactionToCloud.ts` y `ExecutePublicReactionFlow.ts`.
- **Pérdida de payloads offline:** Resuelto con `OfflineReactionQueueStorage.ts` y
  `ReconcilePendingOfflineReactions.ts`.
- **Asimetría `IUserIdentity`, `@deprecated IGlobalSovereignStore`, `shared-utility` sin uso, falta
  de `react` en `peerDependencies`, SRP `> 150` líneas, `export *`, versión `1.1.0`/`1.2.0`,
  hardcoding territorial, claves crudas i18n y deuda léxica `OEDP-V18.1`:** Resueltos al `100%`.

### Mejoras Pendientes (Olas Posteriores)

1. **Endpoint `/api/interactions` y declaración en `tests/package.json` (`Ola 6.1` / `6.3`):**
   - Implementar el gateway receptor en `apps/floripa-dignidade/src/app/api/interactions` y declarar
     `@floripa-dignidade/interaction-engine` en `devDependencies` de `tests/package.json`.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\modules\interaction-engine
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\tests\src\lib\modules\interaction-engine\usePublicReaction.spec.ts
```
