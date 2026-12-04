# CONTEXT-utility — Utilidades Transversales, Privacidad LGPD, Seguridad Pura y Storage (`libs/shared/utility`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `libs/shared/utility`
- **Archivo conceptual:** `.docs-projects/libs/shared/utility/CONTEXT-utility.md`
- **Paquete:** `@floripa-dignidade/shared-utility` (`v1.3.0` sincronizada en `package.json` y
  `SHARED_UTILITY_VERSION`, `private: true`, `type: "module"`, `sideEffects: false`,
  `exports: { ".": "./src/index.ts", "./server": "./src/server.ts" }`)
- **Tags Nx:** `scope:shared`, `type:logic`, `platform:isomorphic`
- **Verificación (`pnpm`):**
  - `pnpm exec nx typecheck @floripa-dignidade/shared-utility`
    (`tsc -p libs/shared/utility/tsconfig.lib.json --noEmit`)
  - `pnpm exec nx lint @floripa-dignidade/shared-utility` (`@nx/eslint:lint`)
  - `pnpm exec nx build @floripa-dignidade/shared-utility` (`@nx/js:swc` $\rightarrow$
    `dist/libs/shared/utility`)
  - `pnpm audit:workspace` · `pnpm format:check`
- **Estándares aplicables:** OEDP-V18.1 (Source-First / Clean Paths), ISO/IEC 11179, ISO/IEC 25010,
  ISO/IEC 27001, ADR 0015 (TLS obligatorio y cuota S3), LGPD (Lei 13.709/2018 — enmascaramiento
  PII).

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Proveer utilidades transversales de lógica pura (isomórficas en `.`) y
  el pipeline servidor de carga multimedia hacia Supabase Storage (`./server`): endurecimiento HTTP,
  fusión de clases Tailwind, resolución pura de presencia ciudadana, evaluación pura de fortaleza de
  contraseñas, resolución segura de rutas por rol, enmascaramiento PII (LGPD) y validación/carga
  multimedia con cuota `15 MiB`.
- **Lo que SÍ hace:**
  - Enmascara CPF/CNPJ (`BRAZILIAN_DOCUMENT`), nombres civiles (`CITIZEN_NAME`, con `.trim()`
    defensivo) y correos electrónicos (`ELECTRONIC_MAIL`, con `.trim()`) con correlación unificada
    (`ResolveCorrelationIdentifier`), validación `.parse()` y metadatos `Object.freeze`
    (`MaskCitizenIdentity`).
  - Evalúa entropía de contraseñas de forma pura (`EvaluatePasswordStrength`: puntaje `0..4` y
    cumplimiento de 5 criterios).
  - Resuelve rutas localizadas de destino post-autenticación por rol con protección
    anti-Open-Redirect (`ResolveRoleDashboardRoute` y `ROLE_DASHBOARD_SUBPATH_BY_ROLE_MAPPING`).
  - Expone la colección congelada de `4` cabeceras de seguridad HTTP vigentes
    (`GLOBAL_SECURITY_HEADERS_COLLECTION` respaldada en `GlobalSecurityHeaders.json`).
  - Fusiona clases Tailwind (`GlobalStyleClassMerger` = `twMerge(clsx(...))`) y resuelve presencia
    pura (`DetermineTargetPresenceStatus`).
  - Aísla en `@floripa-dignidade/shared-utility/server` (`src/server.ts`) la carga multimedia
    (`PersistMultimediaEvidence` + `ExecuteCloudStorageUpload`) con soporte `PUBLIC` /
    `AUTHENTICATED`.
- **Lo que NO hace:**
  - No gestiona estado reactivo React/Zustand ni cookies/tokens criptográficos de sesión.
  - No expone `ValidateEnvironmentContract` ni `SUPABASE_SERVICE_ROLE_KEY` desde su punto de entrada
    raíz `.` (`src/index.ts`).

---

## 3. Convenciones e Invariantes Obligatorios

1. **Segregación Cliente/Servidor (`exports` `"."` vs `"./server"`):** El barril raíz
   (`src/index.ts`) permanece libre de dependencias servidor; `PersistMultimediaEvidence` y
   `ExecuteCloudStorageUpload` se importan desde `@floripa-dignidade/shared-utility/server`.
2. **Aduana Zod e inmutabilidad:** Todos los contratos aplican `.readonly()`, Branded Types y
   metadatos `Object.freeze(...)`.
3. **Isomorfismo binario (cero Node `Buffer`):** Solo `Blob`, `ArrayBuffer` y `Uint8Array`.
4. **Transporte TLS, cuota SRE (`15 MiB`) y reporte único:** Toda URL exige `https://`; límite de
   `15_728_640` bytes (`MAXIMUM_MULTIMEDIA_FILE_SIZE_BYTES_QUANTITY`).
5. **Anti-Path Traversal y anti-Open-Redirect:** `SanitizeOrganizationPathSegment`,
   `SanitizeStorageFileName` y `ResolveRoleDashboardRoute` bloquean `..`, `//`, rutas externas y
   bucles `/unauthorized` / `/error`.
6. **Clean Paths & Source-First:** `tsconfig*.json` fija `composite: false`, `noEmit: true`,
   `declaration: false` y `tsc --noEmit` en `project.json`.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`33` archivos)

```text
libs/shared/utility/
├── package.json | project.json | README.md | tsconfig.json | tsconfig.lib.json
└── src/
    ├── index.ts                                        # Barril isomórfico (SHARED_UTILITY_VERSION = '1.3.0')
    ├── server.ts                                       # Entrypoint servidor (PersistMultimediaEvidence + ExecuteCloudStorageUpload)
    ├── styles/
    │   └── GlobalStyleClassMerger.ts
    ├── headers/
    │   ├── GlobalSecurityHeaders.json
    │   └── GlobalSecurityHeaders.ts
    ├── logic/
    │   ├── DetermineTargetPresenceStatus.ts
    │   ├── EvaluatePasswordStrength.ts                 # Evaluador puro 0..4 (sin dependencias)
    │   ├── ResolveRoleDashboardRoute.ts                # Enrutamiento seguro por rol (contracts)
    │   ├── MaskSovereignIdentity.ts
    │   ├── schemas/MaskSovereignIdentity.schema.ts
    │   └── masking/{ApplyBrazilianDocumentMask,ApplyCitizenNameMask,ApplyElectronicMailMask}.ts
    └── storage/
        ├── PersistMultimediaEvidence.ts
        ├── schemas/{MultimediaEvidence,EnterpriseStoragePath,MultimediaVaultResult,CloudStorageUpload}.schema.ts
        └── logic/{TransformToSovereignBinary,SanitizeOrganizationPathSegment,SanitizeStorageFileName,GenerateSovereignStoragePath,BuildStorageUploadEndpointUrl,BuildCloudStorageUploadHeaders,ConvertUint8ArrayToExactArrayBuffer,NormalizeCloudStorageUploadError,ExecuteCloudStorageUpload,BuildStorageAccessUrl}.ts
```

### 4.2. Ficha Funcional Consolidada

- **Privacidad LGPD, Estilos, Presencia y Storage (`./server`):** Operación isomórfica validada y
  carga multimedia segregada en `./server`.
- **Seguridad Pura y Enrutamiento por Rol (`2026-12-03`):** `EvaluatePasswordStrength` y
  `ResolveRoleDashboardRoute` desacoplan a `@floripa-dignidade/shared-ui-foundry` respecto a
  `scope:modules` (`@floripa-dignidade/identity`).

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** Ola 3.5 completada + incorporación de `EvaluatePasswordStrength` y
  `ResolveRoleDashboardRoute` (`2026-12-03`).
- **`[PROYECTADO]`** Migrar `@floripa-dignidade/identity` para re-exportar ambos átomos desde
  `@floripa-dignidade/shared-utility` sin duplicación y probar en `tests/src/lib/shared/utility/`.

---

## 6. Dependencias y Flujo de Datos

- **Consume:** `@floripa-dignidade/contracts`, `@floripa-dignidade/environment-validator` (solo
  `./server`), `@floripa-dignidade/exceptions`, `@floripa-dignidade/telemetry`, `clsx`,
  `tailwind-merge`, `zod`, `@swc/helpers`.
- **Consumido por:** `libs/shared/state-store`, `libs/shared/ui-foundry`, `apps/floripa-dignidade`,
  `libs/modules/*`, `libs/tools`.

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos (`2026-12-03`)

- Declarado `@floripa-dignidade/contracts` en `package.json` y expuestos `EvaluatePasswordStrength`
  y `ResolveRoleDashboardRoute` para cumplir `@nx/enforce-module-boundaries` en `ui-foundry`.

### Mejoras Pendientes

- Sincronizar `@floripa-dignidade/identity` para re-exportar ambas funciones desde
  `@floripa-dignidade/shared-utility` en el próximo turno y añadir pruebas espejo en
  `tests/src/lib/shared/utility/`.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\shared\utility
```
