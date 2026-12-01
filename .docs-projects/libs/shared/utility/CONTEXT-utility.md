# CONTEXT-utility — Utilidades Transversales, Privacidad LGPD y Storage (`libs/shared/utility`)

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
  fusión de clases Tailwind, resolución pura de presencia ciudadana, enmascaramiento PII (LGPD) y
  validación/carga multimedia con cuota `15 MiB`.
- **Lo que SÍ hace:**
  - Enmascara CPF/CNPJ (`BRAZILIAN_DOCUMENT`), nombres civiles (`CITIZEN_NAME`, con `.trim()`
    defensivo) y correos electrónicos (`ELECTRONIC_MAIL`, con `.trim()`) con correlación unificada
    (`ResolveCorrelationIdentifier`), validación `.parse()` y metadatos `Object.freeze`
    (`MaskCitizenIdentity`).
  - Expone la colección congelada de `4` cabeceras de seguridad HTTP vigentes
    (`GLOBAL_SECURITY_HEADERS_COLLECTION` respaldada en `GlobalSecurityHeaders.json`, sin
    `X-Powered-By` ni `X-XSS-Protection`).
  - Fusiona clases Tailwind evitando colisiones de especificidad (`GlobalStyleClassMerger` =
    `twMerge(clsx(...))`).
  - Resuelve el estado ontológico de presencia ciudadana (`ONLINE` / `AWAY` / `OFFLINE`) como
    función hoja pura (`DetermineTargetPresenceStatus`).
  - Aísla en `@floripa-dignidade/shared-utility/server` (`src/server.ts`) la orquestación de subida
    (`PersistMultimediaEvidence` + `ExecuteCloudStorageUpload`) sin doble reporte forense y con
    soporte `PUBLIC` / `AUTHENTICATED` en `BuildStorageAccessUrl`.
- **Lo que NO hace:**
  - No gestiona estado reactivo React/Zustand ni listeners de navegador (reside en
    `libs/shared/state-store`).
  - No expone `ValidateEnvironmentContract` ni `SUPABASE_SERVICE_ROLE_KEY` desde su punto de entrada
    raíz `.` (`src/index.ts`).
  - No posee diccionarios `src/lib/i18n/` ni pruebas espejo en `tests/` todavía.

---

## 3. Convenciones e Invariantes Obligatorios

1. **Segregación Cliente/Servidor (`exports` `"."` vs `"./server"`):** El barril raíz
   (`src/index.ts`) permanece libre de dependencias servidor; `PersistMultimediaEvidence` y
   `ExecuteCloudStorageUpload` se importan desde `@floripa-dignidade/shared-utility/server`.
2. **Aduana Zod e inmutabilidad:** Todos los contratos (`MaskIdentityParametersSchema`,
   `MultimediaEvidencePayloadSchema`, `EnterpriseStoragePathLiteralSchema`,
   `CloudStorageUploadParametersSchema`, `MultimediaVaultResultSchema`) aplican `.readonly()` y
   Branded Types (`TMaskedIdentityLiteral`, `TEvidenceIdentifier`, `TEnterpriseStoragePathLiteral`),
   y los identificadores telemétricos usan `.parse(...)` con `Object.freeze(...)` en metadatos.
3. **Isomorfismo binario (cero Node `Buffer`):** Las transformaciones operan exclusivamente con
   `Blob`, `ArrayBuffer` y `Uint8Array` (`ConvertUint8ArrayToExactArrayBuffer` evita `as any` para
   `BodyInit`).
4. **Transporte TLS, cuota SRE (`15 MiB`) y reporte único:** Toda URL exige `https://`; límite de
   `15_728_640` bytes (`MAXIMUM_MULTIMEDIA_FILE_SIZE_BYTES_QUANTITY`); `PersistMultimediaEvidence`
   evita duplicar `ReportForensicException` cuando el sub-átomo ya reportó la `GlobalBaseException`.
5. **Anti-Path Traversal en S3:** `SanitizeOrganizationPathSegment` y `SanitizeStorageFileName`
   aplican validación de tipo segura, NFD sin diacríticos, ASCII minúsculas y bloqueo de `..` /
   `//`.
6. **Clean Paths & Source-First:** `tsconfig.json` y `tsconfig.lib.json` fijan `composite: false`,
   `noEmit: true`, `declaration: false`, `"module": "Preserve"`,
   `"include": ["src/**/*.ts", "src/**/*.json"]`, cero `outDir` residual y cero `"references"`, con
   `tsc --noEmit` en `project.json`.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`31` archivos)

```text
libs/shared/utility/
├── package.json | project.json | README.md | tsconfig.json | tsconfig.lib.json
└── src/
    ├── index.ts                                        # Barril isomórfico (SHARED_UTILITY_VERSION = '1.3.0')
    ├── server.ts                                       # Entrypoint servidor (PersistMultimediaEvidence + ExecuteCloudStorageUpload)
    ├── styles/
    │   └── GlobalStyleClassMerger.ts                   # twMerge(clsx(...))
    ├── headers/
    │   ├── GlobalSecurityHeaders.json                  # 4 cabeceras HTTP modernas de hardening
    │   └── GlobalSecurityHeaders.ts                    # Colección congelada readonly ISecurityHeader[]
    ├── logic/
    │   ├── DetermineTargetPresenceStatus.ts            # Leaf function: OFFLINE > AWAY > ONLINE
    │   ├── MaskSovereignIdentity.ts                    # Orquestador MaskCitizenIdentity (.parse + freeze + alias @deprecated)
    │   ├── schemas/MaskSovereignIdentity.schema.ts     # Estrategias + parámetros Zod (.readonly)
    │   └── masking/
    │       ├── ApplyBrazilianDocumentMask.ts           # CPF (11) / CNPJ (14) / fallback
    │       ├── ApplyCitizenNameMask.ts                 # .trim() + Nombre + inicial apellido / 'CIDADÃO'
    │       └── ApplyElectronicMailMask.ts              # .trim() + a***z@dominio.com
    └── storage/
        ├── PersistMultimediaEvidence.ts                # Orquestador <= 150 líneas (reporte único, ./server)
        ├── schemas/
        │   ├── MultimediaEvidence.schema.ts            # MAXIMUM_MULTIMEDIA_FILE_SIZE_BYTES_QUANTITY (15 MiB)
        │   ├── EnterpriseStoragePath.schema.ts         # Clave S3 branded + metadatos
        │   ├── CloudStorageUpload.schema.ts            # Parámetros HTTPS + timeouts + upsert
        │   └── MultimediaVaultResult.schema.ts         # Salida HTTPS + path branded
        └── logic/
            ├── TransformToSovereignBinary.ts           # TransformToStandardBinaryBuffer (+ alias @deprecated)
            ├── SanitizeOrganizationPathSegment.ts      # Purifica tenant segment (max 64, fallback GLOBAL_FLORIPA)
            ├── SanitizeStorageFileName.ts              # NFD ASCII lowercase max 120 chars
            ├── GenerateSovereignStoragePath.ts         # GenerateEnterpriseStoragePath (+ alias @deprecated)
            ├── BuildStorageUploadEndpointUrl.ts        # {url}/storage/v1/object/{bucket}/{path}
            ├── BuildCloudStorageUploadHeaders.ts       # Bearer + apikey + Content-Type + x-upsert + cache-control
            ├── ConvertUint8ArrayToExactArrayBuffer.ts  # Copia exacta a ArrayBuffer para fetch BodyInit
            ├── NormalizeCloudStorageUploadError.ts     # Mapea Abort/Timeout->504 y otros->500
            ├── ExecuteCloudStorageUpload.ts            # POST binario <= 150 líneas (./server)
            └── BuildStorageAccessUrl.ts                # {url}/storage/v1/object/{public|authenticated}/{bucket}/{path}
```

### 4.2. Ficha Funcional por Aparato

#### A. Privacidad LGPD (`MaskSovereignIdentity.ts`, `schemas/`, `masking/*`)

- **`MaskCitizenIdentity(parameters, correlationFallback?)`:** Valida con
  `MaskIdentityParametersSchema.safeParse()`, resuelve correlación con
  `ResolveCorrelationIdentifier`, normaliza y delega en `ApplyBrazilianDocumentMask`,
  `ApplyCitizenNameMask` (`.trim()` defensivo) o `ApplyElectronicMailMask` (`.trim()` defensivo),
  sellando `TMaskedIdentityLiteral` con `.parse(...)` y congelando metadatos. Mantiene alias
  `@deprecated MaskSovereignIdentity` para consumidores de `Ola 5.3`.

#### B. Seguridad HTTP, Estilos y Presencia (`headers/`, `styles/`, `DetermineTargetPresenceStatus.ts`)

- **`GlobalSecurityHeaders.{json,ts}`:** `4` cabeceras HTTP congeladas (`X-Content-Type-Options`,
  `X-Frame-Options`, `Referrer-Policy`, `Strict-Transport-Security`), consumidas en
  `apps/floripa-dignidade/next.config.js`.
- **`GlobalStyleClassMerger.ts`:** Encapsula `twMerge(clsx(...))` bajo `verbatimModuleSyntax`.
- **`DetermineTargetPresenceStatus.ts`:** Función hoja pura (`OFFLINE` > `AWAY` > `ONLINE`).

#### C. Almacenamiento Multimedia (`src/server.ts`, `PersistMultimediaEvidence.ts`, `storage/*`)

- **`PersistMultimediaEvidence.ts` (`<= 150` líneas):** Valida payload contra
  `MultimediaEvidencePayloadSchema`, lee `ValidateEnvironmentContract()`, normaliza binario
  (`TransformToStandardBinaryBuffer`), genera clave UTC (`GenerateEnterpriseStoragePath`), ejecuta
  `ExecuteCloudStorageUpload` (`<= 150` líneas), genera URL (`BuildStorageAccessUrl` con soporte
  `PUBLIC` / `AUTHENTICATED`) y certifica `MultimediaVaultResultSchema`, sin duplicar
  `ReportForensicException`.

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** **Ola 3.5 (`3/3` aparatos — Cierre Completado):**
  - Aparato 1: Retiro de `X-Powered-By` y `X-XSS-Protection` en `GlobalSecurityHeaders.json`,
    `Object.freeze` en `GlobalSecurityHeaders.ts`, `.trim()` defensivo en `ApplyCitizenNameMask` /
    `ApplyElectronicMailMask`, `.parse()` + `ResolveCorrelationIdentifier` + `Object.freeze` en
    `MaskSovereignIdentity.ts`, y purga léxica en `logic/` y `styles/`.
  - Aparato 2: Eliminación de doble `CRITICAL` / `ReportForensicException` y reducción `<= 150`
    líneas en `PersistMultimediaEvidence.ts` y `ExecuteCloudStorageUpload.ts`; soporte
    `PUBLIC`/`AUTHENTICATED` y saneamiento en `BuildStorageAccessUrl.ts`; guardas defensivas y purga
    léxica en `storage/schemas/*` y `storage/logic/*`.
  - Aparato 3: Creación de `src/server.ts` (`./server` en `package.json`, `tsconfig.base.json`,
    `apps/floripa-dignidade/tsconfig.app.json` y `apps/content-manager-system/tsconfig.app.json`),
    barril raíz isomórfico en `src/index.ts`, sincronía `"version": "1.3.0"`, `project.json` con
    `--noEmit`, `tsconfig*.json` _Source-First_ puro y `README.md` bajo `OEDP-V18.1`.
- **`[PARCIAL]`** Alineación MIME y privacidad de `media-vault` en Supabase (`video/*` y `audio/*`
  admitidos en esquema frente a `image/*` + `application/pdf` y `public = TRUE` en
  `database/02_ecosystem_operational_ledgers.sql`).
- **`[PROYECTADO]`** URLs firmadas (`/object/sign/...`) o bucket privado en `database/04_*.sql`,
  consumo activo de `@floripa-dignidade/shared-utility/server` en `/denuncia` / `whatsapp`, y
  pruebas unitarias espejo en `tests/src/lib/shared/utility/`.

---

## 6. Dependencias y Flujo de Datos

- **Consume:**
  - `@floripa-dignidade/environment-validator` (`ValidateEnvironmentContract` en `src/server.ts`
    solamente)
  - `@floripa-dignidade/exceptions` (`GlobalBaseException`, `ValidationException`,
    `MapHttpErrorToException`)
  - `@floripa-dignidade/telemetry` (`EmitTelemetrySignal`, `ResolveCorrelationIdentifier`,
    `ModuleIdentifierSchema`, `OperationCodeSchema`, `ReportForensicException`,
    `TraceExecutionTime`, schemas/tipos)
  - `clsx`, `tailwind-merge`, `zod`, `@swc/helpers`
- **Consumido por:**
  - `.` (isomórfico): `libs/shared/state-store` (`DetermineTargetPresenceStatus`),
    `libs/shared/ui-foundry` (`GlobalStyleClassMerger`, `MaskCitizenIdentity`),
    `apps/floripa-dignidade` (`next.config.js`, `ExpenditureTableRow.tsx`),
    `libs/modules/{identity,newsletter,messaging-engine,whatsapp/communication-service}` y
    `libs/tools` (`SanitizeAndSampleTableRows.ts`).
  - `./server`: reservado para flujos servidor de carga de evidencias (`/denuncia`, `whatsapp`).

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos en Ola 3.5 (`3/3` Aparatos — Cierre Completado)

- **Cabeceras obsoletas/fingerprinting (`X-Powered-By`, `X-XSS-Protection`):** Eliminadas de
  `GlobalSecurityHeaders.json`.
- **Acoplamiento de `ValidateEnvironmentContract` en barril raíz:** Separado en
  `@floripa-dignidade/shared-utility/server` (`src/server.ts`) con mapeo en `tsconfig.base.json` y
  `apps/*/tsconfig.app.json`.
- **Edge case en `ApplyCitizenNameMask`:** Corregido `.trim()` defensivo y respaldo `'CIDADÃO'`.
- **Doble reporte forense y extensión `> 150` líneas en `PersistMultimediaEvidence` /
  `ExecuteCloudStorageUpload`:** Unificados ambos a `<= 150` líneas evitando re-reportar excepciones
  ya reportadas.
- **`README.md` vacío, versión (`1.1.0` $\rightarrow$ `1.3.0`), `project.json` (`--noEmit`),
  `tsconfig*.json` (_Source-First_ puro) y deuda léxica:** Resueltos bajo `OEDP-V18.1`.

### Mejoras Pendientes (Ciclo de Base de Datos / Módulos `Ola 5`)

1. **Paridad MIME y bucket privado para evidencias sensibles (`database/04_*.sql`):**
   - _Hallazgo:_ `MultimediaEvidence.schema.ts` permite `video/*` y `audio/*`, mientras
     `database/02_ecosystem_operational_ledgers.sql` restringe `media-vault` a
     `image/{jpeg,png,webp,avif}` y `application/pdf` con `public = TRUE`.
   - _Propuesta gradual:_ Provisionar bucket privado o URLs firmadas (`/object/sign/...`) para
     `HUMAN_RIGHTS_PROOF` / `CITIZEN_REPORT` y habilitar MIME multimedia en `database/04_*.sql`.
2. **Retiro de aliases `@deprecated` en Ola 5:**
   - _Hallazgo:_ `MaskSovereignIdentity`, `GenerateSovereignStoragePath` y
     `TransformToSovereignBinary` permanecen como aliases `@deprecated` (consumidos aún por
     `messaging-engine`).
   - _Propuesta gradual:_ Migrar `DispatchPushNotification.ts` / `SendDirectMessage.ts` en **Ola
     5.3**, añadir suite espejo en `tests/` y retirar los aliases al cerrar consumidores.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

Para auditar o modificar este paquete desde `_granular-snapshoots/targets-list.txt`
(`pnpm run granular`):

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\shared\utility
```
