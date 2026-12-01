# @floripa-dignidade/shared-utility

**Versión:** `1.3.0`  
**Estándar:** OEDP-V18.1 · ISO/IEC 11179 · ISO/IEC 25010 · ISO/IEC 27001 · LGPD (Lei 13.709/2018) ·
ADR 0015  
**Etiquetas Nx:** `scope:shared` · `type:logic` · `platform:isomorphic`

## 1. Propósito Arquitectónico

Biblioteca transversal de utilidades puras, protección de identidad bajo la LGPD, cabeceras HTTP de
seguridad, fusión de clases Tailwind CSS, determinación de presencia en cliente e infraestructura de
carga multimedia en Supabase Storage con aislamiento explícito entre el punto de entrada isomórfico
(`.`) y el punto de entrada servidor (`./server`).

## 2. Arquitectura y Puntos de Entrada

```mermaid
flowchart LR
  ENV["@floripa-dignidade/environment-validator"] --> SRV["shared-utility/server"]
  EXC["@floripa-dignidade/exceptions"] --> SRV
  TEL["@floripa-dignidade/telemetry"] --> ROOT["shared-utility (Isomórfico)"]
  TEL --> SRV
  ROOT --> UI["apps / ui-foundry / state-store / modules"]
  SRV --> API["Server Actions / API Routes"]
```

- **`@floripa-dignidade/shared-utility` (`src/index.ts`):** Exporta `SHARED_UTILITY_VERSION`,
  `MaskCitizenIdentity`, `GlobalStyleClassMerger`, `GLOBAL_SECURITY_HEADERS_COLLECTION`,
  `DetermineTargetPresenceStatus` y contratos/sanitizadores puros de almacenamiento.
- **`@floripa-dignidade/shared-utility/server` (`src/server.ts`):** Exporta el orquestador servidor
  `PersistMultimediaEvidence` y el despachador binario `ExecuteCloudStorageUpload` (evitando exponer
  `ValidateEnvironmentContract` en bundles de navegador).

## 3. Verificación Terminal (`pnpm`)

```bash
pnpm exec nx typecheck @floripa-dignidade/shared-utility
pnpm exec nx lint @floripa-dignidade/shared-utility
pnpm exec nx build @floripa-dignidade/shared-utility
pnpm audit:workspace
pnpm format:check
```
