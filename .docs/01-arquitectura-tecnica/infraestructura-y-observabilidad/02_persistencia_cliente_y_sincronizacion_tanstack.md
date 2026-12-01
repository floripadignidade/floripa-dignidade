# 02. PERSISTENCIA EN CLIENTE, RESILIENCIA OFFLINE Y SINCRONIZACIÓN CON TANSTACK QUERY

**Código:** ADR 0025 / ADR 0026 / OEDP-V18.1  
**Estado de Verificación:** AUDITADO CONTRA CÓDIGO REAL  
**Ámbito de Aplicación:** `@floripa-dignidade/shared-state-store`, `@floripa-dignidade/analytics`,
`@floripa-dignidade/telemetry` (driver cliente), `apps/floripa-dignidade` (`RootLayout`,
`Observatorio de Gastos Públicos`, `/api/analytics/events`, `/api/telemetry/ingest`) y
`package.json`  
**Normas de Referencia:** ISO/IEC 25010 (Confiabilidad, Tolerancia a Fallos y Rendimiento), ISO/IEC
11179 (Nomenclatura Técnica), ISO/IEC 27001 / 27701 y LGPD (Lei 13.709/2018), W3C WCAG 2.2 / Core
Web Vitals (CLS = 0, INP <= 200 ms).  
**Última Evidencia Auditada:** `2026-11-22` (`libs/shared/state-store/*` [38 archivos],
`libs/core/analytics/*` [15], `apps/floripa-dignidade/package.json`,
`apps/floripa-dignidade/src/app/layout.tsx`,
`apps/floripa-dignidade/src/app/[locale]/observatorio/gastos-publicos/*` [16],
`apps/floripa-dignidade/src/app/api/analytics/events/*` [6], `package.json` raíz)

---

## 1. Propósito Arquitectónico y Alcance

Este estándar define la arquitectura de persistencia multicapa en el navegador, los límites entre
memoria reactiva local y estado proveniente del servidor, el flujo dual de analítica no bloqueante y
el diseño gradual de sincronización reactiva con **TanStack Query** para el ecosistema **Floripa
Dignidade**.

### 1.1. Absorción Documental (Cuarentena)

Este documento absorbe y reemplaza definitivamente a los siguientes manifiestos de
`.docs/99-archivo-legado-para-purga/manifestos-deprecados/`:

- `manifiesto-de-persistencia.md` (ADR 0025): Consolida la pirámide de `4` capas, la hidratación
  segura sin bloqueos SSR y la separación real entre el estado reactivo de UI/borradores
  (`@floripa-dignidade/shared-state-store`), la cola telemétrica Merkle
  (`@floripa-dignidade/telemetry`) y las balizas de comportamiento (`@floripa-dignidade/analytics`).
- `manifiesto-implementacion-gradual-tanstack.md` (ADR 0026): Consolida la doctrina de separación
  entre estado local (Zustand) y estado de servidor (TanStack Query), precisando su estado real
  (`[PROYECTADO]`) frente al código vigente en producción.

---

## 2. Mapa Real de Implementación (Estado Verificado)

### 2.1. Pirámide Real de Persistencia Multicapa

| Capa                                          | Tecnología Real Verificada                                                          | Estado           | Responsabilidad y Retención                                                                                                   |
| :-------------------------------------------- | :---------------------------------------------------------------------------------- | :--------------- | :---------------------------------------------------------------------------------------------------------------------------- |
| **1. Memoria Volátil UI**                     | Zustand `5.0.12` (`createUiSlice` en `useGlobalStateStore`)                         | `[IMPLEMENTADO]` | Panel de búsqueda, cajón móvil y modales activos. Excluida de `localStorage` por `StatePersistenceFilter`.                    |
| **2. Resiliencia Local**                      | Zustand `persist` v3 + `ResolveSafeClientStorage` (`floripa-dignidade-state-store`) | `[IMPLEMENTADO]` | Persiste reputación/caché de impacto, gobernanza (mandatario/favoritos), presencia/push token y métricas de sincronización.   |
| **2B. Cola Telemétrica Offline**              | `@floripa-dignidade/telemetry` (`FLORIPA_DIGNIDADE_TELEMETRY_VAULT`)                | `[IMPLEMENTADO]` | Buffer hasta `5 MiB` en `localStorage` sincronizado hacia `/api/telemetry/ingest` al recuperar red o al ocultarse la pestaña. |
| **2C. Borradores de Denuncia y Preferencias** | `SessionRecoveryStateSchema` + `UserPreferenceStateSchema`                          | `[PROYECTADO]`   | Contratos definidos en `GlobalState.schema.ts`, pero aún sin _slice_ ni persistencia montada en `useGlobalStateStore`.        |
| **3. Identidad y Cookies HTTP**               | Cookies `HttpOnly` aisladas (`__Host-fd_cms-token` / `__Host-fd_portal_session`)    | `[PARCIAL]`      | Activo en CMS; firmado en `@floripa-dignidade/identity`, pendiente de cableado en `apps/floripa-dignidade`.                   |
| **4. Estado Remoto y Caché Reactiva**         | `@tanstack/react-query` (`^5.100.5`) + `persist-client` (`^5.100.10`)               | `[PROYECTADO]`   | Paquetes declarados únicamente en `package.json` raíz; sin consumo en `apps/floripa-dignidade` (hoy usa RSC `force-dynamic`). |

### 2.2. Inventario Verificado en Código

- `[IMPLEMENTADO]` **Almacén Global (`@floripa-dignidade/shared-state-store`, `38` archivos,
  `scope:shared`, `type:logic`, `platform:web`):**
  - **Esquema Maestro (`GlobalState.schema.ts`):** Compone `8` sub-esquemas inmutables
    (`.readonly()`): `ui`, `preferences` (enlazado a `SupportedLocaleSchema` de
    `@floripa-dignidade/contracts`), `identity`, `presence`, `governance`, `impactCache`, `sync` y
    `session`.
  - **5 Slices Activos en `useGlobalStateStore` (`GlobalInfrastructureStateStore.ts`):**
    `createUiSlice`, `createReputationSlice` (umbral `>= 0.5` para `isVerifiedHumanBoolean` y caché
    `lastViewedIndicatorsMapping`), `createSyncSentrySlice` (validación `z.boolean()` y emisión
    únicamente ante cambio real de conectividad), `createPresenceSlice` (truncado de mensaje a `60`
    chars) y `createGovernanceSlice`.
  - **Adaptador Isomórfico SSR-Safe (`ResolveSafeClientStorage.ts`):** `ResolveBrowserLocalStorage`
    comprueba
    `!DetermineServerRuntime() && typeof window !== 'undefined' && 'localStorage' in window`
    (evitando advertencias experimentales de Node.js), devuelve `NOOP_SERVER_STORAGE_ADAPTER` en
    SSR, protege `SecurityError`/`QuotaExceededError` mediante `EmitStorageHardwareWarning`, y migra
    transparentemente desde la clave heredada `'fd-sovereign-vault-v2'`
    `[DEUDA_NOMENCLATURA_PARA_PURGA]` (`ReadStorageWithLegacyMigration`).
  - **Auditoría y Migración Post-Hidratación (`StateHydrationAuditor.ts` +
    `MigratePersistedStoreState.ts`):** Mide latencia de rehidratación con `performance.now()`,
    valida contra `PersistedStateSnapshotSchema` (`.unwrap().pick()`), resetea a `{}` ante
    corrupción sin bloquear la UI y emite señal SRE (`STORAGE_FAULT`, `SCHEMA_CORRUPTED`,
    `COLD_START` o `NOMINAL`).
  - **Sensores React (`'use client'`):** `PersistenceGuardian.tsx` (montado en
    `apps/floripa-dignidade/src/app/layout.tsx`) sincroniza eventos `online`/`offline`;
    `usePresenceSentry.ts` registra listeners `{ passive: true }` (`focus`, `blur`, `online`,
    `offline`, `visibilitychange`) + _heartbeat_ cada `120_000 ms` consumiendo
    `DetermineTargetPresenceStatus` (`@floripa-dignidade/shared-utility`).
  - **Silos i18n (`pt-BR`, `es-ES`, `en-US`):** `connectivity.json` (`SyncConnectivityI18nSchema`) e
    `hydration.json` (`StateHydrationI18nSchema`).
- `[IMPLEMENTADO]` **Flujo Analítico No Bloqueante (`@floripa-dignidade/analytics`, `15` archivos,
  `scope:core`, `type:logic`, `platform:web` + Gateway Edge):**
  - `CaptureAnalyticsEvent`: valida `AnalyticsEventSchema` (`PAGE_VIEW`, `CLICK`, `SCROLL_DEPTH`,
    `WEB_VITALS_LCP`, `WEB_VITALS_INP`, `WEB_VITALS_CLS`), difiere el despacho mediante
    `ScheduleBackgroundIdleTask` (`requestIdleCallback` con `timeout: 2000` o `setTimeout(..., 1)`)
    y transmite vía `TransmitAnalyticsBeacon` (`navigator.sendBeacon` o `fetch` con
    `keepalive: true` y `5000 ms`) hacia `POST /api/analytics/events`.
  - El gateway `apps/floripa-dignidade/src/app/api/analytics/events/route.ts` aplica cuota `16 KiB`
    / `32` claves / `8 KiB`, hashea `userIdentifier` vía SHA-256 (Web Crypto), redacta claves PII
    recursivamente hasta profundidad `4` (`[REDACTED_PII]`) y persiste en
    `public.system_telemetry_logs`.
- `[PROYECTADO]` **Capa TanStack Query (ADR 0026) y Analítica Externa:**
  - No existe todavía `QueryClient`, `QueryClientProvider`, persistencia de caché de servidor ni
    mutaciones offline reconciliadas en `apps/floripa-dignidade`. Las lecturas del Observatorio
    (`/observatorio/gastos-publicos/page.tsx`) se ejecutan en el servidor en cada solicitud
    (`export const dynamic = 'force-dynamic'`). Tampoco hay carga de `next/third-parties` (GA4/GTM).

---

## 3. Reglas de Inviolabilidad, Contratos y Límites Modulares

1. **Aislamiento SSR y Cero Bloqueos de Renderizado (Hydration Safety):**
   - Prohibido leer `window.localStorage` directamente en renderizado inicial o en módulos evaluados
     durante SSR/Node.js; todo acceso pasa por `ResolveBrowserLocalStorage` tras verificar
     `!DetermineServerRuntime()`.
   - Todo dato recuperado de `localStorage` debe superar `PersistedStateSnapshotSchema.safeParse()`
     antes de consolidarse. Una corrupción estructural jamás lanza excepciones hacia el árbol React.
2. **Separación de Secretos y Presupuesto de Cabeceras:**
   - Prohibido almacenar tokens de sesión (`JWT`, `access_token`, `refresh_token`), contraseñas o
     claves de API en Zustand o `localStorage`.
   - Los datos volátiles de interfaz (`ui`: modales, menú móvil, buscador) deben excluirse siempre
     de `StatePersistenceFilter`.
3. **Rendimiento en Hilo Principal (120 FPS / Core Web Vitals):**
   - Los sensores de conectividad y presencia emplean selectores granulares de Zustand y listeners
     `{ passive: true }`.
   - Los eventos de comportamiento y Web Vitals se difieren fuera de la ruta crítica mediante
     `requestIdleCallback`.
4. **Reglas Obligatorias para la Adopción Gradual de TanStack Query (ADR 0026):**
   - **Aduana Zod Post-Fetch:** Toda `queryFn` valida la respuesta del servidor mediante el esquema
     del módulo antes de ingresar a caché.
   - **Taxonomía de `queryKeys` ISO:** Formato
     `['MODULE_IDENTIFIER', 'ENTITY_IDENTIFIER', { filtersSnapshot }]`.
   - **Contención de Fallos y Resiliencia:** Configurar `staleTime` explícito para evitar ráfagas en
     redes 3G/4G; todo error no recuperable en consultas/mutaciones se normaliza vía
     `ReportForensicException`.
   - **Límites Nx (`eslint.config.mjs`):** `shared-state-store` (`scope:shared`, `type:logic`,
     `platform:web`) puede importar `contracts`, `shared-utility` y `telemetry`, pero nunca
     `engines`, `modules` ni `apps`.

---

## 4. Brechas Detectadas entre Código y Estándar (Deuda Activa)

1. **`[BRECHA_DETECTADA]` Dominios Declarados sin Slice Activo (`preferences` y `session`):**
   - `GlobalState.schema.ts` define `UserPreferenceStateSchema` (`preferences`) y
     `SessionRecoveryStateSchema` (`session`: `humanRightsReportDraftLiteral`), pero
     `useGlobalStateStore` no monta _slices_ para ellos ni `StatePersistenceFilter` /
     `PersistedStateSnapshotSchema` los persiste.
2. **`[BRECHA_DETECTADA]` TanStack Query Desconectado del Portal (`apps/floripa-dignidade`):**
   - `@tanstack/react-query` y `@tanstack/react-query-persist-client` están declarados en
     `package.json` raíz, pero ausentes en `apps/floripa-dignidade/package.json` y sin
     `QueryClientProvider` en `apps/floripa-dignidade/src/app/layout.tsx`.
3. **`[BRECHA_DETECTADA]` Falta de Validación en Mutaciones y Asimetrías en `shared-state-store`:**
   - **Mutaciones sin validación Zod:** `createGovernanceSlice.ts` castea
     `mandataryIdentifier as TCitizenIdentifier` y `groupIdentifier as TGroupIdentifier` sin validar
     formato UUID; `createReputationSlice.ts` no acota `weightNumeric` ni
     `weightedTrustScoreNumeric` / `communityConsensusIndexNumeric` al rango `[0, 1]` exigido por
     `PersistedStateSnapshotSchema` (provocando corrupción de rehidratación si consumidores como
     `usePublicReaction` inyectan valores `>= 1.1`).
   - **Asimetría de persistencia:** `PersistedStateSnapshotSchema` incluye `isNetworkOnlineBoolean`
     (con `.default(true)`), mientras `StatePersistenceFilter` no persiste esa bandera transitoria.
   - **Cola offline solo contable:** `pendingActionsQueueQuantity` (`createSyncSentrySlice.ts`) solo
     lleva un contador entero sin almacenar los payloads encolados ni ejecutar drenado automático al
     recuperar red.
   - **Inicialización no determinista y migración pasiva:** `createPresenceSlice.ts` evalúa
     `new Date().toISOString()` al crear el store; `MigratePersistedStoreState.ts` ignora
     `previousSchemaVersionNumeric` sin transformar esquemas `v1`/`v2` $\rightarrow$ `v3`.
   - **Desajustes menores:** `EmitNetworkConnectivitySignal.ts` usa prefijo
     `'STATE_STORE.CONNECTIVITY.*'` frente a raíz `"telemetry"` en `connectivity.json`;
     `tsconfig.lib.json` omite `"src/**/*.json"` en `include`; `package.json` declara `1.1.0` frente
     a `SHARED_STATE_STORE_VERSION = '1.0.0'`.
4. **`[BRECHA_DETECTADA]` Brechas en `@floripa-dignidade/analytics`:**
   - `CaptureAnalyticsEvent` no evalúa el retorno `boolean` de `TransmitAnalyticsBeacon` (emitiendo
     siempre `DISPATCHED` salvo error síncrono); `sendBeacon` con `string` envía
     `Content-Type: text/plain`; y `userIdentifier` se transmite en claro hasta ser anonimizado por
     SHA-256 recién en el servidor (`/api/analytics/events`).
   - Permanecen vacías `src/lib/codes/` y `src/lib/mappers/`; `AnalyticsI18n.schema.ts` omite
     `.readonly()` en `errors` y `logs`; `captureAnalyticsEvent.ts` usa literales en español fijos;
     `README.md` indica `type:data` frente a `type:logic` real; y no existe integración de analítica
     externa (`next/third-parties`).
5. **`[BRECHA_DETECTADA]` Deuda Léxica ISO/IEC 11179 en `shared-state-store` y `analytics`:**
   - Persisten identificadores y textos heredados (`IGlobalSovereignStore`,
     `'fd-sovereign-vault-v2'`, `Sovereign`, `Búnker`, `Aduana`, `Neural Sentinel`, `Swarm`,
     `Enjambre` `[DEUDA_NOMENCLATURA_PARA_PURGA]`) en `GlobalInfrastructureStateStore.ts`,
     `index.ts`, `StateStoreConfiguration.ts`, `slices/*`, `StatePersistenceFilter.ts`, `StateStore`
     `README.md` y `analytics` `README.md`.

---

## 5. Protocolo de Verificación Terminal (`pnpm`)

```bash
pnpm exec nx run-many -t lint typecheck --projects=@floripa-dignidade/shared-state-store,@floripa-dignidade/analytics,@floripa-dignidade/floripa-dignidade --parallel=1
pnpm weaver:build
pnpm format:check
pnpm test:unit
```

---

## 6. Mejoras Futuras e Implementación Gradual

1. **Endurecimiento Inmediato de `shared-state-store` y `analytics` (Corto Plazo):**
   - Validar UUID y rango `[0, 1]` dentro de `createGovernanceSlice` y `createReputationSlice`;
     omitir `isNetworkOnlineBoolean` de `PersistedStateSnapshotSchema`; e incluir `"src/**/*.json"`
     en `libs/shared/state-store/tsconfig.lib.json`.
   - Evaluar el retorno `boolean` de `TransmitAnalyticsBeacon` en `CaptureAnalyticsEvent`, utilizar
     `Blob` `application/json` en `sendBeacon` cuando esté disponible y pseudonimizar
     `userIdentifier` en `libs/core/analytics/src/lib/mappers/` antes de transmitir por red.
2. **Activación de `preferences` y Recuperación de Borradores `session` (Mediano Plazo):**
   - Implementar `createPreferencesSlice` y `createSessionSlice` en `useGlobalStateStore` para
     respaldar `humanRightsReportDraftLiteral` (formularios de denuncia ciudadana) e idioma/tema
     preferido en cliente conforme a ADR 0025.
3. **Adopción Gradual de TanStack Query v5 en el Portal (Mediano/Largo Plazo — ADR 0026):**
   - Declarar `@tanstack/react-query` en `apps/floripa-dignidade/package.json` y montar un proveedor
     cliente encapsulado (`QueryClientProvider`) en la capa de aplicación sin bloquear el SSR
     inicial.
   - Habilitar _pre-fetching_ con validación Zod en `/[locale]/observatorio/gastos-publicos` y
     `/[locale]/transparencia`, e implementar cola física de mutaciones offline conectada a
     `useGlobalStateStore` (`sync`).
4. **Purga Léxica y Pruebas Espejo (Mediano Plazo):**
   - Añadir suites espejo en `tests/src/lib/shared/state-store/` y `tests/src/lib/core/analytics/`
     (cubriendo `ResolveSafeClientStorage`, `MigratePersistedStoreState`, `StateHydrationAuditor` y
     `CaptureAnalyticsEvent`), y retirar los alias/términos heredados (`IGlobalSovereignStore`,
     `Sovereign`, `Aduana`, `Búnker`, `Neural Sentinel`) tras verificar cero consumidores.

   ***
