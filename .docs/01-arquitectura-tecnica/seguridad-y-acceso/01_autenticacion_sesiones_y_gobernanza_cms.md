# 01. AUTENTICACIÓN INSTITUCIONAL, SESIONES HTTPONLY Y GOBERNANZA DEL CMS

**Código:** ADR 0031 / OEDP-V18.1  
**Estado de Verificación:** AUDITADO CONTRA CÓDIGO REAL  
**Ámbito de Aplicación:** `apps/content-manager-system`, `apps/floripa-dignidade`,
`@floripa-dignidade/contracts`, `@floripa-dignidade/identity`, `@floripa-dignidade/routing`,
`database/03_payload_cms_schema.sql`  
**Normas de Referencia:** ISO/IEC 27001 (Seguridad de la Información), ISO/IEC 27701 y LGPD (Lei
13.709/2018), ISO/IEC 25010 (Seguridad y Confiabilidad), ISO/IEC 11179 (Nomenclatura Técnica), OWASP
ASVS v4.0, RFC 6265bis (Cookies `__Host-`), W3C WCAG 2.2 AAA.  
**Última Evidencia Auditada:** `2026-11-22`
(`libs/contracts/src/{index,lib/identity/UserAccessRole.schema,lib/identity/schemas/ProfileSessionPolicy.schema}.ts`,
`libs/modules/identity/*` [23 archivos], `libs/core/routing/*` [24],
`apps/content-manager-system/src/*` [33] + `next.config.js` + `package.json` + `tsconfig.app.json`,
`apps/floripa-dignidade/src/{proxy,instrumentation}.ts`,
`apps/floripa-dignidade/src/app/[locale]/observatorio/gastos-publicos/{page.tsx,logic/ValidateObservatoryAccess.ts}`,
`apps/floripa-dignidade/src/app/[locale]/unauthorized/{page.tsx,logic/DispatchUnauthorizedAccessSecurityAlert.ts}`,
`database/03_payload_cms_schema.sql`)

---

## 1. Propósito Arquitectónico y Alcance

Este estándar regula el modelo de autenticación, autorización basada en roles (RBAC), verificación
perimetral en servidor y gobernanza operativa del **Content Manager System**
(`apps/content-manager-system` sobre Payload CMS `^3.84.1`), así como los cimientos criptográficos
de sesión y control de acceso del **Portal Ciudadano** (`apps/floripa-dignidade`).

El diseño persigue tres garantías de seguridad:

1. **Confianza Cero y Política _Fail-Closed_ en Servidor:** Toda verificación de sesión
   administrativa u operativa ocurre en el servidor leyendo cookies `HttpOnly`, nunca mediante
   banderas o estado manipulable en el navegador.
2. **Aislamiento Estructural y Multi-Tenant:** Separación física de contextos en el CMS (`(app)/`
   frente a `(payload)/`), segregación de tablas frente a los ledgers operacionales (`push: false` +
   `tablesFilter`) y confinamiento organizacional en `@floripa-dignidade/identity`.
3. **Privacidad por Diseño (LGPD):** Erradicación de PII (`email`, CPF, cookies crudas) en trazas
   telemétricas, hooks de auditoría y snapshots de sesión.

_(El detalle de nombres de cookie, atributos RFC 6265bis y aislamiento entre dominios se complementa
en
`.docs/01-arquitectura-tecnica/seguridad-y-acceso/02_aislamiento_cookies_y_dominios_seguridad.md`)._

---

## 2. Mapa Real de Implementación (Estado Verificado)

### 2.1. Gobernanza y Autenticación en el CMS (`apps/content-manager-system`)

- `[IMPLEMENTADO]` **Configuración Central y Cookies (`src/payload.config.ts`):**
  - Resuelve variables vía `ValidateEnvironmentContract()` y `GatherEnvironmentMetadata()`.
  - Conmuta `cookiePrefix` a `'__Host-fd_cms'` cuando `NODE_ENV === 'production'` y
    `serverURL.startsWith('https://')` (produciendo `__Host-fd_cms-token`), o `'fd_cms'` en entorno
    local; configura `auth.cookies: { secure, sameSite: 'Lax' }` sin `Domain`.
  - Calcula dinámicamente orígenes permitidos en `csrf` y `cors` combinando `NEXT_PUBLIC_SITE_URL`,
    `VERCEL_URL`, `VERCEL_BRANCH_URL` y `VERCEL_PROJECT_PRODUCTION_URL`; integra
    `CreateCloudStoragePlugin` (`media-vault` S3 + `sharp`), `LexicalEditorSovereign` e i18n
    administrativo (`pt`, `es`, `en`).
- `[IMPLEMENTADO]` **Separación de Grupos de Ruta `(app)/` y `(payload)/`:**
  - `(app)/layout.tsx` y `(app)/page.tsx` (`export const dynamic = 'force-dynamic'`) gobiernan `/`
    con `CmsAuthenticatedDashboard` (`CmsLogoutButton` vía `POST /api/citizen-users/logout` con
    `credentials: 'include'` y `AbortSignal.timeout(8000)`) y `CmsRestrictedAccessGate`
    (`BOOTSTRAP_REQUIRED`, `UNAUTHENTICATED_VISITOR`, `INSUFFICIENT_AUTHORITY`). No existe
    `src/app/layout.tsx` raíz duplicado ni `proxy.ts`/`middleware.ts` en el CMS.
  - `(payload)/layout.tsx` (`RootLayout` + `handleServerFunctions` + `importMap`),
    `admin/[[...segments]]/page.tsx` (`RootPage`), `api/[...payload]/route.ts` (`GET`, `POST`,
    `PATCH`, `DELETE`, `OPTIONS`) y `api/graphql/route.ts` (`POST`) operan aislados. Ambos grupos
    declaran `robots: { index: false, follow: false, nocache: true }`.
- `[IMPLEMENTADO]` **Verificador Server-Side _Fail-Closed_ (`ResolveCmsSessionSnapshot.ts` +
  `CmsSessionSnapshot.schema.ts`):**
  - Lee cabeceras en servidor (`headers()`), invoca
    `payload.auth({ headers, canSetHeaders: false })` bajo `TraceExecutionTime`, valida el rol
    contra `CMS_AUTHORIZED_OPERATOR_ROLES_COLLECTION` (`INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR`,
    `PLATFORM_GLOBAL_MANAGER`, `ORGANIZATION_ADMINISTRATOR`, `ORGANIZATION_OPERATOR`), consulta
    `totalDocs === 0` en `citizen-users` cuando no hay sesión para detectar `BOOTSTRAP_REQUIRED`, y
    retorna `UNAUTHENTICATED_VISITOR` ante cualquier fallo de cookie o base de datos usando
    únicamente IDs opacos sin exponer `email` en telemetría.
- `[IMPLEMENTADO]` **Endurecimiento de `CitizenUsers.collection.ts`
  (`collections/identity/citizen-users/`):**
  - `auth`: `tokenExpiration: 7200`, `verify: false`, `maxLoginAttempts: 5`, `lockTime: 600000`.
  - `CitizenUsersAccessPolicy.ts`: restringe `/admin` a los `4` roles operadores; `read` bloquea
    anónimos (`false`), permite lectura global a `INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR` y filtra
    `{ id: { equals: authenticatedUser.id } }` para los demás; `create` permite
    `INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR` / `PLATFORM_GLOBAL_MANAGER` o creación anónima
    únicamente cuando `totalDocs === 0`; `update` limita a gestores o al propio usuario; `delete`
    restringido a `INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR`.
  - `CitizenUsersFields.ts`: protege edición/creación de `assignedAuthorityRoleLiteral` e
    `isIdentityLegallyVerifiedBoolean` mediante `hasIdentityRoleManagementAuthorityBoolean`.
  - `CitizenUsersForensicHooks.ts`: `beforeChange` eleva automáticamente al primer usuario bootstrap
    (`!req.user && totalDocs === 0`) a `INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR` con
    `isIdentityLegallyVerifiedBoolean: true`; `afterChange`/`afterDelete` registran únicamente IDs
    opacos (`targetUserIdentifierLiteral`, `operatorUserIdentifierLiteral`).
- `[IMPLEMENTADO]` **Colecciones Multi-Tenant y Acervo (`Organizations.collection.ts`,
  `MediaVault.collection.ts`):**
  - Organizaciones validan slug URL-safe y colores hexadecimales (ADR 0029), con hooks forenses sin
    PII; `media-vault` opera sobre S3 Supabase con variantes WebP (`400x300`, `800x500`) y AVIF
    (`1920`) y validación WCAG de `alternativeTextLiteral`. _(Ver brecha de `read: () => true` en
    Sección 4)._
- `[IMPLEMENTADO]` **Adaptador PostgreSQL y Esquema Provisionado (`PostgresDatabaseAdapter.ts` +
  `database/03_payload_cms_schema.sql`):**
  - `PostgresDatabaseAdapter.ts` opera con `push: false`, apunta `migrationDir` a `src/migrations`
    (directorio local aún inexistente en disco al haberse provisionado previamente las `10` tablas y
    `2` enums CMS mediante `database/03_payload_cms_schema.sql` con `REVOKE ALL` y RLS), excluye
    `11` ledgers operacionales vía `tablesFilter`, limita el pool (`max: 10`,
    `idleTimeoutMillis: 30000`, `connectionTimeoutMillis: 10000`), limpia parámetros
    `sslmode`/`sslrootcert` y soporta CA estricta mediante `SUPABASE_DB_ROOT_CERT_PEM`.

### 2.2. Contratos RBAC, Sesiones del Portal y Perímetro Edge (`contracts`, `identity`, `routing`, `floripa-dignidade`)

- `[IMPLEMENTADO]` **Única Fuente de Verdad RBAC
  (`libs/contracts/src/lib/identity/UserAccessRole.schema.ts`):**
  - `IDENTITY_ACCESS_ROLES_COLLECTION` define `6` niveles canónicos
    (`INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR`, `PLATFORM_GLOBAL_MANAGER`,
    `ORGANIZATION_ADMINISTRATOR`, `ORGANIZATION_OPERATOR`, `IDENTITY_REGISTERED`,
    `IDENTITY_ANONYMOUS`) compartidos 1:1 con `database/00_` y `database/03_`.
- `[IMPLEMENTADO]` **Política y Primitivas de Sesión del Portal (`ProfileSessionPolicy.schema.ts` +
  `libs/modules/identity`):**
  - `ResolveProfileSessionPolicy`: asigna `31_536_000 s` (`1` año, persistente) a ciudadanos
    (`IDENTITY_REGISTERED`, `IDENTITY_ANONYMOUS`), `604_800 s` (`7` días, persistente) a
    `ORGANIZATION_*` y `7_200 s` (`2` horas, no persistente) a `PLATFORM_GLOBAL_MANAGER` /
    `INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR`. Cookie oficial: `__Host-fd_portal_session` en HTTPS y
    `fd_portal_session` en desarrollo local.
  - `SignPortalSessionToken` y `VerifyPortalSessionToken` (`PortalSessionCryptoPrimitives`): emiten
    y verifican tokens `fd1.<payload_b64u>.<hmac_b64u>` mediante Web Crypto
    `subtle.sign`/`subtle.verify` (HMAC-SHA256 con separador `'FLORIPA_PORTAL_SESSION_V1:'`),
    aplicando retorno _Fail-Closed_ (`null`) ante alteración o expiración.
- `[IMPLEMENTADO]` **Autorización Multi-Tenant y Desafío Administrativo (`libs/modules/identity`):**
  - `ValidateAccessIntegrity` + `EvaluateIdentityAuthorityHierarchy` (pesos
    `100, 90, 80, 70, 20, 0`, aislamiento por `organizationIdentifier` y bypass global para
    `INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR` / `PLATFORM_GLOBAL_MANAGER`);
    `ValidateInfrastructureAdministrativeAuthority` (`createHmac` + `timingSafeEqual` sobre
    `SOVEREIGN_EMERGENCY_TOKEN` `[DEUDA_NOMENCLATURA_PARA_PURGA]`); `CalculateIdentityAuthority`
    (`0.1..1.0`); y `SynchronizeIdentityAuthority` (`PATCH` a `citizen_identities_ledger`).
- `[IMPLEMENTADO]` **Bootstrap y Perímetro Edge en el Portal (`apps/floripa-dignidade` +
  `libs/core/routing`):**
  - `src/instrumentation.ts` valida el entorno al arranque (_Fail-Fast_); `src/proxy.ts` delega el
    tráfico filtrado en `GlobalRequestOrchestrator` (bloqueo anti-automatización `403` + redirección
    BCP 47).
  - `observatorio/gastos-publicos/page.tsx` ejecuta `ValidateObservatoryAccess` fuera de
    `TraceExecutionTime` y `try/catch` para preservar `NEXT_REDIRECT`;
    `/[locale]/unauthorized/page.tsx` (`noindex`) sanitiza la consulta entrante mediante
    `ExtractValidatedUnauthorizedContext` y registra alerta `403` vía
    `DispatchUnauthorizedAccessSecurityAlert`.
- `[PARCIAL]` **Integración de Sesión en el Portal Ciudadano:** `SignPortalSessionToken` y
  `VerifyPortalSessionToken` están implementados y exportados, pero aún no se consumen en
  `apps/floripa-dignidade` (`ValidateObservatoryAccess.ts` mantiene un rol fijo en duro y no existe
  flujo de login/logout ciudadano).
- `[PROYECTADO]` **Federación OIDC `gov.br` y Notificaciones de Seguridad:** La integración con
  Login Único `gov.br` (Niveles `Bronze`/`Prata`/`Ouro`, especificada en
  `.docs/03-estrategia-y-planificacion/institucional/03_integracion_oidc_gov_br.md`) y el disparo de
  alertas desde `DispatchUnauthorizedAccessSecurityAlert` vía `DispatchSystemNotification`
  (`@floripa-dignidade/messaging-engine`, cuya tabla destino `system_notifications_ledger` ya está
  provisionada en `database/02_`) permanecen pendientes de cableado en flujo activo.

---

## 3. Reglas de Inviolabilidad, Contratos y Límites Modulares

1. **Soberanía de Cookies en Servidor (`HttpOnly`):**
   - Toda sesión autenticada en CMS y Portal reside exclusivamente en cookies emitidas por el
     servidor (`HttpOnly`, `Secure` en HTTPS, `SameSite=Lax|Strict`, `Path=/`, tamaño total
     `< 4 KB`). Prohibido almacenar tokens de sesión en `localStorage`, `sessionStorage` o
     `@floripa-dignidade/shared-state-store`.
2. **Separación Estructural del CMS y No Colisión de Esquemas:**
   - Prohibido unificar `(app)/` y `(payload)/` bajo un mismo `layout.tsx` raíz o activar
     `push: true` en `PostgresDatabaseAdapter.ts`. Toda ruta protegida de bienvenida declara
     `export const dynamic = 'force-dynamic'` y `robots: noindex, nofollow, nocache`.
3. **Preservación de Flujo de Redirección en Next.js App Router:**
   - Toda invocación que pueda disparar `redirect()` o `notFound()` (como
     `ValidateObservatoryAccess`) debe ejecutarse **fuera** de bloques `try/catch` y de
     `TraceExecutionTime` para evitar capturar `NEXT_REDIRECT` como fallo de servidor.
4. **Cero PII en Auditoría y Protección de Secretos:**
   - Los hooks de Payload CMS y las trazas de autenticación registran únicamente identificadores
     opacos (`id`, `role`, `correlationIdentifier`), jamás correos electrónicos, contraseñas ni
     tokens.
   - Toda comparación criptográfica de tokens o secretos administrativos debe ejecutarse en tiempo
     constante (`timingSafeEqual` o `crypto.subtle.verify`).
5. **Fronteras Modulares (`eslint.config.mjs`):**
   - `libs/core/routing` (`scope:core`) consume únicamente `contracts`, `exceptions` y `telemetry`.
     `libs/modules/identity` (`scope:modules`) consume `contracts`, `core` y `shared`, nunca
     `apps/*`.

---

## 4. Brechas Detectadas entre Código y Estándar (Deuda Activa)

1. **`[BRECHA_DETECTADA]` Bypass RBAC en `ValidateObservatoryAccess.ts` y Sesiones Desconectadas en
   el Portal:**
   - `apps/floripa-dignidade/src/app/[locale]/observatorio/gastos-publicos/logic/ValidateObservatoryAccess.ts`
     fija en duro
     `activeAuthorityRoleLiteral = IDENTITY_ACCESS_ROLES_COLLECTION.INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR`
     (`TODO: En Fase 8`), otorgando paso sin leer ni verificar la cookie `__Host-fd_portal_session`.
   - Ningún endpoint, página o proxy de `apps/floripa-dignidade` invoca aún `SignPortalSessionToken`
     o `VerifyPortalSessionToken`, y no existe flujo de autenticación ni integración OIDC `gov.br`.
2. **`[BRECHA_DETECTADA]` `ValidateRouteAuthority.ts` Desconectado y Fallas de Matching en
   `libs/core/routing`:**
   - `SWARM_SENSORS_PIPELINE` (`RoutingSensorRegistry.ts`) ejecuta únicamente
     `FilterAutomatedInterference` y `ApplyLinguisticRedirection`, dejando `ValidateRouteAuthority`
     (`ROUTE_PROTECTION_MANIFESTO`: `/administracion`, `/auditoria`, `/gestion`, `/perfil`, sin
     `/observatorio`) desconectado del proxy Edge.
   - `ValidateRouteAuthority.ts` usa `.startsWith(pathPrefixLiteral)` sin límite de segmento
     `(?:\/|$)` y compara igualdad exacta más `3` roles fijos (incluyendo el literal legado
     `'INFRASTRUCTURE_SOVEREIGN_AUDITOR'` `[DEUDA_NOMENCLATURA_PARA_PURGA]`) en vez de evaluación
     jerárquica ordinal.
   - `CalculateRouteRedirection.ts` evalúa `startsWith('/' + locale)` sin límite de segmento y
     produce `/${locale}/` cuando `pathname === '/'`; `GlobalRequestOrchestrator.ts` duplica alertas
     críticas en su `catch` (`ReportForensicException` + `EmitTelemetrySignal`);
     `InitializeRoutingContext.ts` no valida `RoutingContextSchema` en runtime y `clientMetadata`
     carece de `.readonly()`.
3. **`[BRECHA_DETECTADA]` Hardening, Activos y Configuración Residual en
   `apps/content-manager-system`:**
   - `OrganizationsAccessPolicy.ts` y `MediaVaultAccessPolicy.ts` mantienen `read: () => true`
     irrestricto en Payload REST/GraphQL, exponiendo organizaciones `SUSPENDED`/`ARCHIVED` y
     metadatos de `media-vault` sin filtrado público por estado.
   - `apps/content-manager-system/next.config.js` configura `images.remotePatterns` con
     `hostname: '**'` abierto (frente a la lista blanca HTTPS estricta del portal) y lista
     `@floripa-dignidade/shared-utility` en `transpilePackages` sin declararla en
     `apps/content-manager-system/package.json`.
   - `CmsAuthenticatedDashboard.tsx` fija el enlace `https://floripa-dignidade-portal.vercel.app` en
     duro, mientras `(app)/layout.tsx` y `payload.config.ts` referencian `/brand/favicon.ico`,
     `/brand/favicon/favicon.svg` y `/meta/opengraph-image.png` aún ausentes en
     `apps/content-manager-system/public/`.
   - `apps/content-manager-system/tsconfig.app.json` replica `28` alias manualmente (omitiendo
     `context-snapshot-engine` y `pmf-open-data-engine`), conserva `allowJs: true` y
     `tsBuildInfoFile` en `../../dist/out-tsc/...`.
   - Superan `150` líneas: `ResolveCmsSessionSnapshot.ts` (`234`), `payload.config.ts` (`218`),
     `PostgresDatabaseAdapter.ts` (`197`) y `OrganizationsFields.ts` (`159`).
4. **`[BRECHA_DETECTADA]` Seguridad, Fronteras y Duplicación en `libs/modules/identity`:**
   - **Enmascaramiento inefectivo de UUID en `SynchronizeIdentityAuthority.ts`:** Invoca
     `MaskCitizenIdentity` con `maskingStrategyLiteral: 'CITIZEN_NAME'` sobre `identityIdentifier`
     (UUID v4 sin espacios), emitiendo el UUID íntegro en
     `contextMetadataSnapshot.identityMaskLiteral`.
   - **Cálculo de expiración restante en `VerifyPortalSessionToken.ts`:** Asigna
     `sessionMaxAgeInSecondsQuantity` como `expiresAt - issuedAt` (TTL total inicial) en vez del
     tiempo restante real (`expiresAt - now`).
   - **Dependencias omitidas y acoplamiento `node:crypto` en `platform:isomorphic`:**
     `libs/modules/identity/package.json` omite `@floripa-dignidade/contracts` y
     `@floripa-dignidade/shared-utility`; `ValidateInfrastructureAdministrativeAuthority.ts` importa
     `node:crypto` dentro de un paquete etiquetado `platform:isomorphic`.
   - **Duplicación interna, documentación desfasada y SRP:** `MapAuthorityToLedgerRecord.ts` duplica
     a `MapIdentityAuthorityToPhysicalRecord.ts`; `README.md` cita nombres obsoletos y un silo
     `i18n/` inexistente; superan `150` líneas `SignPortalSessionToken.ts` (`210`),
     `ValidateInfrastructureAdministrativeAuthority.ts` (`198`), `VerifyPortalSessionToken.ts`
     (`187`), `CalculateIdentityAuthority.ts` (`187`), `ValidateAccessIntegrity.ts` (`154`) y
     `SynchronizeIdentityAuthority.ts` (`153`).
5. **`[BRECHA_DETECTADA]` Deuda Léxica ISO/IEC 11179 en Seguridad y CMS:**
   - Persisten identificadores y comentarios heredados (`SOVEREIGN_EMERGENCY_TOKEN`,
     `INFRASTRUCTURE_SOVEREIGN_AUDITOR`, `SovereignAuthorityRoleLiteral`, `SWARM_SENSORS_PIPELINE`,
     `LexicalEditorSovereign`, `ResolveAbsoluteSovereignPath`, `Sovereign`, `Zenith`, `Bunker`,
     `Aduana` `[DEUDA_NOMENCLATURA_PARA_PURGA]`) en `libs/modules/identity/`, `libs/core/routing/` y
     `apps/content-manager-system/`.

---

## 5. Protocolo de Verificación Terminal (`pnpm`)

```bash
pnpm exec nx run-many -t lint typecheck --projects=@floripa-dignidade/identity,@floripa-dignidade/routing,@floripa-dignidade/content-manager-system,@floripa-dignidade/floripa-dignidade --parallel=1
pnpm format:check
pnpm build:cms
pnpm build:portal
```

---

## 6. Mejoras Futuras e Implementación Gradual

1. **Cableado Real de Sesiones en el Portal (`ValidateObservatoryAccess` y `proxy.ts`, Corto
   Plazo):**
   - Definir explícitamente qué rutas del Observatorio son de acceso público abierto frente a vistas
     administrativas protegidas, leyendo y verificando `__Host-fd_portal_session` con
     `VerifyPortalSessionToken` y eliminando el rol fijo en `ValidateObservatoryAccess.ts`.
   - Endurecer `CalculateRouteRedirection.ts` y `ValidateRouteAuthority.ts` con límites de segmento
     `(?:\/|$)`, retirar `'INFRASTRUCTURE_SOVEREIGN_AUDITOR'`, incorporar comparación jerárquica
     RBAC y suprimir el doble reporte en `GlobalRequestOrchestrator.ts`.
2. **Saneamiento de `libs/modules/identity` y `apps/content-manager-system` (Corto/Mediano Plazo):**
   - Declarar `@floripa-dignidade/contracts` y `@floripa-dignidade/shared-utility` en
     `libs/modules/identity/package.json`, migrar `ValidateInfrastructureAdministrativeAuthority.ts`
     a Web Crypto `subtle` (o separar entrypoint servidor), truncar/hashear UUIDs en lugar de usar
     `'CITIZEN_NAME'` dentro de `SynchronizeIdentityAuthority.ts`, corregir
     `sessionMaxAgeInSecondsQuantity` restante en `VerifyPortalSessionToken.ts`, y retirar
     `MapAuthorityToLedgerRecord.ts`.
   - Restringir `images.remotePatterns` de `apps/content-manager-system/next.config.js` a los hosts
     HTTPS de Supabase Storage/Vercel, filtrar `OrganizationsAccessPolicy.read` a
     `operationalStatusLiteral === 'ACTIVE'` para visitantes anónimos, resolver la URL del portal
     vía configuración en `CmsAuthenticatedDashboard.tsx`, completar los activos faltantes en
     `apps/content-manager-system/public/`, limpiar `tsconfig.app.json` y depurar símbolos
     `*Sovereign*`.
3. **Integración OIDC `gov.br` y Notificaciones de Seguridad (Largo Plazo — Fase 3 + Fase 5):**
   - Conectar `DispatchUnauthorizedAccessSecurityAlert` con `DispatchSystemNotification`
     (`@floripa-dignidade/messaging-engine`, sobre la tabla ya provisionada
     `system_notifications_ledger`), e integrar el flujo OIDC `gov.br` (`Prata`/`Ouro`) emitiendo
     cookies `__Host-fd_portal_session` vía `SignPortalSessionToken`
     (`.docs/03-estrategia-y-planificacion/institucional/03_integracion_oidc_gov_br.md`).

   ***
