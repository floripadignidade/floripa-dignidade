# @floripa-dignidade/shared-state-store

**Versión:** `1.1.0`  
**Estándar:** OEDP-V18.1 · ISO/IEC 11179 · ISO/IEC 25010 · ADR 0025 · ADR 0030  
**Etiquetas Nx:** `scope:shared` · `type:logic` · `platform:web`

## 1. Propósito Arquitectónico

Almacén global reactivo en cliente basado en **Zustand 5** con persistencia selectiva en
`localStorage`, adaptador isomórfico seguro para SSR/Edge (`ResolveSafeClientStorage`), migración
transparente de claves históricas (`ReadStorageWithLegacyMigration`), auditoría post-rehidratación
(`StateHydrationAuditor`) y sensores pasivos de conectividad y presencia ciudadana.

## 2. Arquitectura y Flujo de Datos

```mermaid
flowchart LR
  C["@floripa-dignidade/contracts"] --> SS["@floripa-dignidade/shared-state-store"]
  U["@floripa-dignidade/shared-utility"] --> SS
  T["@floripa-dignidade/telemetry"] --> SS
  SS --> APP["apps/floripa-dignidade (PersistenceGuardian)"]
  SS --> MOD["libs/modules/* (Hooks de Dominio)"]
```

## 3. Superficie Pública Exportada (`src/index.ts`)

- **`SHARED_STATE_STORE_VERSION`** (`'1.1.0'`)
- **Store y Contratos:** `useGlobalStateStore`, `IGlobalInfrastructureStore`, `GlobalStateSchema`,
  `IGlobalStateADN` y sub-esquemas/tipos de identidad, presencia, gobernanza, caché de impacto y
  sincronización.
- **Proveedores y Sensores React:** `PersistenceGuardian` (listeners pasivos `online` / `offline`),
  `usePresenceSentry` (presencia y heartbeat cada `120s`).
- **Slices Activos:** `ui` (volátil), `reputation` (identidad + caché `[0, 1]`), `sync`
  (conectividad + cola offline), `presence` (disponibilidad + push token) y `governance` (delegación
  de voto + grupos favoritos).

## 4. Verificación Terminal (`pnpm`)

```bash
pnpm exec nx typecheck @floripa-dignidade/shared-state-store
pnpm exec nx lint @floripa-dignidade/shared-state-store
pnpm exec nx build @floripa-dignidade/shared-state-store
pnpm weaver:build
pnpm format:check
```
