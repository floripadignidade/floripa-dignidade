# BITÁCORA DE ARQUITECTURA Y DECISIONES TÉCNICAS (OEDP-V18.1)

**Código:** FD-HIST-LOG-01 / OEDP-V18.1  
**Estado de Verificación:** SANEADO Y AUDITADO CONTRA CÓDIGO REAL  
**Última Actualización:** `2026-11-22`

---

## [2026-11-09] HITO 01: Saneamiento de Grafo, Nivelación Source-First y Estabilización de Typecheck

### Contexto y Diagnóstico

Al ejecutar `pnpm typecheck` en el monorepo, `25` proyectos fallaron debido a `4` frentes de
desestabilización:

1. Punteros de compilación hacia rutas inexistentes (`libs/modules/pmf-open-data-engine/`).
2. Contaminación de bloques `references` inyectados por Nx en proyectos configurados con
   `noEmit: true`, provocando `TS6306` y `TS6310`.
3. Punteros residuales en `compilerOptions.paths` hacia archivos `.d.ts` en `dist/out-tsc/`,
   contradiciendo la doctrina _Source-First_ y arrojando `TS2307`.
4. Archivos físicamente truncados en `libs/modules/municipal-open-data-engine/`.

### Decisiones Arquitectónicas Inmutables

1. **Unificación de Identidad Canónica (ISO/IEC 11179):**
   - El proyecto ubicado en `libs/engines/data-ingestion-engine/` asume la identidad
     `@floripa-dignidade/data-ingestion-engine`.
   - Se ajustan sus etiquetas a `scope:engines`, `type:data` y `platform:isomorphic`.
2. **Adopción Universal de _Source-First_ (OEDP-V18.1):**
   - Se purgan todas las referencias `dist/out-tsc` en los archivos `tsconfig.lib.json`.
   - Se elimina la propiedad obsoleta `baseUrl` de todas las configuraciones TypeScript.
   - Las bibliotecas no emiten binarios intermedios durante el typecheck (`noEmit: true`,
     `composite: false`), resolviendo dependencias directamente desde sus puntos de entrada
     `src/index.ts`.
3. **Erradicación de Referencias Compuestas en Proyectos Hoja:**
   - Se eliminan los bloques `"references": [...]` en aplicaciones (`apps/floripa-dignidade`,
     `apps/content-manager-system`) y librerías que no compilan mediante proyectos compuestos.
4. **Purga de Módulos Residuales:**
   - La lógica truncada de `libs/modules/municipal-open-data-engine/` se consolida en el motor
     canónico bajo `libs/engines/`, eliminando duplicidad.

---

## [2026-11-09] HITO 02: Nivelación Universal Source-First, Saneamiento de Datos Fiscales y Desacoplamiento de Grafo

### Contexto y Diagnóstico

Tras la auditoría forense del monorepo (Snapshot `683` archivos), se identificaron fallas críticas
que bloqueaban `pnpm typecheck` y amenazaban el despliegue en Vercel:

1. Fragmentación del motor fiscal municipal en `3` carpetas (`pmf-open-data-engine`,
   `municipal-open-data-engine` y `data-ingestion-engine`), con el archivo orquestador físicamente
   desconectado de su barril de exportación (`src/index.ts`).
2. Bucle de recursión circular infinito en `libs/shared/utility/tsconfig.json`
   (`"extends": "./tsconfig.json"`).
3. Residuos de compilación compuesta legada (`composite: true`, `noEmit: false`, `baseUrl: "."`,
   rutas a `dist/out-tsc`) en `shared/utility`, `modules/newsletter` y `shared/design-system`.
4. Referencias compuestas cruzadas residuales (`references: [...]`) en `interaction-engine` y
   `messaging-engine` apuntando a librerías con `noEmit: true`, arrojando `TS6306` y `TS6310`.
5. Atrapamiento accidental de excepciones de control de flujo de Next.js (`NEXT_REDIRECT`) dentro
   del bloque `try/catch` de `observatorio/gastos-publicos/page.tsx`.

### Decisiones Arquitectónicas Inmutables y Acciones Ejecutadas

1. **Consolidación Canónica de Ingesta Fiscal:**
   - Se estableció `libs/engines/data-ingestion-engine` como la única biblioteca autorizada
     (`scope:engines`, `type:data`).
   - Se materializó el orquestador `SyncMunicipalityExpenditure.ts` en
     `libs/engines/data-ingestion-engine/src/lib/logic/orchestrators/`, tipado con Branded Types y
     telemetría SRE.
   - Se actualizaron todos los consumidores del Observatorio (`page.tsx`, `ExpenditureTable.tsx`,
     `ExpenditureTableRow.tsx` y `CalculateObservatoryMetrics.ts`) para importar canónicamente desde
     `@floripa-dignidade/contracts` y `@floripa-dignidade/data-ingestion-engine`.
2. **Erradicación de Recursión Circular en `shared/utility`:**
   - Se restauró `libs/shared/utility/tsconfig.json` extendiendo limpiamente
     `../../../tsconfig.base.json` (`composite: false`, `noEmit: true`, `files: []`).
   - Se niveló `libs/shared/utility/tsconfig.lib.json` a _Source-First_ puro, purgando `baseUrl`,
     `composite: true` y punteros a `dist/out-tsc`.
3. **Erradicación de Referencias Compuestas en Capa de Módulos:**
   - Se sanearon los archivos `tsconfig.lib.json` de `newsletter`, `design-system`,
     `interaction-engine` y `messaging-engine`, fijando `composite: false`, `noEmit: true`,
     `references: []` e inyectando tipos de React 19 donde correspondía.
4. **Sincronización Raíz de Alias (`tsconfig.base.json` y Apps):**
   - Se incorporó `@floripa-dignidade/data-ingestion-engine` en `tsconfig.base.json`, manteniendo
     temporalmente el puente `@floripa-dignidade/pmf-open-data-engine` para evitar roturas.
   - Se homogeneizaron y alfabetizaron los mapas `paths` en
     `apps/floripa-dignidade/tsconfig.app.json` y `apps/content-manager-system/tsconfig.app.json`,
     eliminando el alias obsoleto y el archivo fantasma `index.d.ts`.
5. **Inmunización de Redirección Perimetral en Next.js App Router:**
   - Se extrajo `await ValidateObservatoryAccess(...)` fuera del bloque `try/catch` de datos en la
     página del observatorio, permitiendo que la señal `NEXT_REDIRECT` de Next.js opere sin ser
     tratada como colapso de servidor.

---

## [2026-11-09] HITO 03: Diagnóstico de Sincronización Nx y Plan de Desacoplamiento de Dependencias Fantasma

### Contexto y Diagnóstico Forense

Al ejecutar `pnpm typecheck`, `22` proyectos compilaron nominalmente. Los `10` proyectos restantes
presentaron fallos atribuibles a tres factores externos:

1. El generador `@nx/js:typescript-sync` forzó interactivamente la inserción de bloques `references`
   en `apps/floripa-dignidade`, `identity` y `data-ingestion-engine`, colisionando con el estándar
   `noEmit: true` y arrojando `TS6306`/`TS6310`.
2. Aislamiento estricto de `pnpm` provocando `TS2307` por dependencias no elevadas a la raíz del
   monorepo (`exceljs`, `clsx`, `tailwind-merge`, `@radix-ui/react-slot`).
3. Declaración impropia de `@testing-library/jest-dom` en el array `types` de
   `tests/tsconfig.lib.json` provocando `TS2688`.

### Decisiones Arquitectónicas Inmutables

1. **Desactivación de `typescript-sync` en `nx.json`:** Se prohíbe la sincronización automática de
   referencias de proyecto para salvaguardar la doctrina _Source-First_.
2. **Elevación de Dependencias Críticas al Root:** Instalar a nivel de workspace (`-w`) los paquetes
   compartidos por múltiples librerías para garantizar resolución en cualquier contexto de
   compilación.
3. **Saneamiento Definitivo de Aplicaciones:** Ambas aplicaciones (`floripa-dignidade` y
   `content-manager-system`) quedan alineadas respecto a alias legados y archivos fantasmas.

---

## [2026-11-09] HITO 04: Purga Semántica OEDP-V18.1, Nivelación de Ingesta Fiscal y Cierre de Brechas de Persistencia

### Contexto y Diagnóstico Forense

Se ejecutó una auditoría integral de `10` dimensiones técnicas sobre el monorepo (Snapshot de `682`
archivos), identificando focos residuales de inestabilidad, asimetría relacional y persistencia de
metáforas informales:

1. Simulación estática (_mock_) de partidas fiscales en `SyncMunicipalityExpenditure.ts`.
2. Asimetría en la clave primaria y rol RLS de `database/01_identity_identities_ledger.sql` frente
   al esquema maestro y el contrato `IdentityPhysicalRecordSchema`.
3. Ruta de importación rota (`TS2307`) en `UserIdentity.schema.ts` hacia un subdirectorio
   `schemas/UserAccessRole.schema.js` inexistente.
4. Divergencia en las firmas de presencia entre `CalculatePresenceSovereignSignature.ts`
   `[DEUDA_NOMENCLATURA_PARA_PURGA]` (JSON) y `CalculatePresenceStateSignature.ts` (concatenación
   por tuberías `|`).
5. Persistencia de identificadores heredados en aparatos clave de utilidad y mensajería
   (`MaskSovereignIdentity.ts`, `GenerateSovereignStoragePath.ts`, `TransformToSovereignBinary.ts`,
   `CreateSovereignDatabaseHeaders.ts`, `ManageSovereignMembership.ts`
   `[DEUDA_NOMENCLATURA_PARA_PURGA]`).

### Decisiones Arquitectónicas Inmutables y Acciones Ejecutadas

1. **Adquisición HTTP de Gastos Públicos con Resiliencia SRE:**
   - Se refactorizó `SyncMunicipalityExpenditure.ts`, implementando un cliente de red con
     `AbortSignal.timeout(8000)` y contingencia certificada de referencia institucional ante caídas
     de los portales gubernamentales.
2. **Saneamiento Relacional del Ledger de Identidades:**
   - Se homologó `01_identity_identities_ledger.sql` a `citizen_id UUID PRIMARY KEY`, alineando las
     columnas con `IIdentityPhysicalRecord` y corrigiendo la política RLS hacia
     `INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR`.
3. **Reparación del SSOT de Identidad Civil:**
   - Se corrigió la importación de `UserAccessRoleSchema` en `UserIdentity.schema.ts`, eliminando
     abreviaciones en transformadores y asegurando exportación simétrica con
     `IdentityProfileSchema`.
4. **Unificación y Purga de Metáforas en Mensajería y Almacenamiento:**
   - Se nivelaron canónicamente `CalculatePresenceStateSignature.ts`, `MaskCitizenIdentity.ts`,
     `GenerateEnterpriseStoragePath.ts`, `TransformToStandardBinaryBuffer.ts`,
     `CreatePrimaryDatabaseHeaders.ts` y `ManageEnterpriseGroupMembership.ts`, preservando alias de
     retrocompatibilidad y sellando tipos nominales bridados con Zod.

---

## [2026-11-10] HITO 05: Migración Institucional GitHub, Inferencia Multi-Cloud, Saneamiento Weaver y Suite de Sondas Cloud

### 1. Contexto y Novedades Técnicas

- **Emigración Completa a Control de Versiones Institucional:** Se purgó la identidad personal
  previa y se configuró la cuenta institucional `iamfloripadignidade@gmail.com` sobre el repositorio
  oficial `https://github.com/floripadignidade/floripa-dignidade.git`. Se resolvió la corrupción
  local de referencias Git (`refs/remotes/origin/main: reference broken`) y se completó el push
  histórico inicial (`3.639` objetos).
- **Estabilización de Manifiestos para Vercel:** Elevación de `tsx: "^4.19.0"` a `devDependencies`
  en `package.json` raíz, flexibilización de `engines: { "node": ">=20.9.0" }`, saneamiento de
  colisión en `apps/floripa-dignidade/package.json` y purga de carpeta recursiva residual en
  `libs/tools/.../probes/libs`.
- **Adopción de Google Gemini AI Studio:** Integración inicial de Google Gemini vía
  `generativelanguage.googleapis.com` para reducir latencia (< `400 ms`) frente a arranques en frío
  de `api-inference.huggingface.co`.
- **Suite Activa de Sondas de Red (`infrastructure-auditor`):** Creación de
  `CloudInfrastructureAuditReportSchema`, el orquestador concurrente
  `AuditCloudInfrastructureSecrets.ts`, el runner
  `scripts/src/audit-cloud-infrastructure-secrets.ts` (`pnpm audit:infrastructure`) y las `7` sondas
  físicas (`AuditPostgresDatabaseProbe`, `AuditSupabaseRestProbe`, `AuditSupabaseStorageS3Probe`,
  `AuditResendEmailProbe`, `AuditGoogleGeminiCognitiveProbe`, `AuditHuggingFaceCognitiveProbe`,
  `AuditWhatsAppMetaGatewayProbe`) usando APIs nativas de Node.js (`node:crypto`, `node:net`,
  `node:tls`, `fetch`) y volcado en `reports/infrastructure/`.
- **Saneamiento del Compilador Weaver (`i18n-builder`):** Reestructuración de las `5` piezas
  iniciales del compilador lingüístico erradicando `15` alertas de consola por desincronización de
  esquemas telemétricos (`142 ms` de ejecución).

### 2. Decisiones Arquitectónicas Inmutables

1. **Desacoplamiento del Preset "Services" en Vercel:** Se prohíbe desplegar `floripa-dignidade` y
   `content-manager-system` bajo un mismo proyecto Vercel Services; cada aplicación se despliega
   como proyecto standalone independiente evitando colisiones de chunks estáticos
   (`ChunkLoadError`).
2. **Coexistencia Elástica Multi-Proveedor de IA:** `Environment.schema.ts` transiciona hacia una
   regla `.refine()` que exige al menos un motor cognitivo configurado (`GOOGLE_GEMINI_API_KEY` o
   `HUGGING_FACE_*`), protegiendo el arranque (`instrumentation.ts`).
3. **Sincronización Geográfica S3 (`sa-east-1`):** `S3_REGION` alineada con el proyecto Supabase en
   São Paulo para firma AWS SigV4.
4. **Protección de Evidencia en `workspace:clean`:** Exclusión de `reports/` durante limpiezas
   locales de caché (`dist`, `.nx`, `tmp`).

---

## [2026-11-11] HITO 06: Erradicación de Errores de Turbopack, Nivelación de Rutas en Vercel, Resiliencia de RootLayout y Manifiesto de Activos Gráficos

### 1. Diagnóstico Forense y Desafíos Resueltos

1. **Erradicación de `8` Errores de Turbopack en Next.js 16:** Eliminación de extensiones sintéticas
   `.js` en importaciones relativas dentro de `environment-validator`, `telemetry` y
   `shared-utility` (Rutas Limpias bajo `moduleResolution: "bundler"`).
2. **Nivelación SRE de Sondas y Complejidad:** Atomización de `AuditHuggingFaceCognitiveProbe.ts` y
   `AuditResendEmailProbe.ts` (reduciendo complejidad ciclomática de `12` y `11` a `<= 3`) y
   corrección de variable de timestamp en `AuditCloudInfrastructureSecrets.ts`.
3. **Migración a Next.js 16 `proxy.ts`:** Transición de `src/middleware.ts` a `src/proxy.ts`
   exportando `proxy`.
4. **Geometría de Salida en Vercel (`NEXT_NO_ROUTES_MANIFEST`):** Ajuste de `Output Directory` en
   Vercel hacia `../../dist/apps/floripa-dignidade/.next`.
5. **Erradicación de "Pantalla en Blanco" en `/pt-BR`:** Retiro de `notFound()` en `RootLayout` ante
   claves faltantes e incorporación de fallback lingüístico inmutable en memoria con telemetría
   `WARNING`.
6. **Manifiesto de Activos Gráficos (ADR 0028):** Definición de topología `public/brand/` (logos,
   favicons, PWA maskable `192px`/`512px`) y `public/meta/` (`OpenGraph`/`Twitter`).

### 2. Decisiones Arquitectónicas Inmutables

- **Inmunidad Estructural en `RootLayout`:** Prohibido invocar `notFound()` o lanzar excepciones no
  contenidas dentro de `src/app/layout.tsx`.
- **Rutas Limpias Mandatorias:** Prohibido usar extensiones `.js` en importaciones relativas de
  TypeScript.

---

## [2026-11-12] HITO 07: Alineamiento de CMS Payload, Atomización Multimedia, Blindaje Prettier y Auditoría Integral de Silos i18n

### 1. Contexto y Diagnóstico Forense

Durante la auditoría pre-despliegue sobre `730` archivos se identificaron cinco riesgos operativos:

1. `apps/content-manager-system/package.json` carecía de `scripts`, `engines`, versión alineada
   `next: ~16.1.7` y `3` dependencias directas (`@floripa-dignidade/contracts`,
   `@payloadcms/storage-s3`, `lucide-react`).
2. `apps/content-manager-system/eslint.config.mjs` ubicaba `ignores` al final del Flat Config y
   carecía de `projectService: false` para archivos `*.config.*`.
3. `Organizations.collection.ts` y `MediaVault.collection.ts` mantenían
   `'INFRASTRUCTURE_SOVEREIGN_AUDITOR'` `[DEUDA_NOMENCLATURA_PARA_PURGA]`, señales no conformes con
   `TelemetrySignalSchema` y `MediaVault` concentraba `4` responsabilidades en `162` líneas.
4. `.prettierignore` no excluía `pnpm-lock.yaml`, `reports/` ni
   `apps/floripa-dignidade/src/app/i18n/dictionaries/`, rompiendo `pnpm format:check` tras
   `audit:workspace` / `weaver:build`.
5. Desfase inicial de claves i18n en páginas del Portal y silos en `libs/`.

### 2. Decisiones Arquitectónicas y Cambios Aplicados

1. **Nivelación de Manifiesto y ESLint del CMS:** Declaración de `scripts`, `engines` y dependencias
   en `package.json`, reordenamiento de `ignores` al inicio de `eslint.config.mjs`
   (`**/payload-types.ts`, `**/next-env.d.ts`) y overrides de entorno/configuración.
2. **Saneamiento RBAC y Atomización SRP en Colecciones CMS:**
   - `Organizations.collection.ts`: alineado con `IDENTITY_ACCESS_ROLES_COLLECTION`, validadores
     puros de slug/hexadecimal (ADR 0029) y telemetría sin PII (`operatorUserIdentifierLiteral`).
   - `MediaVault.collection.ts`: descompuesto en
     `media-vault/{MediaVaultAccessPolicy,MediaVaultUploadConfig,MediaVaultFields,MediaVaultForensicHooks}.ts` +
     auditoría `afterDelete` + validación WCAG de `alternativeTextLiteral`.
3. **Blindaje de `.prettierignore`:** Exclusión explícita de `pnpm-lock.yaml`, `reports/`,
   `**/payload-types.ts`, `**/next-env.d.ts` y `apps/floripa-dignidade/src/app/i18n/dictionaries/`.

---

## [2026-11-13] HITO 08: Consolidación SSOT Multi-Idioma (ADR 0030), Resiliencia de Estado Local (ADR 0025) y Blindaje de Límites Modulares

### 1. Contexto y Diagnóstico Forense

1. **Desacople de Límites Modulares (`scope:contracts`):** `@floripa-dignidade/routing`
   (`scope:core`) comenzó a consumir el catálogo de idiomas desde `@floripa-dignidade/contracts`,
   bloqueado por reglas previas y falta de declaración en `libs/core/routing/package.json`.
2. **Brechas en `@floripa-dignidade/shared-state-store`:** Enumeración fija
   `['pt-BR', 'es-ES', 'en-US']` en `GlobalState.schema.ts`, telemetría sin
   `occurrenceTimestampISO`, y `null as unknown as Storage` sin protección ante
   `SecurityError`/`QuotaExceededError` ni migrador versionado.

### 2. Decisiones Arquitectónicas y Cambios Ejecutados

1. **Capa Hoja `@floripa-dignidade/contracts`:** Promoción de `libs/contracts/project.json` a
   `scope:contracts`, creación de `LocalesRegistryIntegrity.schema.ts` y actualización de
   `SupportedLocales.schema.ts` (`27` entradas BCP 47), extracción de
   `IdentityOperations.schema.ts`, reemplazo de `export *` por exportaciones nominales en
   `src/index.ts`, y actualización de `eslint.config.mjs` habilitando `scope:contracts` y bloqueando
   `type:data` dentro de `type:ui`.
2. **Nivelación de `@floripa-dignidade/routing`:** Declaración de `@floripa-dignidade/contracts` en
   `package.json` y `peerDependencies.next` a `~16.1.7`.
3. **Atomización de `@floripa-dignidade/shared-state-store`:** División de `GlobalState.schema.ts`
   en `3` sub-esquemas + `GlobalStateSchema` compuesto; refactorización de `StateHydrationAuditor` +
   `createSyncSentrySlice` con silos `i18n/<locale>/{hydration,connectivity}.json`; y nivelación de
   `ResolveSafeClientStorage.ts` (migración transparente desde `fd-sovereign-vault-v2`) y
   `MigratePersistedStoreState.ts`.

---

## [2026-11-13] HITO 09: Certificación Global de Linter y Typecheck (32/32), Diagnóstico de SWC y Nivelación de `qa-mirror`

### 1. Contexto y Diagnóstico Forense

1. **Bloqueo en `pnpm test:unit` (`@floripa-dignidade/qa-mirror`):** `@swc/jest` falló con
   `cannot process file because it's ignored by .swcrc` al leer el `.swcrc` raíz (que excluye
   `*.spec.ts`).
2. **Mapeo en `tests/jest.config.ts`:** El comodín
   `^@floripa-dignidade/(.*)$ -> libs/$1/src/index.ts` fallaba con librerías anidadas
   (`libs/core/*`, `libs/engines/*`, etc.) y la ausencia de `roots: ['<rootDir>/tests']` demoraba
   `38.9 s` en descubrimiento.
3. **Brechas en `GlobalBaseException.spec.ts`:** Aserción directa `as ErrorCode` sin validación
   runtime contra `ErrorCodeSchema` ni pruebas de sellado `Object.isFrozen`.

### 2. Decisiones Arquitectónicas y Cambios Ejecutados

1. **Aislamiento de `@swc/jest` en `tests/jest.config.ts`:** Inyección de `swcrc: false`,
   `configFile: false`, `module: { type: 'commonjs' }`, `roots: ['<rootDir>/tests']` (reducción a
   `~2.6 s`) y resolución dinámica de alias desde `tsconfig.base.json`.
2. **Refactorización de `tests/src/lib/core/exceptions/GlobalBaseException.spec.ts`:** Validación
   vía `ErrorCodeSchema.parse` y `ExceptionContractSchema.safeParse`, cobertura de inmutabilidad
   (`Object.isFrozen` + `TypeError`) y protección de claves núcleo.
3. **Evidencia:** `pnpm audit:workspace` (`32/32`), `pnpm weaver:build` (`21` módulos), `pnpm lint`
   (`31/31`) y `pnpm typecheck` (`32/32`) en verde.

---

## [2026-11-13] HITO 10: Estabilización de Tailwind, Exclusiones de Proxy, Navegación Localizada (`typedRoutes`) y Cargadores Estáticos Turbopack

### Cambios Consolidados

1. **`.prettierignore` y `apps/floripa-dignidade/{package.json,tailwind.config.js,src/proxy.ts}`:**
   - Exclusión de `.pnpm-store`, `**/.pnpm-store` y `/vercel.json` en `.prettierignore` para superar
     `pnpm format:check` en Vercel.
   - Corrección del glob `../../libs/shared/*/src/**` en `tailwind.config.js` preservando escalas
     `amber`/`slate` y rutas POSIX, y declaración explícita de dependencias CSS/tipos en
     `apps/floripa-dignidade/package.json`.
   - Exclusión de `/manifest.webmanifest`, `/sitemap.xml`, `/meta/*` y extensiones `.avif`, `.ico`,
     `.webmanifest` en `config.matcher` de `src/proxy.ts`.
2. **Navegación y Contraste en `@floripa-dignidade/shared-ui-foundry`:**
   - Creación de `ResolveHeaderPresentationState.ts` (contraste WCAG 2.2 AAA desde `scroll = 0`),
     `useHeaderMountTelemetry.ts`, `ResolveLocalizedNavigationPath.ts` y limpieza de
     `MainNavigationHeader.tsx` + `useHeaderSentry.ts` (`occurrenceTimestampISO`).
   - Nivelación de `NavigationLink.tsx`, `MobileNavigationLink.tsx` y `MobileEmergencyAction.tsx`
     con `UrlObject` (`typedRoutes: true`) y `aria-current="page"`; eliminación de bloque
     `references` residual en `libs/shared/ui-foundry/tsconfig.json`.
3. **Compatibilidad Turbopack y Runtime en `apps/floripa-dignidade`:**
   - Reemplazo de `await import(relativePath)` opaco por importaciones estáticamente analizables en
     `LoadNewsletterWelcomeDictionary.ts` y `LoadObservatoryDictionary.ts`.
   - Inyección de `export const dynamic = 'force-dynamic'` en
     `observatorio/gastos-publicos/page.tsx` y migración de `ExpenditureTableRow.tsx` hacia
     `MaskCitizenIdentity` con zona horaria `America/Sao_Paulo`.

---

## [2026-11-13] HITO 11: Despliegue Exitoso en Producción Vercel (`3dab970`), Nivelación Source-First en Nx y Atomización AWS SigV4

### 1. Diagnóstico Forense y Desafíos Resueltos

1. **Desacople de Pruebas Unitarias en Vercel:** Incorporación del script `"preflight:vercel"` en
   `package.json` raíz para omitir `test:unit` durante compilaciones en Vercel y mantenerlo en
   CI/local.
2. **Erradicación de `ENOENT .../.swcrc` en Next.js:** Configuración de
   `"@nx/next:build": { "dependsOn": [] }` en `nx.json` (Next.js 16 transpila directamente vía
   `transpilePackages` sin invocar `@nx/js:swc`).
3. **Despliegue en Vivo (Commit `3dab970`):** Compilación Turbopack de
   `@floripa-dignidade/floripa-dignidade` en `21.4 s` y despliegue en
   `https://floripa-dignidade.vercel.app/es-ES`.
4. **Resolución de HTTP `404` en Supabase Storage S3:** Corrección de
   `BuildAwsSigV4StorageRequest.ts` para preservar el prefijo `/storage/v1/s3` de `S3_ENDPOINT`,
   atomizado en `ResolveAwsSigV4EndpointCoordinates`, `DeriveAwsSigV4SigningKey` y
   `ComputeAwsSigV4AuthorizationHeader` (veredicto `NOMINAL_OPERATIONAL` HTTP `200` en
   `media-vault`).
5. **Triaje de Credenciales Cloud:** Identificación de `HTTP 401 restricted_api_key` en Resend,
   `HTTP 400 API_KEY_INVALID` en Gemini y retiro de `api-inference.huggingface.co` en favor de
   Router.

---

## [2026-11-14] HITO 12: Blindaje LGPD en CMS, Sonda Resend Sending-Only y Atomización de Telemetría en Portal y Gateways

### 1. Contexto y Diagnóstico Forense

1. **Privacidad LGPD en CMS:** `OrganizationsForensicHooks.ts` y `CitizenUsers.collection.ts`
   exponían `email` en telemetría y `CitizenUsers` concentraba `4` responsabilidades con ambigüedad
   anónima.
2. **Falso Negativo en Resend:** `AuditResendEmailProbe.ts` clasificaba
   `HTTP 401 restricted_api_key` como clave rechazada.
3. **Portal y Gateways:** `FeatureActionCard.tsx`, `ObservatoryHeader.tsx` y los `3` Route Handlers
   (`/api/newsletter/{subscribe,confirm}`, `/api/whatsapp/webhook`) omitían
   `occurrenceTimestampISO`, ignoraban `externalClassName` o exponían contexto interno en `5xx`.

### 2. Decisiones Arquitectónicas y Cambios Aplicados

1. **CMS (`apps/content-manager-system`):** Erradicación de `req.user?.email` en
   `OrganizationsForensicHooks.ts` (`operatorUserIdentifierLiteral` opaco); pulverización de
   `CitizenUsers.collection.ts` en `CitizenUsersAccessPolicy.ts`, `CitizenUsersFields.ts` y
   `CitizenUsersForensicHooks.ts`.
2. **Sonda Resend (`libs/tools`):** Creación de `TriageResendProbeResponse.ts` certificando claves
   `restricted_api_key` como `NOMINAL_OPERATIONAL` / `DEGRADED_LATENCY`.
3. **Portal y Gateways:** Atomización de `FeatureActionCard.tsx` (`useId()`,
   `useFeatureCardExposureTelemetry.ts`), `ObservatoryHeader.tsx` (`externalClassName`,
   `EmitObservatoryExportTelemetry.ts`), `/api/newsletter/subscribe`
   (`ResolveSubscribeCorrelationIdentifier`, omisión de snapshot en `>= 500`),
   `/api/newsletter/confirm` (`ResolveConfirmationLocale` BCP 47 + `X-Floripa-Correlation-ID`) y
   `/api/whatsapp/webhook` (preservando `400`/`401`/`403`/`500`).

---

## [2026-11-14] HITO 13: Nivelación Integral de Almacenamiento Multimedia (`shared-utility`) y Atomización de `search-engine`

### Decisiones Arquitectónicas y Cambios Ejecutados

1. **Almacenamiento Multimedia (`libs/shared/utility`, `v1.3.0`):**
   - Creación de `EnterpriseStoragePath.schema.ts`, `SanitizeOrganizationPathSegment.ts` y
     `SanitizeStorageFileName.ts` (NFD ASCII + anti-Path Traversal); conversión de
     `GenerateSovereignStoragePath.ts` a particionado UTC.
   - Resolución de `TS2322` en `CloudStorageUpload.schema.ts` (`z.custom<Uint8Array>()`), extracción
     de `BuildCloudStorageUploadHeaders.ts`, `ConvertUint8ArrayToExactArrayBuffer.ts` y
     `NormalizeCloudStorageUploadError.ts` (`504`/`500`).
   - Corrección del endpoint en `PersistMultimediaEvidence.ts` y `BuildStorageUploadEndpointUrl.ts`
     desde `S3_ENDPOINT` hacia `SUPABASE_URL`, migrando a `ValidateEnvironmentContract`.
2. **Motor de Búsqueda (`libs/engines/search-engine`):**
   - Declaración de `@floripa-dignidade/contracts` en `package.json`, alineamiento de
     `SearchEngine.schema.ts` con `IdentityAccessRoleSchema`, cota anti-DoS de `160` caracteres
     (`MAXIMUM_SEARCH_QUERY_LENGTH_QUANTITY`), extracción de `ResolveSearchAuthorityRank.ts` /
     `FilterSearchIndexByAuthority.ts` (Fail-Closed) y atomización de `ExecuteFuzzySearch.ts`.
3. **Evidencia:** `lint` y `typecheck` con `0` errores en ambos workspaces; `32/32` workspaces
   conformantes.

---

## [2026-11-14] HITO 14: Desbloqueo Global de Linter (31/31), Inferencia Cognitiva Multi-Cloud y Reducción de Complejidad Ciclomática

### Decisiones Arquitectónicas y Cambios Ejecutados

1. **Enrutador Edge (`libs/core/routing`):** Limpieza de import huérfano en
   `GlobalRequestOrchestrator.ts`, tipado nominal con `.parse()` y `Cache-Control: no-store` en
   `HTTP 500`.
2. **WhatsApp (`libs/modules/whatsapp/communication-service`):** Reducción de complejidad
   ciclomática en `NormalizeWhatsAppDeliveryStatus.ts` (`13` $\rightarrow$ `<= 5`) y corrección de
   `sort-imports` + tabla `SIGNATURE_AUDIT_SPECIFICATIONS` en `ValidateMetaSignature.ts`.
3. **Newsletter (`libs/modules/newsletter`):** Reducción de complejidad ciclomática en
   `ActivateCloudSubscription.ts` (`16` $\rightarrow$ `<= 4`) extrayendo
   `EmitActivationOutcomeTelemetry.ts` y `NormalizeCloudActivationError.ts`.
4. **Impacto (`libs/engines/impact-analytics-engine`):** Corrección de `sort-imports` y extracción
   de `AssemblePopularAcceptanceIndicator.schema.ts`.
5. **Salud Cognitiva (`libs/engines/health-analysis`):** Atomización de
   `AnalyzeSystemHealthInference.ts`, `ValidateCognitiveAdn.ts` (`512` chars preview cap) y
   `BrainOrchestrator.ts`; incorporación de `GoogleGeminiInferenceDriver.ts`,
   `IntelligenceProviderFactory.ts` y silo i18n trilingüe `healthAnalysis.json` (`22` módulos
   consolidados por Weaver).

---

## [2026-11-15] HITO 15: Estabilización de Despliegue en Vercel, Adaptador TLS de Supabase Pooler y Página de Identidad Institucional

### Contexto y Acciones Ejecutadas

1. **Normalización SRE del Adaptador Postgres
   (`apps/content-manager-system/src/infrastructure/PostgresDatabaseAdapter.ts`):** Purga de
   parámetros conflictivos (`sslmode`, `sslrootcert`, `sslcert`, `sslkey`, `uselibpqcompat`)
   incompatibles con `pg-connection-string >= 2.10.0` en Supabase Pooler, soporte TLS configurable
   (`SUPABASE_DB_ROOT_CERT_PEM`) y `push: false` estricto.
2. **Saneamiento de Grupos de Ruta en CMS:** Eliminación de archivos raíz legados
   `src/app/layout.tsx` y `src/app/page.tsx` para evitar eclipse sobre `(app)/page.tsx`
   (`force-dynamic`) y `(payload)/`.
3. **Materialización de `/[locale]/identidad`:** Implementación completa con
   `IdentityPage.i18n.schema.ts`, diccionarios trilingües, `IdentityFrameworkCard.tsx`,
   `IdentityPillarsSection.tsx` (MROSC + Pão, Teto e Lei), metadatos y cargador resiliente.
4. **Hooks Locales de Git (`.husky/`):** Ajuste de scripts locales para agilidad en desarrollo
   preservando validación estricta en `CI=true`/`VERCEL`.
5. **Evidencia:** `audit:workspace` (`32/32`), `weaver:build` (`26` módulos), `lint` y `typecheck`
   aprobados.

---

## [2026-11-17] HITO 16: Paridad Lingüística en Transparencia, Erradicación de `ExperimentalWarning: localStorage` y Cimientos del Auditor de Supabase

### Diagnóstico y Acciones Ejecutadas

1. **Paridad Lingüística en `/[locale]/transparencia` (ADR 0030 / ADR 0035):** Incorporación de las
   `12` claves del bloque `heroCarousel` en `{es-ES,en-US}/transparency.json`, alcanzando `28/28`
   módulos en `pnpm weaver:build`.
2. **Corrección de Ruta de Diccionarios en Identidad:** Atomización de
   `LoadIdentityPageDictionary.ts` en `4` átomos bajo `logic/atoms/`, corrigiendo la ruta relativa
   hacia `src/app/i18n/dictionaries/` (eliminando warning `Module not found` en Turbopack).
3. **Erradicación de `ExperimentalWarning: localStorage` en SSR (Node.js 22+):** Atomización de
   `ResolveSafeClientStorage.ts` aislando el acceso a `window.localStorage` únicamente cuando
   `typeof window !== 'undefined'` y `!DetermineServerRuntime()`.
4. **Cimientos de Auditoría Supabase (`libs/tools/src/lib/supabase-auditor`):** Creación inicial en
   modo estrictamente de solo lectura (`SELECT`) con contratos Zod (`SupabaseConnectionReport`,
   `SupabaseResourcesAuditReport`, `SupabaseDumpSnapshotReport`), cliente Postgres saneado
   (`CreateSanitizedPostgresClient.ts`), escritor de reportes y sondas SQL/HTTP.

---

## [2026-11-18] HITO 17: Motor de Provisionamiento SQL Idempotente y Certificación Integral en Supabase PostgreSQL 17 (`sa-east-1`)

### Contexto y Acciones Ejecutadas

1. **Alineamiento Previo de Entorno, Scripts y Consumidores:**
   - Adición de `--env-file-if-exists=.env` en `package.json` (`db:audit:connection`,
     `db:audit:resources`, `db:dump:snapshot`, `audit:infrastructure`, `db:provision:initial`,
     `db:provision:apply`).
   - Incorporación de `DIRECT_DATABASE_URL` y `SUPABASE_DB_ROOT_CERT_PEM` en `Environment.schema.ts`
     y soporte de canal DDL directo en `CreateSanitizedPostgresClient.ts`.
   - Corrección en `libs/modules/messaging-engine`: `BuildInboxQueryFilters.ts` alineado a
     `order=dispatched_at.desc`; `UpdateUserPresence.ts` con `Prefer` en `headers` y
     `ValidateEnvironmentContract()`; y `ManageGroupMembership.ts` con headers de upsert
     idempotente.
2. **Arquitectura SQL Idempotente (`database/`) y Retiro de Legado:**
   - Retiro definitivo de `database/01_identity_identities_ledger.sql`.
   - Nivelación de `database/00_migration_master_schema.sql` para PostgreSQL 17
     (`gen_random_uuid()`, extensiones en `extensions`, `public.ecosystem_schema_migrations`,
     políticas RLS idempotentes).
   - Creación de `database/02_ecosystem_operational_ledgers.sql` (`9` ledgers operacionales + RLS
     _Fail-Closed_ + cuota `15 MiB` / MIME en `media-vault`) y `database/03_payload_cms_schema.sql`
     (`10` tablas CMS + `2` enums + `REVOKE ALL` + RLS).
   - Blindaje de `apps/content-manager-system/src/infrastructure/PostgresDatabaseAdapter.ts`
     (`push: false` en todo entorno y exclusión de `11` tablas vía `tablesFilter`).
3. **Motor Transaccional de Provisionamiento (`ProvisionInitialSupabaseDatabase.ts` +
   `scripts/src/provision-supabase-database.ts`):**
   - Implementación con bloqueo `pg_advisory_xact_lock(842900171)`, cálculo SHA-256 determinista,
     modo seguro `DRY_RUN` por defecto y `--apply` explícito.

### Evidencia Certificada en Vivo (`reports/supabase/`, `2026-11-18`)

- `provisioning-report.json`: `3/3` migraciones aplicadas y verificadas (`00_`, `02_`, `03_`,
  `isProvisioningSuccessfulBoolean: true`).
- `connection-diagnostic-report.json`: `PostgreSQL 17.11` (`298 ms` en pooler
  `aws-0-sa-east-1.pooler.supabase.com:6543`), PostgREST `200`, Storage `200`
  (`isOverallConnectionHealthyBoolean: true`).
- `resources-audit-report.json`: `20` tablas auditadas en `public`,
  `isFullyProvisionedBoolean: true` (`0` alertas RLS).
- `database-dump-snapshot-report.json`: `isLgpdPiiMaskingAppliedBoolean: true`, enmascaramiento de
  PII y omisión `[OMITTED_SECRET]`.

---

## [2026-11-19 / 2026-11-20] HITO 18: Motor de Contexto Granular, OLA 1 (`ResolveCorrelationIdentifier`), Gateways Edge de Telemetría/Analítica, Rutas Ciudadanas y Capa `.docs-projects/`

### Contexto y Acciones Ejecutadas

1. **Motor de Contexto Granular e Hidratación (`@floripa-dignidade/context-snapshot-engine`):**
   - Creación del motor hexagonal en `4` capas (`BuildGranularContextSnapshot.ts`, AST TypeScript
     Compiler API, grafo de impacto `@nx/devkit`, redacción preventiva de `11` patrones de secretos,
     resumen de reportes/SQL/i18n y `VerboseJournalManager`) junto a los runners
     `scripts/src/generate-context-snapshot.ts` (`pnpm context:hydrate`, `pnpm context:snapshot`,
     `pnpm context:skeleton`) y `scripts/src/record-verbose-journal.ts` (`pnpm journal:log`).
2. **OLA 1 — Observabilidad SRE y Gateways Edge de Cliente:**
   - Centralización de `ResolveCorrelationIdentifier` en `@floripa-dignidade/telemetry`,
     reemplazando implementaciones locales duplicadas en `34+` aparatos del monorepo (sesión
     `844eaf7`).
   - Implementación de `POST /api/telemetry/ingest` (`runtime = 'edge'`, escudo anti-DoS `64 KiB`,
     `<= 25` señales hacia `system_telemetry_logs`) y `POST /api/analytics/events`
     (`runtime = 'edge'`, escudo `16 KiB`, digest SHA-256 de identidad + redacción PII recursiva
     hasta profundidad `4`).
3. **Expansión Ciudadana y Red de Pruebas Espejo (`tests/`):**
   - Creación de las rutas localizadas `/[locale]/prensa`
     (`apps/floripa-dignidade/src/app/[locale]/prensa/page.tsx`) y `/[locale]/denuncia`
     (`apps/floripa-dignidade/src/app/[locale]/denuncia/page.tsx`) con silos `FOLDER_PER_LOCALE` en
     `3` idiomas.
   - Ampliación de `@floripa-dignidade/qa-mirror` (`tests/src/`) a `6` suites espejo (`34` casos
     unitarios): `GlobalBaseException.spec.ts`, `ResolveCorrelationIdentifier.spec.ts`,
     `TransmitClientTelemetryBatch.spec.ts`, `LogTransportDriver.spec.ts`,
     `ExtractTelemetryIngestBatch.spec.ts` y `BuildGranularContextSnapshot.spec.ts`.
4. **Capa de Memoria Conceptual (`.docs-projects/`, `2026-11-20`):**
   - Creación de `70` archivos (`CONTEXT-*.md` + `updates/` para `34/34` bloques del ecosistema +
     `INDEX-ECOSYSTEM.md` + `PROMPT-USO-DATA-CONCEPTUAL.md`).

### Evidencia Verificada

- `reports/conformance/workspace-conformance-audit-report.json` (`2026-11-19T01:37:07Z`): **`33/33`
  workspaces conformantes** (`isMonorepoFullyAlignedBoolean: true`, `0` violaciones).
- `reports/internationalization-audit-report.json` (`2026-11-19T19:33:50Z`): `28` módulos compilados
  (`isParityVerifiedBoolean: true`, `0` violaciones; pendientes `prensa` y `denuncia` de
  re-ejecución de `pnpm weaver:build`).

---

## [2026-11-21 / 2026-11-22] HITO 19: Reestructuración Taxonómica y Nivelación Documental Dirigida por Código (`.docs/`)

### Acciones Ejecutadas

1. **Nueva Taxonomía Canónica en `.docs/` y Orquestación de Prompts:**
   - Reorganización en `.docs/00-gobernanza-y-calidad/`, `.docs/01-arquitectura-tecnica/`,
     `.docs/02-especificaciones-de-dominio/`, `.docs/03-estrategia-y-planificacion/`,
     `.docs/04-registro-historico/`, `.docs/05-prompts-actualizacion-ia/` y
     `.docs/99-archivo-legado-para-purga/` (cuarentena controlada de `26` artefactos legados).
   - Creación del orquestador
     `.docs/05-prompts-actualizacion-ia/00_prompt_maestro_auditoria_documental.md` y sus `7` prompts
     granulares (`01_`–`07_`), junto al tablero `.docs/TODO-DOCS.md` y el protocolo
     `_granular-snapshoots` (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`).
2. **Saneamiento de Bitácora de Hidratación:**
   - Depuración de `66` rutas efímeras de caché Jest (`.cache/jest/`, `cache/jest/`) y
     `*.tsbuildinfo` en `.docs/journal/session-ledger.jsonl` y `.docs/BITACORA_HIDRATACION.md` (`56`
     artefactos reales preservados).
3. **Auditoría y Nivelación Serial Contra Código Real (Fases `2`, `3`, `4` y `5`):**
   - Redacción y verificación contra código real de los estándares `00_`–`03_` en
     `00-gobernanza-y-calidad/`, los `8` estándares en `01-arquitectura-tecnica/`, las `3`
     especificaciones en `02-especificaciones-de-dominio/`, los `6` documentos de
     `03-estrategia-y-planificacion/` (`institucional/01..03` y `backlogs-y-evolucion/01..03`) y el
     saneamiento de esta `BITACORA.md`.
   - Dejados habilitados `26/26` documentos de `.docs/99-archivo-legado-para-purga/` para purga
     controlada en Fase 7 tras cerrar las fases finales de verificación y reconciliación.

---

## Mejoras Futuras e Implementación Gradual (Trazabilidad Histórica)

1. **Cierre de Fase `5.3.2` (Corto Plazo):** Tras auditar y actualizar
   `NodeContextEnvironmentAdapter.ts` (`stdout.trim()`), `SnapshotIgnoreCatalog.ts` y
   `VerboseJournalManager.ts` / `record-verbose-journal.ts` (exclusión de cachés Jest), reubicar
   `.docs/journal/session-ledger.jsonl` y `.docs/BITACORA_HIDRATACION.md` dentro de
   `.docs/04-registro-historico/`, retirar la nota editorial final de `BITACORA_HIDRATACION.md`,
   cerrar el bloque Markdown de `00_prompt_maestro_auditoria_documental.md` y asentar una nueva
   sesión vía `pnpm journal:log`.
2. **Reconciliación `.docs-projects/` y Purga Controlada (Fase `6` y Fase `7`, Corto Plazo):**
   Actualizar las fichas desfasadas de `.docs-projects/` (por ejemplo
   `CONTEXT-data-ingestion-engine.md`, `CONTEXT-financial-ingestion-engine.md` y
   `CONTEXT-database.md`) contra el código real actual y ejecutar la eliminación verificada de
   `.docs/99-archivo-legado-para-purga/` y `_docs/`.

---

# BITÁCORA DE ARQUITECTURA Y DECISIONES TÉCNICAS (OEDP-V18.1)

**Código:** FD-HIST-LOG-01 / OEDP-V18.1  
**Estado de Verificación:** SANEADO Y AUDITADO CONTRA CÓDIGO REAL  
**Última Actualización:** `2026-12-02`

---

## [2026-11-09] HITO 01: Saneamiento de Grafo, Nivelación Source-First y Estabilización de Typecheck

### Contexto y Diagnóstico

Al ejecutar `pnpm typecheck` en el monorepo, `25` proyectos fallaron debido a `4` frentes de
desestabilización:

1. Punteros de compilación hacia rutas inexistentes (`libs/modules/pmf-open-data-engine/`).
2. Contaminación de bloques `references` inyectados por Nx en proyectos configurados con
   `noEmit: true`, provocando `TS6306` y `TS6310`.
3. Punteros residuales en `compilerOptions.paths` hacia archivos `.d.ts` en `dist/out-tsc/`,
   contradiciendo la doctrina _Source-First_ y arrojando `TS2307`.
4. Archivos físicamente truncados en `libs/modules/municipal-open-data-engine/`.

### Decisiones Arquitectónicas Inmutables

1. **Unificación de Identidad Canónica (ISO/IEC 11179):**
   - El proyecto ubicado en `libs/engines/data-ingestion-engine/` asume la identidad
     `@floripa-dignidade/data-ingestion-engine`.
   - Se ajustan sus etiquetas a `scope:engines`, `type:data` y `platform:isomorphic`.
2. **Adopción Universal de _Source-First_ (OEDP-V18.1):**
   - Se purgan todas las referencias `dist/out-tsc` en los archivos `tsconfig.lib.json`.
   - Se elimina la propiedad obsoleta `baseUrl` de todas las configuraciones TypeScript.
   - Las bibliotecas no emiten binarios intermedios durante el typecheck (`noEmit: true`,
     `composite: false`), resolviendo dependencias directamente desde sus puntos de entrada
     `src/index.ts`.
3. **Erradicación de Referencias Compuestas en Proyectos Hoja:**
   - Se eliminan los bloques `"references": [...]` en aplicaciones (`apps/floripa-dignidade`,
     `apps/content-manager-system`) y librerías que no compilan mediante proyectos compuestos.
4. **Purga de Módulos Residuales:**
   - La lógica truncada de `libs/modules/municipal-open-data-engine/` se consolida en el motor
     canónico bajo `libs/engines/`, eliminando duplicidad.

---

## [2026-11-09] HITO 02: Nivelación Universal Source-First, Saneamiento de Datos Fiscales y Desacoplamiento de Grafo

### Contexto y Diagnóstico

Tras la auditoría forense del monorepo (Snapshot `683` archivos), se identificaron fallas críticas
que bloqueaban `pnpm typecheck` y amenazaban el despliegue en Vercel:

1. Fragmentación del motor fiscal municipal en `3` carpetas (`pmf-open-data-engine`,
   `municipal-open-data-engine` y `data-ingestion-engine`), con el archivo orquestador físicamente
   desconectado de su barril de exportación (`src/index.ts`).
2. Bucle de recursión circular infinito en `libs/shared/utility/tsconfig.json`
   (`"extends": "./tsconfig.json"`).
3. Residuos de compilación compuesta legada (`composite: true`, `noEmit: false`, `baseUrl: "."`,
   rutas a `dist/out-tsc`) en `shared/utility`, `modules/newsletter` y `shared/design-system`.
4. Referencias compuestas cruzadas residuales (`references: [...]`) en `interaction-engine` y
   `messaging-engine` apuntando a librerías con `noEmit: true`, arrojando `TS6306` y `TS6310`.
5. Atrapamiento accidental de excepciones de control de flujo de Next.js (`NEXT_REDIRECT`) dentro
   del bloque `try/catch` de `observatorio/gastos-publicos/page.tsx`.

### Decisiones Arquitectónicas Inmutables y Acciones Ejecutadas

1. **Consolidación Canónica de Ingesta Fiscal:**
   - Se estableció `libs/engines/data-ingestion-engine` como la única biblioteca autorizada
     (`scope:engines`, `type:data`).
   - Se materializó el orquestador `SyncMunicipalityExpenditure.ts` en
     `libs/engines/data-ingestion-engine/src/lib/logic/orchestrators/`, tipado con Branded Types y
     telemetría SRE.
   - Se actualizaron todos los consumidores del Observatorio (`page.tsx`, `ExpenditureTable.tsx`,
     `ExpenditureTableRow.tsx` y `CalculateObservatoryMetrics.ts`) para importar canónicamente desde
     `@floripa-dignidade/contracts` y `@floripa-dignidade/data-ingestion-engine`.
2. **Erradicación de Recursión Circular en `shared/utility`:**
   - Se restauró `libs/shared/utility/tsconfig.json` extendiendo limpiamente
     `../../../tsconfig.base.json` (`composite: false`, `noEmit: true`, `files: []`).
   - Se niveló `libs/shared/utility/tsconfig.lib.json` a _Source-First_ puro, purgando `baseUrl`,
     `composite: true` y punteros a `dist/out-tsc`.
3. **Erradicación de Referencias Compuestas en Capa de Módulos:**
   - Se sanearon los archivos `tsconfig.lib.json` de `newsletter`, `design-system`,
     `interaction-engine` y `messaging-engine`, fijando `composite: false`, `noEmit: true`,
     `references: []` e inyectando tipos de React 19 donde correspondía.
4. **Sincronización Raíz de Alias (`tsconfig.base.json` y Apps):**
   - Se incorporó `@floripa-dignidade/data-ingestion-engine` en `tsconfig.base.json`, manteniendo
     temporalmente el puente `@floripa-dignidade/pmf-open-data-engine` para evitar roturas.
   - Se homogeneizaron y alfabetizaron los mapas `paths` en
     `apps/floripa-dignidade/tsconfig.app.json` y `apps/content-manager-system/tsconfig.app.json`,
     eliminando el alias obsoleto y el archivo fantasma `index.d.ts`.
5. **Inmunización de Redirección Perimetral en Next.js App Router:**
   - Se extrajo `await ValidateObservatoryAccess(...)` fuera del bloque `try/catch` de datos en la
     página del observatorio, permitiendo que la señal `NEXT_REDIRECT` de Next.js opere sin ser
     tratada como colapso de servidor.

---

## [2026-11-09] HITO 03: Diagnóstico de Sincronización Nx y Plan de Desacoplamiento de Dependencias Fantasma

### Contexto y Diagnóstico Forense

Al ejecutar `pnpm typecheck`, `22` proyectos compilaron nominalmente. Los `10` proyectos restantes
presentaron fallos atribuibles a tres factores externos:

1. El generador `@nx/js:typescript-sync` forzó interactivamente la inserción de bloques `references`
   en `apps/floripa-dignidade`, `identity` y `data-ingestion-engine`, colisionando con el estándar
   `noEmit: true` y arrojando `TS6306`/`TS6310`.
2. Aislamiento estricto de `pnpm` provocando `TS2307` por dependencias no elevadas a la raíz del
   monorepo (`exceljs`, `clsx`, `tailwind-merge`, `@radix-ui/react-slot`).
3. Declaración impropia de `@testing-library/jest-dom` en el array `types` de
   `tests/tsconfig.lib.json` provocando `TS2688`.

### Decisiones Arquitectónicas Inmutables

1. **Desactivación de `typescript-sync` en `nx.json`:** Se prohíbe la sincronización automática de
   referencias de proyecto para salvaguardar la doctrina _Source-First_.
2. **Elevación de Dependencias Críticas al Root:** Instalar a nivel de workspace (`-w`) los paquetes
   compartidos por múltiples librerías para garantizar resolución en cualquier contexto de
   compilación.
3. **Saneamiento Definitivo de Aplicaciones:** Ambas aplicaciones (`floripa-dignidade` y
   `content-manager-system`) quedan alineadas respecto a alias legados y archivos fantasmas.

---

## [2026-11-09] HITO 04: Purga Semántica OEDP-V18.1, Nivelación de Ingesta Fiscal y Cierre de Brechas de Persistencia

### Contexto y Diagnóstico Forense

Se ejecutó una auditoría integral de `10` dimensiones técnicas sobre el monorepo (Snapshot de `682`
archivos), identificando focos residuales de inestabilidad, asimetría relacional y persistencia de
metáforas informales:

1. Simulación estática (_mock_) de partidas fiscales en `SyncMunicipalityExpenditure.ts`.
2. Asimetría en la clave primaria y rol RLS de `database/01_identity_identities_ledger.sql` frente
   al esquema maestro y el contrato `IdentityPhysicalRecordSchema`.
3. Ruta de importación rota (`TS2307`) en `UserIdentity.schema.ts` hacia un subdirectorio
   `schemas/UserAccessRole.schema.js` inexistente.
4. Divergencia en las firmas de presencia entre `CalculatePresenceSovereignSignature.ts`
   `[DEUDA_NOMENCLATURA_PARA_PURGA]` (JSON) y `CalculatePresenceStateSignature.ts` (concatenación
   por tuberías `|`).
5. Persistencia de identificadores heredados en aparatos clave de utilidad y mensajería
   (`MaskSovereignIdentity.ts`, `GenerateSovereignStoragePath.ts`, `TransformToSovereignBinary.ts`,
   `CreateSovereignDatabaseHeaders.ts`, `ManageSovereignMembership.ts`
   `[DEUDA_NOMENCLATURA_PARA_PURGA]`).

### Decisiones Arquitectónicas Inmutables y Acciones Ejecutadas

1. **Adquisición HTTP de Gastos Públicos con Resiliencia SRE:**
   - Se refactorizó `SyncMunicipalityExpenditure.ts`, implementando un cliente de red con
     `AbortSignal.timeout(8000)` y contingencia certificada de referencia institucional ante caídas
     de los portales gubernamentales.
2. **Saneamiento Relacional del Ledger de Identidades:**
   - Se homologó `01_identity_identities_ledger.sql` a `citizen_id UUID PRIMARY KEY`, alineando las
     columnas con `IIdentityPhysicalRecord` y corrigiendo la política RLS hacia
     `INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR`.
3. **Reparación del SSOT de Identidad Civil:**
   - Se corrigió la importación de `UserAccessRoleSchema` en `UserIdentity.schema.ts`, eliminando
     abreviaciones en transformadores y asegurando exportación simétrica con
     `IdentityProfileSchema`.
4. **Unificación y Purga de Metáforas en Mensajería y Almacenamiento:**
   - Se nivelaron canónicamente `CalculatePresenceStateSignature.ts`, `MaskCitizenIdentity.ts`,
     `GenerateEnterpriseStoragePath.ts`, `TransformToStandardBinaryBuffer.ts`,
     `CreatePrimaryDatabaseHeaders.ts` y `ManageEnterpriseGroupMembership.ts`, preservando alias de
     retrocompatibilidad y sellando tipos nominales bridados con Zod.

---

## [2026-11-10] HITO 05: Migración Institucional GitHub, Inferencia Multi-Cloud, Saneamiento Weaver y Suite de Sondas Cloud

- **Emigración Completa a Control de Versiones Institucional:** Repositorio oficial en
  `https://github.com/floripadignidade/floripa-dignidade.git`.
- **Suite Activa de Sondas de Red (`infrastructure-auditor`):** Creación de
  `AuditCloudInfrastructureSecrets.ts` y sondas concurrentes para PostgreSQL, PostgREST, S3, Resend,
  Gemini, Hugging Face y WhatsApp.
- **Saneamiento del Compilador Weaver (`i18n-builder`):** Reestructuración de piezas de
  consolidación lingüística.

---

## [2026-11-11] HITO 06: Erradicación de Errores de Turbopack, Nivelación de Rutas en Vercel, Resiliencia de RootLayout y Manifiesto de Activos Gráficos

- **Rutas Limpias Turbopack:** Erradicación de `.js` sintéticos en TypeScript.
- **Migración Next.js 16:** Adopción de `src/proxy.ts` exportando `proxy`.
- **Resiliencia RootLayout:** Retiro de `notFound()` destructivo en `layout.tsx` raíz.
- **Activos Gráficos (ADR 0028):** Definición canónica de `/brand/` y `/meta/`.

---

## [2026-11-12] HITO 07: Alineamiento de CMS Payload, Atomización Multimedia, Blindaje Prettier y Auditoría Integral de Silos i18n

- **CMS Payload 3.84:** `package.json` y `eslint.config.mjs` de `apps/content-manager-system`
  alineados.
- **Atomización Multimedia:** Descomposición de `MediaVault.collection.ts` en `4` átomos.
- **Blindaje Prettier:** Exclusiones en `.prettierignore` para evitar colisiones en CI.

---

## [2026-11-13] HITO 08: Consolidación SSOT Multi-Idioma (ADR 0030), Resiliencia de Estado Local (ADR 0025) y Blindaje de Límites Modulares

- **`libs/contracts`:** Promovido a `scope:contracts`, creación de
  `LocalesRegistryIntegrity.schema.ts` (`27` locales catalogados).
- **`shared-state-store`:** Descompuesto en sub-esquemas inmutables y adaptador seguro
  `ResolveSafeClientStorage`.

---

## [2026-11-13] HITO 09: Certificación Global de Linter y Typecheck (32/32), Diagnóstico de SWC y Nivelación de `qa-mirror`

- **Jest 30 + `@swc/jest`:** Aislamiento de `.swcrc` raíz en `tests/jest.config.ts`.
- **Suites espejo:** Cobertura de inmutabilidad y contratos en `GlobalBaseException.spec.ts`.

---

## [2026-11-13] HITO 10: Estabilización de Tailwind, Exclusiones de Proxy, Navegación Localizada (`typedRoutes`) y Cargadores Estáticos Turbopack

- **Tailwind y Matched Routes:** Glob seguro en `tailwind.config.js` y exclusiones estáticas en
  `src/proxy.ts`.
- **Navegación Localizada:** `ResolveLocalizedNavigationPath` y `UrlObject` (`typedRoutes: true`).

---

## [2026-11-13] HITO 11: Despliegue Exitoso en Producción Vercel (`3dab970`), Nivelación Source-First en Nx y Atomización AWS SigV4

- **Despliegue Vercel:** Compilación Turbopack en `21.4 s`.
- **Firma AWS SigV4:** Atomización pura de firma S3 en `infrastructure-auditor`.

---

## [2026-11-14] HITO 12: Blindaje LGPD en CMS, Sonda Resend Sending-Only y Atomización de Telemetría en Portal y Gateways

- **Privacidad LGPD:** IDs opacos en hooks de Payload CMS.
- **Resend SRE:** Soporte oficial para `restricted_api_key`.

---

## [2026-11-14] HITO 13: Nivelación Integral de Almacenamiento Multimedia (`shared-utility`) y Atomización de `search-engine`

- **Storage S3:** Validación anti-Path Traversal y purga de buffers Node en `shared-utility`.
- **Búsqueda Difusa:** Pre-filtrado RBAC Fail-Closed en `search-engine`.

---

## [2026-11-14] HITO 14: Desbloqueo Global de Linter (31/31), Inferencia Cognitiva Multi-Cloud y Reducción de Complejidad Ciclomática

- **Reducción de Complejidad:** Atomización en `routing`, `whatsapp`, `newsletter` e
  `impact-analytics-engine`.

---

## [2026-11-15] HITO 15: Estabilización de Despliegue en Vercel, Adaptador TLS de Supabase Pooler y Página de Identidad Institucional

- **Pooler TLS:** Normalización SSL en `PostgresDatabaseAdapter.ts`.
- **Página Identidad:** Creación de `/[locale]/identidad` (MROSC + Pão, Teto e Lei).

---

## [2026-11-17] HITO 16: Paridad Lingüística en Transparencia, Erradicación de `ExperimentalWarning: localStorage` y Cimientos del Auditor de Supabase

- **Weaver:** Consolidación de `28/28` módulos iniciales.
- **SSR Seguro:** `DetermineServerRuntime()` protegiendo `localStorage`.

---

## [2026-11-18] HITO 17: Motor de Provisionamiento SQL Idempotente y Certificación Integral en Supabase PostgreSQL 17 (`sa-east-1`)

- **Provisión Idempotente:** Migraciones `00_`, `02_`, `03_` aplicadas con `pg_advisory_xact_lock`
  (`20` tablas).

---

## [2026-11-19 / 2026-11-20] HITO 18: Motor de Contexto Granular, OLA 1 (`ResolveCorrelationIdentifier`), Gateways Edge de Telemetría/Analítica, Rutas Ciudadanas y Capa `.docs-projects/`

- **Contexto Granular:** Motor hexagonal `context-snapshot-engine` (AST TS + redacción preventiva).
- **Gateways Edge:** `/api/analytics/events` y `/api/telemetry/ingest` protegidos.
- **Memoria Conceptual:** Creación de las `34` fichas en `.docs-projects/`.

---

## [2026-11-21 / 2026-11-22] HITO 19: Reestructuración Taxonómica y Nivelación Documental Dirigida por Código (`.docs/`)

- **Taxonomía Canónica:** Reorganización en `.docs/00-` a `05-` y cuarentena controlada en `99-`.

---

## [2026-11-24 a 2026-12-02] HITO 20: Cierre Integral del Plan Reloj Suizo (Olas 1–6), Arquitectura de IA Multi-Proveedor (Groq/OpenRouter), Higiene Física de Fase 7 y Certificación Pre-Vuelo Cloud

### 1. Cierre Integral del Plan "Reloj Suizo" (Nivel 1 de Precedencia)

1. **Ola 1 (`libs/contracts`):** Contratos nominales inmutables, CPF/CNPJ Módulo 11, roles RBAC
   alineados 1:1 con PostgreSQL, `ProviderTaxIdentifier` y `zod` declarado explícitamente.
2. **Ola 2 (`libs/core/`):**
   - `@floripa-dignidade/telemetry` (`18/18`): Worker puro de hashing, derivación HKDF-SHA256 en
     servidor, cuota de `5 MiB` con poda selectiva libre de `slice(-0)` y
     `ClearPrimaryTelemetryVaultAction`.
   - `@floripa-dignidade/exceptions` (`5/5`): `10/10` códigos en `ErrorCodeSchema` e `i18n/`,
     `GlobalBaseException` inmutable y `TExtendedHttpErrorCategoryLiteral`.
   - `@floripa-dignidade/environment-validator` (`6/6`): `ValidateEnvironmentContract` canónico,
     `EMERGENCY_SECURITY_TOKEN` y validación de proveedores IA.
   - `@floripa-dignidade/analytics` (`5/5`): Validación numérica, `Blob` JSON en `sendBeacon`,
     evaluación de despacho y anonimización SHA-256 en `/api/analytics/events`.
   - `@floripa-dignidade/resend-provider` (`5/5`): Remitente RFC, asunto hasta `200` chars,
     `.safeParse()` -> `ValidationException`, timeouts SRE y soporte `restricted_api_key`.
   - `@floripa-dignidade/routing` (`6/6`): Límites de segmento `(?:\/|$)`, RBAC ordinal,
     preservación de query string en redirección, reporte único y `EDGE_ROUTING_SENSORS_PIPELINE`.
3. **Ola 3 (`libs/shared/`):**
   - `@floripa-dignidade/shared-design-system`: `13` colores congelados, `GlobalThemeConfiguration`
     deep-freeze, `v1.3.1` y target `lint`.
   - `@floripa-dignidade/shared-ui-contracts`: Contratos `.readonly()`, defaults BCP 47 en `pt-BR`,
     consentimiento LGPD y silos de header/newsletter.
   - `@floripa-dignidade/shared-ui-foundry`: `5` componentes UI React 19 accesibles
     (`GlobalActionButton`, `GlobalBrandLogo`, `GlobalSearchWidget`, `GlobalMainNavigationHeader`,
     `NewsletterSubscriptionForm`), `LanguageSwitcher`, drawer accesible y `v1.2.0`.
   - `@floripa-dignidade/shared-state-store`: Paridad `9/9` de persistencia en `localStorage`,
     validación UUID/int y acotado `[0, 1]` en mutaciones, determinismo SSR y
     `IGlobalInfrastructureStore`.
   - `@floripa-dignidade/shared-utility`: Segregación de `@floripa-dignidade/shared-utility/server`
     (`PersistMultimediaEvidence`), hardening de cabeceras HTTP (sin `X-Powered-By`),
     enmascaramiento PII LGPD y cuota S3 `15 MiB`.
4. **Ola 4 (`libs/engines/`):**
   - `@floripa-dignidade/data-ingestion-engine`: `SyncMunicipalityExpenditure` sobre API PMF con
     baseline certificado de respaldo y sin dependencias fantasma.
   - `@floripa-dignidade/financial-ingestion-engine`: Ingesta XLSX con `?on_conflict=...` en
     PostgREST y parser monetario robusto.
   - `@floripa-dignidade/impact-analytics-engine`: Consenso territorial unificado con
     `CalculateCommunityConsensus`, umbrales de anomalía centralizados y exportación completa.
   - `@floripa-dignidade/health-analysis-engine`: Inferencia multi-proveedor elástica con failover
     ordenado y salida JSON estructurada.
   - `@floripa-dignidade/health-monitor`: Sondas SRE con `AbortSignal`, clasificación configurable y
     señal consolidada única en `DOWN`.
   - `@floripa-dignidade/search-engine`: Búsqueda difusa `Fuse.js` ponderada con
     `discoveryRelevanceWeightScore` y límite anti-DoS.
   - `@floripa-dignidade/adversarial-simulation-engine`: Fuzzing estructural de propiedades
     `ZodObject`, reprobación ante `HIGH_RISK` y reporte Shannon.
   - `@floripa-dignidade/context-snapshot-engine`: Grafo de impacto dinámico `projectGraph.nodes`,
     soporte multi-declaradores, elisión de `FunctionExpression` y formato `TEXT` plano.
5. **Ola 5 (`libs/modules/`):**
   - `@floripa-dignidade/identity`: Sesiones `fd1.*` HMAC-SHA256 isomórficas sobre Web Crypto,
     enmascaramiento opaco de UUIDs y `EMERGENCY_SECURITY_TOKEN`.
   - `@floripa-dignidade/interaction-engine`: Hook optimista `usePublicReaction` con normalización
     `[0, 1]`, cola offline persistente y soporte para `/api/...`.
   - `@floripa-dignidade/messaging-engine`: Endurecimiento de consultas/mutaciones sobre los `5`
     ledgers y hook `usePresenceTransmissionConnector` desacoplado hacia `POST /api/presence/sync`.
   - `@floripa-dignidade/reputation-engine`: Extracción JSON estructurada sin dependencia de
     metadatos inexistentes y fallback `FLAG_FOR_REVIEW`.
   - `@floripa-dignidade/territorial-engine`: Sincronización IBGE distritos con
     `?on_conflict=ibge_id` y normalización NFD.
   - `@floripa-dignidade/newsletter`: Enlace clicable de confirmación Double Opt-In con escape HTML
     y manejo idempotente de `409 Conflict`.
   - `@floripa-dignidade/whatsapp-communication-service`: Verificación `X-Hub-Signature-256` Web
     Crypto, triaje no destructivo y enmascaramiento E.164.
   - `@floripa-dignidade/social-media`: Stub contractual `v1.1.0` con Zod inmutable.
6. **Ola 6 (`apps/`, `tests/` y Raíz):**
   - `apps/floripa-dignidade`: Gateways Edge endurecidos con `EdgeIngestSecurityGuard`
     (`Origin`/`Referer` + rate limit `60 req/min`) y `ReadBoundedJsonBody` (anti-DoS), sesión
     `__Host-fd_portal_session` en `ValidateObservatoryAccess.ts`, `<html lang>`/`dir` dinámicos en
     SSR, `not-found.tsx` (`404` real), `sitemap.ts` dinámico por BCP 47,
     `CreateResilientDictionaryLoader` DRY y exportación CSV del Observatorio protegida contra
     inyección de fórmulas.
   - `apps/content-manager-system`: Hardening HTTP en `next.config.js` (`GlobalSecurityHeaders.json`
     - whitelist HTTPS), `OrganizationsAccessPolicy` filtrado a `ACTIVE` para visitantes anónimos,
       validación CNPJ Módulo 11, `MediaVaultAccessPolicy` Fail-Closed y `LexicalRichTextEditor`.
   - `tests/` (`@floripa-dignidade/qa-mirror`): `13` suites espejo (`69` casos unitarios e
     integración pasando nominalmente al 100%), eliminación del target `build` innecesario y
     alineación de cobertura.
   - Higiene física de raíz y CI: `.github/workflows/ci.yml` (`33/33`), `.husky/` sin `_/husky.sh`,
     `.lintstagedrc.json` con `pnpm exec`, y eliminación de archivos ajenos y carpetas vacías
     legadas.

### 2. Capas 1–3: Arquitectura Multi-Proveedor Groq / OpenRouter y Resiliencia Cognitiva

- **Problema en vivo:** Google Gemini (`gemini-3.8-flash`) y Hugging Face Router devolvían errores
  por requerir facturación o créditos en cuentas gratuitas (`HTTP 403` / `402`).
- **Solución implementada:**
  - Capa 1: `EnvironmentTokens.schema.ts` y `Environment.schema.ts` integraron `GROQ_API_KEY`
    (`gsk_*`), `GROQ_MODEL_ID`, `OPENROUTER_API_KEY` (`sk-or-*`) y `OPENROUTER_MODEL_ID`.
  - Capa 2: `@floripa-dignidade/health-analysis-engine` incorporó el driver unificado OpenAI Chat
    Completions (`OpenAICompatibleInferenceDriver`), mapeo de cuotas (`usage`, `x-ratelimit-*`,
    `retry-after`), `COGNITIVE_PHYSICAL_PROVIDER_PRIORITY` (`GROQ -> OPENROUTER -> GEMINI -> HF`) y
    failover automático.
  - Capa 3: `@floripa-dignidade/tools` extendió `infrastructure-auditor` con
    `AuditOpenAICompatibleCognitiveProbe` y `RenderCloudInfrastructureAuditMatrix`, y el runner
    `scripts/src/audit-cloud-infrastructure-secrets.ts` fue reducido a Trigger Pattern puro de `73`
    líneas.
  - Resiliencia de evaluación SRE: `CalculateInfrastructureAuditMetrics.ts` fue nivelado para
    evaluar la capa cognitiva como grupo elástico de failover donde la disponibilidad de al menos un
    proveedor nominal (**Groq Cloud**, `780–1048 ms`, `NOMINAL_OPERATIONAL`) certifica la
    operatividad de la plataforma sin fallar por falta de créditos en proveedores secundarios.

### 3. Fase 7: Purga Física Definitiva

- Eliminados físicamente los `26` archivos de `.docs/99-archivo-legado-para-purga/`, la carpeta
  heredada `_docs/` (`43` archivos) y `.docs/hacer-y-borrar.md`.
- El árbol monorepo queda reducido a `33` workspaces limpios bajo gobernanza documental canónica en
  `.docs/` y `.docs-projects/`.

### 4. Certificación Terminal en Vivo (`2026-12-02T18:17:33Z`)

- `pnpm audit:infrastructure`: **`exit code 0`** (`7` servicios nominales/operativos, `0`
  comprometidos).
- `pnpm preflight`: **APROBADO** (`purge:emissions:ci` limpio, `audit:workspace` `33/33`,
  `format:check` limpio, `weaver:build` `30` módulos, `lint` `33/33` verde, `typecheck` `33/33`
  verde, `test:unit` `13` suites verdes).

---

## Mejoras Futuras e Implementación Gradual (Hoja Post-Deploy)

1. **Bootstrap del Primer Administrador CMS:** Registrar el primer
   `INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR` en `/admin` de Payload CMS
   (`apps/content-manager-system`).
2. **Sincronización en Vercel Dashboard:** Registrar las credenciales operativas (`GROQ_API_KEY`,
   `GROQ_MODEL_ID=openai/gpt-oss-120b`) en ambos proyectos (`floripa-dignidade-portal` y
   `content-manager-system`).
3. **Mejoras Menores P2 en `libs/tools`:** Incorporar `SUPABASE_DB_ROOT_CERT_PEM` en
   `AuditPostgresDatabaseProbe.ts`, alinear versión `1.3.7` en `libs/tools/package.json` y migrar
   `AuditCloudInfrastructureSecrets.ts` a `ResolveWorkspaceRootDirectory()`.

   ***
