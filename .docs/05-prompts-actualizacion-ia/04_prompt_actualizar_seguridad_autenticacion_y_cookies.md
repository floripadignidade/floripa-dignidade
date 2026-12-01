# 04. PROMPT GRANULAR: ACTUALIZACIÓN DE SEGURIDAD, AUTENTICACIÓN, SESIONES Y AISLAMIENTO DE COOKIES

**Identificador:** FD-PROMPT-GRANULAR-04  
**Protocolo:** OEDP-V18.1  
**Prompt Maestro Padre:**
`.docs/05-prompts-actualizacion-ia/00_prompt_maestro_auditoria_documental.md`  
**Raíz Oficial del Monorepo:**
`C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade`

---

## 1. OBJETIVO Y ALCANCE DOCUMENTAL

Auditar, corregir y nivelar **uno a uno** los dos estándares técnicos residentes en
`.docs/01-arquitectura-tecnica/seguridad-y-acceso/`, contrastando cada regla normativa contra la
implementación real de autenticación, RBAC, aislamiento de cookies (`__Host-` RFC 6265bis),
intercepción perimetral en Edge (`proxy.ts`) y control de acceso en CMS y Portal:

1. `.docs/01-arquitectura-tecnica/seguridad-y-acceso/01_autenticacion_sesiones_y_gobernanza_cms.md`
   _(Actualizar)_
   - Separar explícitamente lo ya implementado en `apps/content-manager-system` y
     `libs/modules/identity` frente a las brechas abiertas en `apps/floripa-dignidade`
     (`ValidateObservatoryAccess.ts`) y `libs/core/routing` (`ValidateRouteAuthority.ts`).
   - Adaptar a la plantilla canónica de 6 secciones (incorporando `Brechas Detectadas`,
     `Protocolo de Verificación Terminal (pnpm)` y `Mejoras Futuras e Implementación Gradual`).
2. `.docs/01-arquitectura-tecnica/seguridad-y-acceso/02_aislamiento_cookies_y_dominios_seguridad.md`
   _(Actualizar)_
   - Reparar el bloque TypeScript sin cerrar en la sección `3.3`.
   - Reconciliar la nomenclatura real de cookie implementada en el Portal
     (`__Host-fd_portal_session` / `fd_portal_session` en `ResolveProfileSessionPolicy.ts`) frente
     al literal previo `__Host-fd_citizen_session`.
   - Incorporar las secciones obligatorias de brechas activas, verificación `pnpm` y evolución
     gradual.

---

## 2. PRECONDICIÓN DE EVIDENCIA (SNAPSHOT GRANULAR OBLIGATORIO)

Antes de editar cualquiera de los 2 documentos de
`.docs/01-arquitectura-tecnica/seguridad-y-acceso/`, verifica que dispongas en tu sesión activa del
snapshot granular (`_granular-snapshoots/targets-list.txt`) con estas rutas exactas:

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\contracts\src\index.ts
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\contracts\src\lib\identity\UserAccessRole.schema.ts
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\contracts\src\lib\identity\schemas\ProfileSessionPolicy.schema.ts
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\modules\identity
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\core\routing
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\content-manager-system\src
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\content-manager-system\next.config.js
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\content-manager-system\package.json
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\content-manager-system\tsconfig.app.json
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\floripa-dignidade\src\proxy.ts
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\floripa-dignidade\src\instrumentation.ts
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\floripa-dignidade\src\app\[locale]\observatorio\gastos-publicos\page.tsx
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\floripa-dignidade\src\app\[locale]\observatorio\gastos-publicos\logic
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\floripa-dignidade\src\app\[locale]\unauthorized\page.tsx
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\floripa-dignidade\src\app\[locale]\unauthorized\logic\DispatchUnauthorizedAccessSecurityAlert.ts
```

_(Solicita adicionalmente el snapshot de `.docs/01-arquitectura-tecnica/seguridad-y-acceso/` y
`.docs/03-estrategia-y-planificacion/institucional/03_integracion_oidc_gov_br.md` si no se
encuentran en el contexto activo del hilo)._

---

## 3. LÍNEA BASE DE VERDAD Y BRECHAS VERIFICADAS EN CÓDIGO (OBLIGATORIO DOCUMENTAR)

Al redactar ambos archivos de `.docs/01-arquitectura-tecnica/seguridad-y-acceso/`, contrasta las
especificaciones normativas contra los siguientes hechos reales verificados en código fuente:

### 3.1. CMS (`apps/content-manager-system` — Payload CMS `^3.84.1` + Next.js `~16.1.7`)

- `[IMPLEMENTADO]` **Aislamiento de Grupos de Ruta:** `(app)/` (`layout.tsx`, `page.tsx` con
  `export const dynamic = 'force-dynamic'`, `CmsAuthenticatedDashboard.tsx`,
  `CmsRestrictedAccessGate.tsx`, `CmsLogoutButton.tsx` vía `POST /api/citizen-users/logout` con
  `credentials: 'include'`) separado físicamente de `(payload)/` (`layout.tsx` con `RootLayout` +
  `handleServerFunctions`, `admin/[[...segments]]/page.tsx`, `api/[...payload]/route.ts`,
  `api/graphql/route.ts` solo `POST`). Ambos layouts fijan
  `robots: { index: false, follow: false, nocache: true }`.
- `[IMPLEMENTADO]` **Verificación Server-Side Fail-Closed (`ResolveCmsSessionSnapshot.ts` /
  `CmsSessionSnapshot.schema.ts`):** Consulta `payload.auth({ headers, canSetHeaders: false })`,
  valida el rol contra `CMS_AUTHORIZED_OPERATOR_ROLES_COLLECTION`
  (`INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR`, `PLATFORM_GLOBAL_MANAGER`, `ORGANIZATION_ADMINISTRATOR`,
  `ORGANIZATION_OPERATOR`), detecta `BOOTSTRAP_REQUIRED` (`totalDocs === 0`), retorna
  `UNAUTHENTICATED_VISITOR` en cualquier error y emite telemetría sin PII.
- `[IMPLEMENTADO]` **Cookies `__Host-` y Orígenes Dinámicos (`payload.config.ts`):** `cookiePrefix`
  conmuta a `'__Host-fd_cms'` cuando `NODE_ENV === 'production'` y
  `serverURL.startsWith('https://')` (produciendo cookie `__Host-fd_cms-token`), o `'fd_cms'` en
  local; `auth.cookies` fija `secure` y `sameSite: 'Lax'` sin `Domain`; `csrf`/`cors` incluyen
  dinámicamente `VERCEL_URL`, `VERCEL_BRANCH_URL` y `VERCEL_PROJECT_PRODUCTION_URL`.
- `[IMPLEMENTADO]` **Endurecimiento de `CitizenUsers` (`collections/identity/`):** `auth` limitado a
  `tokenExpiration: 7200`, `maxLoginAttempts: 5`, `lockTime: 600000`. `CitizenUsersAccessPolicy.ts`
  restringe `/admin` a los 4 roles operadores, acota `read`/`update` al propietario o auditor,
  permite `create` anónimo solo si `totalDocs === 0` y restringe `delete` al auditor.
  `CitizenUsersFields.ts` protege `assignedAuthorityRoleLiteral` e
  `isIdentityLegallyVerifiedBoolean` en `create`/`update`; `CitizenUsersForensicHooks.ts` eleva
  automáticamente al primer usuario bootstrap a `INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR` y registra
  solo IDs opacos sin `email`.
- `[IMPLEMENTADO]` **Adaptador PostgreSQL Seguro (`PostgresDatabaseAdapter.ts`):** Opera con
  `push: false`, limpia parámetros `sslmode`/`sslrootcert` conflictivos, soporta
  `SUPABASE_DB_ROOT_CERT_PEM`, fija `max: 10` y `connectionTimeoutMillis: 10000`, y excluye los 11
  ledgers operacionales vía `tablesFilter` (`!ecosystem_schema_migrations`,
  `!citizen_identities_ledger`, etc.).
- `[BRECHA_DETECTADA]` `OrganizationsAccessPolicy.ts` y `MediaVaultAccessPolicy.ts` mantienen
  `read: () => true` irrestricto en Payload REST/GraphQL (cualquier visitante puede consultar
  organizaciones `SUSPENDED`/`ARCHIVED` o metadatos de `media-vault`).
- `[BRECHA_DETECTADA]` `apps/content-manager-system/next.config.js` autoriza `images.remotePatterns`
  con `hostname: '**'` abierto (contrasta con la lista blanca TLS estricta de
  `apps/floripa-dignidade/next.config.js`) y lista `@floripa-dignidade/shared-utility` en
  `transpilePackages` sin declararla en `apps/content-manager-system/package.json`.
- `[BRECHA_DETECTADA]` `apps/content-manager-system/tsconfig.app.json` replica manualmente 28 alias
  en `paths` (omitiendo `context-snapshot-engine` y `pmf-open-data-engine`), mantiene
  `allowJs: true` y `tsBuildInfoFile` hacia `../../dist/out-tsc/...`.
- `[BRECHA_DETECTADA]` Persisten identificadores heredados `*Sovereign*`
  `[DEUDA_NOMENCLATURA_PARA_PURGA]` en `src/infrastructure/LexicalEditorSovereign.ts` y
  `src/utility/pathUtility.ts` (`ResolveAbsoluteSovereignPath`).

### 3.2. Identidad, Sesiones del Portal y Autoridad (`libs/modules/identity` y `libs/contracts`)

- `[IMPLEMENTADO]` **Política de Sesiones por Perfil (`ProfileSessionPolicy.schema.ts` +
  `ResolveProfileSessionPolicy.ts`):** TTL diferenciados por rol (`31_536_000`s / 1 año persistente
  para `IDENTITY_REGISTERED` e `IDENTITY_ANONYMOUS`, `604_800`s / 7 días para `ORGANIZATION_*`,
  `7_200`s / 2h no persistente para `PLATFORM_GLOBAL_MANAGER` e
  `INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR`) y nombre de cookie RFC 6265bis
  (`__Host-fd_portal_session` en HTTPS vs `fd_portal_session` en HTTP local).
- `[IMPLEMENTADO]` **Firma y Verificación Isomórfica (`SignPortalSessionToken.ts`,
  `VerifyPortalSessionToken.ts`, `PortalSessionCryptoPrimitives.ts`):** Tokens
  `fd1.<payload>.<hmac>` firmados y verificados en tiempo constante vía Web Crypto `subtle.sign` /
  `subtle.verify` (HMAC-SHA256 con separador `'FLORIPA_PORTAL_SESSION_V1:'`), atributos `HttpOnly`,
  `SameSite: 'lax'`, `Path: '/'`, `Secure`, y política Fail-Closed (`null`) ante alteración o
  expiración.
- `[IMPLEMENTADO]` **RBAC Multi-Tenant y Desafío Administrativo:** `ValidateAccessIntegrity.ts`,
  `EvaluateIdentityAuthorityHierarchy.ts` (pesos `0..100` con bypass para
  `INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR` y `PLATFORM_GLOBAL_MANAGER`),
  `ValidateInfrastructureAdministrativeAuthority.ts` (HMAC-SHA256 + `timingSafeEqual` contra
  `SOVEREIGN_EMERGENCY_TOKEN`), `CalculateIdentityAuthority.ts` y `SynchronizeIdentityAuthority.ts`.
- `[BRECHA_DETECTADA]` **Desajuste Documental de Nombre de Cookie del Portal:**
  `02_aislamiento_cookies_y_dominios_seguridad.md` especifica `__Host-fd_citizen_session`, mientras
  el código real (`ResolveProfileSessionPolicy.ts`) define **`__Host-fd_portal_session`**
  (`fd_portal_session` en local).
- `[BRECHA_DETECTADA]` **Tokens `fd1.*` Desconectados del Portal:** Ningún endpoint o proxy de
  `apps/floripa-dignidade` invoca aún `SignPortalSessionToken` ni `VerifyPortalSessionToken`;
  tampoco existe flujo de login/logout ciudadano ni federación OIDC `gov.br`.
- `[BRECHA_DETECTADA]` **Privacidad UUID y Duplicación en `libs/modules/identity`:**
  `SynchronizeIdentityAuthority.ts` aplica `MaskCitizenIdentity` con estrategia `'CITIZEN_NAME'`
  sobre un UUID (sin espacios, dejando el UUID íntegro en telemetría);
  `libs/modules/identity/package.json` omite declarar `@floripa-dignidade/contracts` y
  `@floripa-dignidade/shared-utility`; `ValidateInfrastructureAdministrativeAuthority.ts` acopla
  `node:crypto` en un paquete `platform:isomorphic`; coexisten
  `MapIdentityAuthorityToPhysicalRecord.ts` y el duplicado no exportado
  `MapAuthorityToLedgerRecord.ts`; y `README.md` / `Environment.schema.ts` mantienen términos
  legados (`SOVEREIGN_EMERGENCY_TOKEN`, `INFRASTRUCTURE_SOVEREIGN_AUDITOR`
  `[DEUDA_NOMENCLATURA_PARA_PURGA]`).

### 3.3. Perímetro Edge, Ruteo y Observatorio (`libs/core/routing` y `apps/floripa-dignidade`)

- `[IMPLEMENTADO]` **Bootstrap y Proxy Next.js 16 (`instrumentation.ts` + `proxy.ts`):**
  `instrumentation.ts` ejecuta `ValidateEnvironmentContract()` en arranque `nodejs`/`edge`
  (Fail-Fast); `proxy.ts` excluye `api`, `_next/*`, `brand`, `meta`, manifiestos W3C/SEO y activos
  estáticos, delegando en `GlobalRequestOrchestrator` (`FilterAutomatedInterference` bloqueo 403 +
  `ApplyLinguisticRedirection`).
- `[IMPLEMENTADO]` **Flujo Seguro de Redirección en Observatorio
  (`observatorio/gastos-publicos/page.tsx`):** Invoca `ValidateObservatoryAccess` fuera de
  `TraceExecutionTime` y `try/catch` para no capturar `NEXT_REDIRECT`;
  `/[locale]/unauthorized/page.tsx` sanitiza `?from=` y `?trace=`
  (`ExtractValidatedUnauthorizedContext`) y emite alerta forense `403`
  (`DispatchUnauthorizedAccessSecurityAlert.ts`) dejando marcada la futura integración Fase 3+5 con
  `DispatchSystemNotification` (`messaging-engine`) y `gov.br` OIDC.
- `[BRECHA_DETECTADA]` **Bypass RBAC Crítico en `ValidateObservatoryAccess.ts`:** Fija en duro
  `activeAuthorityRoleLiteral = IDENTITY_ACCESS_ROLES_COLLECTION.INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR`
  (`TODO: En Fase 8, vincular con la sesión recuperada por el interceptor de borda`), permitiendo
  acceso sin verificar cookie `__Host-fd_portal_session`.
- `[BRECHA_DETECTADA]` **`ValidateRouteAuthority.ts` Desconectado y Sin Jerarquía RBAC:** No integra
  `SWARM_SENSORS_PIPELINE` en `RoutingSensorRegistry.ts`; valida prefijos de
  `ROUTE_PROTECTION_MANIFESTO` (`/administracion`, `/auditoria`, `/gestion`, `/perfil`, sin
  `/observatorio`) con `startsWith` sin límite de segmento `(?:\/|$)`; evalúa igualdad exacta con 3
  roles bypass fijos (incluyendo el legado `'INFRASTRUCTURE_SOVEREIGN_AUDITOR'`
  `[DEUDA_NOMENCLATURA_PARA_PURGA]`) en vez de usar `EvaluateIdentityAuthorityHierarchy`.
- `[BRECHA_DETECTADA]` **Higiene en `libs/core/routing`:** `CalculateRouteRedirection.ts` evalúa
  `startsWith('/' + locale)` sin límite de segmento y produce `/${locale}/` cuando
  `pathname === '/'`; `GlobalRequestOrchestrator.ts` duplica alertas críticas en `catch`
  (`ReportForensicException` + `EmitTelemetrySignal`); `RoutingSensorRegistry.ts` conserva
  `SWARM_SENSORS_PIPELINE` `[DEUDA_NOMENCLATURA_PARA_PURGA]`, y `RouteAuthorityManifesto.ts` /
  `RoutingGlobalConfiguration.ts` mantienen alias `@deprecated` (`SovereignAuthorityRoleLiteral`,
  `ROUTING_TRACE_TTL_MILLISECONDS`).

---

## 4. INSTRUCCIONES DE EJECUCIÓN PARA LA IA CONSUMIDORA

1. **Procesamiento Serial:** Redacta y entrega **un solo archivo por turno**
   (`.docs/01-arquitectura-tecnica/seguridad-y-acceso/01_autenticacion_sesiones_y_gobernanza_cms.md`
   primero; luego `02_aislamiento_cookies_y_dominios_seguridad.md`).
2. **Estructura Obligatoria:** Aplica la plantilla de 6 secciones definida en
   `00_prompt_maestro_auditoria_documental.md` etiquetando estrictamente `[IMPLEMENTADO]`,
   `[PARCIAL]`, `[PROYECTADO]` y `[BRECHA_DETECTADA]`.
3. **Purga Léxica y Reparación Sintáctica:** Elimina terminología metafórica en prosa normativa,
   marca identificadores heredados activos con `[DEUDA_NOMENCLATURA_PARA_PURGA]`, y corrige el
   bloque de código sin cerrar en `02_aislamiento_cookies_y_dominios_seguridad.md` junto con el
   nombre físico `__Host-fd_portal_session`.
4. **Cero Afirmaciones Falsas de Integración:** Documenta explícitamente que la verificación de
   cookie `__Host-fd_portal_session` en `proxy.ts`, el RBAC real en `ValidateObservatoryAccess.ts` y
   la federación OIDC `gov.br` aún no están conectados en flujo activo.

---

## 5. PROTOCOLO DE VERIFICACIÓN TERMINAL (`pnpm`)

```bash
pnpm exec nx run-many -t lint typecheck --projects=@floripa-dignidade/identity,@floripa-dignidade/routing,@floripa-dignidade/content-manager-system,@floripa-dignidade/floripa-dignidade --parallel=1
pnpm format:check
pnpm build:cms
pnpm build:portal
```

---

## 6. MEJORAS FUTURAS E IMPLEMENTACIÓN GRADUAL

1. **Cableado de Sesión Portal (`__Host-fd_portal_session`) en `proxy.ts` y
   `ValidateObservatoryAccess.ts` (Corto Plazo):** Definir qué secciones del Observatorio son
   abiertas al público vs restringidas, inyectar `VerifyPortalSessionToken` en el interceptor Edge y
   reemplazar el rol simulado de `ValidateObservatoryAccess.ts`.
2. **Endurecimiento de `libs/core/routing` (Corto Plazo):** Añadir límites de segmento `(?:\/|$)` en
   `CalculateRouteRedirection` y `ValidateRouteAuthority`, retirar
   `'INFRASTRUCTURE_SOVEREIGN_AUDITOR'`, conectar evaluación jerárquica de roles y eliminar la doble
   alerta crítica en `GlobalRequestOrchestrator`.
3. **Saneamiento de `libs/modules/identity` (Corto Plazo):** Declarar `@floripa-dignidade/contracts`
   y `@floripa-dignidade/shared-utility` en `package.json`, migrar
   `ValidateInfrastructureAdministrativeAuthority` a Web Crypto `subtle` (isomorfismo puro), evitar
   masking `'CITIZEN_NAME'` sobre UUIDs en `SynchronizeIdentityAuthority` y retirar
   `MapAuthorityToLedgerRecord.ts`.
4. **Hardening Residual de `apps/content-manager-system` (Mediano Plazo):** Restringir
   `images.remotePatterns` de `'**'` a los hosts HTTPS autorizados de Supabase Storage/Vercel,
   revisar alcance de lectura en `OrganizationsAccessPolicy` (`ACTIVE` para no autenticados),
   limpiar `tsconfig.app.json` y purgar símbolos `*Sovereign*`.
5. **Integración OIDC `gov.br` y Notificaciones de Seguridad (Largo Plazo — Fase 3 + Fase 5):**
   Conectar `DispatchUnauthorizedAccessSecurityAlert` con `DispatchSystemNotification`
   (`@floripa-dignidade/messaging-engine`) tras aprovisionar `system_notifications_ledger` y
   habilitar inicio de sesión ciudadano `gov.br` Prata/Ouro
   (`.docs/03-estrategia-y-planificacion/institucional/03_integracion_oidc_gov_br.md`).

---
