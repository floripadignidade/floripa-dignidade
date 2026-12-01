# CONTEXT-state-store — Almacén Global de Estado y Resiliencia Cliente (`libs/shared/state-store`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `libs/shared/state-store`
- **Archivo conceptual:** `.docs-projects/libs/shared/state-store/CONTEXT-state-store.md`
- **Paquete:** `@floripa-dignidade/shared-state-store` (`v1.1.0` sincronizada en `package.json` y
  `SHARED_STATE_STORE_VERSION`, `private: true`, `type: "module"`, `sideEffects: false`,
  `exports: { ".": "./src/index.ts" }`)
- **Tags Nx:** `scope:shared`, `type:logic`, `platform:web`
- **Peer Dependencies:** `react` (`^19.0.0`), `react-dom` (`^19.0.0`)
- **Verificación (`pnpm`):**
  - `pnpm exec nx typecheck @floripa-dignidade/shared-state-store`
    (`tsc -p libs/shared/state-store/tsconfig.lib.json --noEmit`)
  - `pnpm exec nx lint @floripa-dignidade/shared-state-store` (`@nx/eslint:lint`)
  - `pnpm exec nx build @floripa-dignidade/shared-state-store` (`@nx/js:swc` $\rightarrow$
    `dist/libs/shared/state-store`)
  - `pnpm audit:workspace` · `pnpm weaver:build`
- **Estándares aplicables:** OEDP-V18.1 (Source-First / Clean Paths), ADR 0025 (persistencia
  multicapa resiliente), ADR 0030 (locales SSOT + i18n trilingüe), ISO/IEC 11179, ISO/IEC 25010
  (tolerancia a fallos y rendimiento React 19).

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Proveer el almacén reactivo global en cliente (`useGlobalStateStore`
  basado en Zustand `^5.0.12`) con persistencia selectiva en `localStorage`, migración de claves
  históricas, validación Zod en mutaciones y rehidratación sin bloqueo UI, y sensores React pasivos
  para conectividad física y presencia ciudadana.
- **Lo que SÍ hace:**
  - Define `8` esquemas de dominio (`GlobalStateSchema`), `5` slices activos (`ui`, `reputation`,
    `syncSentry`, `presence`, `governance`) y su contrato persistible
    (`PersistedStateSnapshotSchema`, con paridad `9/9` respecto a `StatePersistenceFilter`).
  - Valida mutaciones críticas antes de persistir: UUID v4 en `createGovernanceSlice` (con
    `DelegateVotingMandateAction` / `RevokeVotingMandateAction` y aliases `@deprecated`), finitud y
    acotado `[0, 1]` con telemetría `WARNING` en `createReputationSlice`, validación de
    estado/tokens en `createPresenceSlice` y booleanos en `createSyncSentrySlice`.
  - Persiste selectivamente bajo `'floripa-dignidade-state-store'` (`SCHEMA_VERSION_QUANTITY = 3`)
    migrando de forma transparente desde `'fd-sovereign-vault-v2'`.
  - Protege SSR/Edge evitando acceder a `window.localStorage` en servidor
    (`DetermineServerRuntime()` + `NOOP_SERVER_STORAGE_ADAPTER`), conteniendo
    `SecurityError`/`QuotaExceededError` y usando marca temporal inicial determinista en presencia.
  - Audita la rehidratación (`StateHydrationAuditor`) midiendo latencia y reportando
    `STORAGE_FAULT`, `SCHEMA_CORRUPTED`, `COLD_START` o `NOMINAL` a `@floripa-dignidade/telemetry`.
  - Monitorea conectividad (`PersistenceGuardian` con `{ passive: true }`) y presencia con listeners
    `{ passive: true }` + heartbeat de `120s` (`usePresenceSentry`).
- **Lo que NO hace:**
  - No almacena ni gestiona tokens de sesión administrativa/CMS (`HttpOnly` cookies residen en
    servidor).
  - No ejecuta reconciliación HTTP real de cola offline todavía (solo mantiene el contador
    `pendingActionsQueueQuantity` y `lastSuccessfulSyncTimestampISO`).
  - Aunque define `UserPreferenceStateSchema` y `SessionRecoveryStateSchema`, aún no monta slices ni
    persistencia para ellos en `useGlobalStateStore`.

---

## 3. Convenciones e Invariantes Obligatorios

1. **Paridad `1:1` de persistencia (`ADR 0025`):** `StatePersistenceFilter` y
   `PersistedStateSnapshotSchema` cubren exactamente las mismas `9` propiedades autorizadas
   (excluyendo `ui` y señales efímeras de red como `isNetworkOnlineBoolean`).
2. **Validación preventiva en mutaciones:** Ningún slice persiste UUIDs inválidos, enteros negativos
   ni métricas fuera de `[0, 1]` / no finitas; toda violación emite señal `WARNING` con
   `Object.freeze(...)` sin corromper `localStorage`.
3. **Aislamiento SSR y determinismo:** `ResolveBrowserLocalStorage` verifica
   `!DetermineServerRuntime() && typeof window !== 'undefined'` antes de leer `window.localStorage`;
   `createPresenceSlice` inicializa `lastHeartbeatTimestampISO` con valor determinista
   `'1970-01-01T00:00:00.000Z'`.
4. **Observabilidad sin casteos `as`:** Todo `ModuleIdentifier` y `OperationCode` se valida con
   `.parse(...)`, y todo `contextMetadataSnapshot` se sella con `Object.freeze(...)`.
5. **Barril Nominal y Source-First:** `src/index.ts` exporta nominalmente esquemas, tipos
   (incluyendo `IGlobalInfrastructureStore` y `@deprecated IGlobalSovereignStore`), store y sensores
   (cero `export *`); `tsconfig.json` y `tsconfig.lib.json` fijan `composite: false`,
   `noEmit: true`, `declaration: false`, `"module": "Preserve"`,
   `"include": ["src/**/*.ts", "src/**/*.tsx", "src/**/*.json"]`, cero `outDir` residual y cero
   `"references"`, con `tsc --noEmit` en `project.json`.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`38` archivos)

```text
libs/shared/state-store/
├── package.json | project.json | README.md | tsconfig.json | tsconfig.lib.json
└── src/
    ├── index.ts                                                # Master Barrel nominal (v1.1.0, OEDP-V18.1)
    └── lib/
        ├── GlobalInfrastructureStateStore.ts                   # Store Zustand + persist v3 + IGlobalInfrastructureStore
        ├── constants/StateStoreConfiguration.ts                # Key vigente, legacy keys, schema v3
        ├── components/PersistenceGuardian.tsx                  # Listeners pasivos online/offline ('use client')
        ├── hooks/usePresenceSentry.ts                          # Presencia + heartbeat 120s ('use client', IGlobalInfrastructureStore)
        ├── schemas/
        │   ├── GlobalState.schema.ts                           # Composición de 8 dominios
        │   └── atoms/
        │       ├── UiAndPreferencesState.schema.ts             # Dominios 1 (ui) y 2 (preferences)
        │       ├── StateIdentityAndPresence.schema.ts          # Dominios 3 (identity) y 4 (presence)
        │       └── GovernanceAndResilienceState.schema.ts      # Dominios 5..8 (governance, impactCache, sync, session)
        ├── slices/
        │   ├── createUiSlice.ts                                # Dominio 1 (volátil)
        │   ├── createReputationSlice.ts                        # Dominios 3 + 6 (validación/clamping [0, 1] + WARNING)
        │   ├── createSyncSentrySlice.ts                        # Dominio 7 (red + cola + .parse() + Object.freeze)
        │   ├── createPresenceSlice.ts                          # Dominio 4 (estado determinista + push token + custom status)
        │   └── createGovernanceSlice.ts                        # Dominio 5 (validación UUID/int + DelegateVotingMandateAction)
        ├── logic/
        │   ├── StatePersistenceFilter.ts                       # partialize() para 9 campos (IGlobalInfrastructureStore)
        │   ├── StateHydrationAuditor.ts                        # onRehydrateStorage() + latencia (IGlobalInfrastructureStore)
        │   ├── connectivity/atoms/EmitNetworkConnectivitySignal.ts
        │   ├── hydration/
        │   │   ├── schemas/PersistedStateSnapshot.schema.ts    # .unwrap().pick() de 9 campos (paridad 1:1)
        │   │   └── atoms/{ValidateRehydratedStateSnapshot, EmitHydrationAuditSignal}.ts
        │   └── persistence/
        │       ├── ResolveSafeClientStorage.ts                 # Adaptador StateStorage SSR-safe
        │       ├── MigratePersistedStoreState.ts               # migrate() con Zod safeParse + Object.freeze
        │       └── atoms/{ResolveBrowserLocalStorage, ReadStorageWithLegacyMigration, EmitStorageHardwareWarning}.ts
        └── i18n/
            ├── schemas/{StateHydrationI18n.schema.ts, SyncConnectivityI18n.schema.ts}
            └── {pt-BR, es-ES, en-US}/{connectivity.json, hydration.json}
```

### 4.2. Ficha Funcional por Aparato

#### A. Orquestador Maestro y Configuración (`GlobalInfrastructureStateStore.ts`, `StateStoreConfiguration.ts`)

- **`GlobalInfrastructureStateStore.ts` (`68` líneas):** Ensambla los `5` slices en
  `useGlobalStateStore` con `zustand/middleware` (`persist` v3): `ResolveSafeClientStorage`
  $\rightarrow$ `ReadStorageWithLegacyMigration` $\rightarrow$ `MigratePersistedStoreState`
  $\rightarrow$ `StateHydrationAuditor` (`onRehydrateStorage`) $\rightarrow$
  `StatePersistenceFilter` (`partialize`). Exporta `IGlobalInfrastructureStore` y
  `@deprecated IGlobalSovereignStore`.
- **`StateStoreConfiguration.ts` (`27` líneas):** Fija
  `PERSISTENCE_STORAGE_KEY_LITERAL: 'floripa-dignidade-state-store'`,
  `LEGACY_STORAGE_KEYS_COLLECTION: ['fd-sovereign-vault-v2']` y `SCHEMA_VERSION_QUANTITY: 3`.

#### B. Esquemas (`schemas/GlobalState.schema.ts`, `schemas/atoms/*`, `PersistedStateSnapshot.schema.ts`)

- **`GlobalState.schema.ts` (`78` líneas) + `atoms/*`:** Modelan `8` dominios inmutables (`ui`,
  `preferences`, `identity`, `presence`, `governance`, `impactCache`, `sync`, `session`) con Branded
  Types (`StateCitizenIdentifierSchema`, `StateGroupIdentifierSchema`) y enlace BCP 47 SSOT.
- **`PersistedStateSnapshot.schema.ts` (`60` líneas):** Proyecta mediante `.unwrap().pick()` los
  exactos `9` campos persistidos por `StatePersistenceFilter` (excluyendo `isNetworkOnlineBoolean`).

#### C. Slices Activos (`src/lib/slices/*`)

- **`createUiSlice.ts`:** Panel de búsqueda, menú móvil y modal activo con normalización de texto.
- **`createReputationSlice.ts`:** Valida rango `[0, 1]` y finitud en
  `UpdateActorAuthorityWeightAction` (`>= 0.5` activa `isVerifiedHumanBoolean`), y acota `[0, 1]`
  con advertencia SRE en `CacheImpactIndicatorAction`.
- **`createSyncSentrySlice.ts`:** Valida `z.boolean()`, emite `EmitNetworkConnectivitySignal` solo
  en transiciones reales y usa `.parse()` + `Object.freeze(...)`.
- **`createPresenceSlice.ts`:** Inicializa marca temporal determinista para SSR, valida
  `AvailabilityStatusEnum`, token no vacío y trunca `customStatusMessageLiteral` a `60` chars.
- **`createGovernanceSlice.ts`:** Valida UUID v4 (`StateCitizenIdentifierSchema` /
  `StateGroupIdentifierSchema`) y entero no negativo en antigüedad; expone
  `DelegateVotingMandateAction` / `RevokeVotingMandateAction` junto a aliases `@deprecated`.

#### D. Persistencia, Auditoría, Sensores React e i18n

- **`ResolveSafeClientStorage.ts` + `persistence/atoms/*` + `MigratePersistedStoreState.ts`:**
  Aislamiento SSR, migración `'fd-sovereign-vault-v2'`, `.parse()` y `Object.freeze(...)`.
- **`StateHydrationAuditor.ts` + `hydration/atoms/*`:** Validación `IGlobalInfrastructureStore`,
  `.parse()` en códigos de operación y `Object.freeze(...)` en metadatos.
- **`PersistenceGuardian.tsx` & `usePresenceSentry.ts`:** Listeners `{ passive: true }`, guardas
  `window`/`document` e `IGlobalInfrastructureStore`.
- **`i18n/` (`ADR 0030`):** `StateHydrationI18nSchema` y `SyncConnectivityI18nSchema` con paridad
  `100%` en `pt-BR`, `es-ES` y `en-US`; `EmitNetworkConnectivitySignal.ts` alineado a
  `'STATE_STORE.TELEMETRY.NETWORK_*'`.

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** **Ola 3.4 (`3/3` aparatos — Cierre Completado):**
  - Aparato 1: Esquemas nivelados (`@file`), paridad `9/9` en `PersistedStateSnapshotSchema`
    (omitiendo `isNetworkOnlineBoolean`), migración a `IGlobalInfrastructureStore`, purga de casteos
    `as` y `Object.freeze` en `EmitHydrationAuditSignal`, `MigratePersistedStoreState` y
    `EmitNetworkConnectivitySignal`.
  - Aparato 2: Validación Zod y rango `[0, 1]` en `createGovernanceSlice` y `createReputationSlice`,
    inicialización determinista en `createPresenceSlice`, `.parse()` + `Object.freeze` en
    `createSyncSentrySlice`, higiene en `createUiSlice` y `@file` en
    `GlobalInfrastructureStateStore`.
  - Aparato 3: `PersistenceGuardian` y `usePresenceSentry` endurecidos
    (`IGlobalInfrastructureStore`, listeners `{ passive: true }`), `src/index.ts` nominal
    sincronizado a `'1.1.0'`, `package.json`, `project.json` (`--noEmit`), `tsconfig*.json`
    (_Source-First_ puro con `"src/**/*.json"`) y `README.md` bajo `OEDP-V18.1`.
- **`[PROYECTADO]`** Montar slices y persistencia para `preferences` y `session` (`ADR 0025`),
  reconciliación HTTP offline real y pruebas unitarias espejo en
  `tests/src/lib/shared/state-store/`.

---

## 6. Dependencias y Flujo de Datos

- **Consume:**
  - `@floripa-dignidade/contracts` (`DEFAULT_LOCALE_IDENTIFIER`, `SupportedLocaleSchema`)
  - `@floripa-dignidade/shared-utility` (`DetermineTargetPresenceStatus`)
  - `@floripa-dignidade/telemetry` (`DetermineServerRuntime`, `EmitTelemetrySignal`,
    `GenerateCorrelationIdentifier`, `ModuleIdentifierSchema`, `OperationCodeSchema`, tipos)
  - `zustand` (`^5.0.12`), `zod` (`^3.25.76`), `react`, `react-dom` (peer).
- **Consumido por:** `apps/floripa-dignidade/src/app/layout.tsx` (`PersistenceGuardian`),
  `libs/modules/interaction-engine` (`usePublicReaction.ts`) y `libs/modules/messaging-engine`
  (`usePresenceTransmissionConnector.ts`).

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos en Ola 3.4 (`3/3` Aparatos — Cierre Completado)

- **Asimetría `PersistedStateSnapshotSchema` vs. `StatePersistenceFilter`
  (`isNetworkOnlineBoolean`):** Paridad `9/9` certificada.
- **Barril nominal, `IGlobalInfrastructureStore` y sincronía de versión (`1.1.0`):** Exportaciones
  nominales en `src/index.ts`, migración interna desde `@deprecated IGlobalSovereignStore`.
- **Validaciones en `createGovernanceSlice` y `createReputationSlice`:** Validación UUID/int y
  acotado `[0, 1]` con advertencia SRE para impedir corrupción de `localStorage`.
- **Determinismo SSR, casteos `as`, `Object.freeze`, prefijo i18n, `tsconfig*.json` y
  `project.json`:** Nivelados al estándar _Source-First_ y `OEDP-V18.1`.

### Mejoras Pendientes (Ciclo de Módulos `Ola 5`, Portal `Ola 6` y QA)

1. **Consumidores externos aún en `@deprecated IGlobalSovereignStore` y
   `DelegateSovereigntyAction`:**
   - _Hallazgo:_ `usePublicReaction.ts` (`interaction-engine`) y
     `usePresenceTransmissionConnector.ts` (`messaging-engine`) importan `IGlobalSovereignStore`
     (cubiertos por el alias `@deprecated` en `src/index.ts`).
   - _Propuesta gradual:_ Migrar ambos hooks a `IGlobalInfrastructureStore` durante la **Ola 5** y
     retirar los aliases `@deprecated` tras verificar cero usos.
2. **Slices pendientes (`preferences` y `session`) y alcance de `activePushTokenSecret`:**
   - _Propuesta gradual:_ Implementar `createPreferencesSlice` y `createSessionSlice` cuando se
     habilite recuperación de borradores en `/denuncia` (`ADR 0025`), evaluar cifrado/alcance de
     `activePushTokenSecret` y añadir pruebas espejo en `tests/src/lib/shared/state-store/`.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

Para auditar o modificar este paquete desde `_granular-snapshoots/targets-list.txt`
(`pnpm run granular`):

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\shared\state-store
```
