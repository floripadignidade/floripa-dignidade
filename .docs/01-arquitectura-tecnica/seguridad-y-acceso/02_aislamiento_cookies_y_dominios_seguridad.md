# 02. AISLAMIENTO DE COOKIES, SESIONES Y DOMINIOS DE SEGURIDAD

**Código:** ADR 0032 / OEDP-V18.1  
**Estado de Verificación:** AUDITADO CONTRA CÓDIGO REAL  
**Ámbito de Aplicación:** `apps/content-manager-system`, `apps/floripa-dignidade`,
`@floripa-dignidade/contracts`, `@floripa-dignidade/identity`,
`@floripa-dignidade/environment-validator`, `@floripa-dignidade/shared-state-store`  
**Normas de Referencia:** RFC 6265bis (Prefijos `__Host-` y `__Secure-`), OWASP ASVS v4.0 (Secciones
V3 y V8), ISO/IEC 27001 (Control A.9), ISO/IEC 27701 y LGPD (Lei 13.709/2018), ISO/IEC 11179.  
**Última Evidencia Auditada:** `2026-11-22` (`apps/content-manager-system/src/payload.config.ts`,
`apps/content-manager-system/src/infrastructure/auth/ResolveCmsSessionSnapshot.ts`,
`apps/content-manager-system/src/app/(app)/components/CmsLogoutButton.tsx`,
`apps/content-manager-system/{next.config.js,vercel.json,eslint.config.mjs}`,
`apps/floripa-dignidade/{next.config.js,vercel.json,eslint.config.mjs,src/proxy.ts}`,
`libs/contracts/src/lib/identity/schemas/ProfileSessionPolicy.schema.ts`,
`libs/modules/identity/src/lib/logic/atomic/{ResolveProfileSessionPolicy,SignPortalSessionToken,VerifyPortalSessionToken,PortalSessionCryptoPrimitives}.ts`,
`libs/shared/state-store/*`)

---

## 1. Propósito Arquitectónico y Alcance

El ecosistema **Floripa Dignidade** despliega dos aplicaciones Next.js `~16.1.7` independientes
sobre proyectos standalone en Vercel (`regions: ["gru1"]` en `apps/floripa-dignidade/vercel.json` y
`apps/content-manager-system/vercel.json`): el **Portal Ciudadano** y el **Content Manager System
(CMS)** basado en Payload `^3.84.1`.

Compartir nombres de cookie por defecto (`payload-token`), incluir atributos `Domain` amplios o
almacenar tokens en almacenamiento accesible desde JavaScript abre vectores de _Cookie Tossing_,
CSRF y secuestro de sesión vía XSS entre subdominios. Este estándar establece el aislamiento
criptográfico por origen exacto (_Host-Only_ bajo RFC 6265bis), la separación de secretos de firma,
las políticas de transporte HTTP y las garantías de almacenamiento seguro entre ambas aplicaciones.

_(La arquitectura interna de autenticación, RBAC y grupos `(app)`/`(payload)` se especifica en
`.docs/01-arquitectura-tecnica/seguridad-y-acceso/01_autenticacion_sesiones_y_gobernanza_cms.md`)._

---

## 2. Mapa Real de Implementación (Estado Verificado)

### 2.1. Aislamiento en el CMS (`apps/content-manager-system`)

- `[IMPLEMENTADO]` **Prefijo `__Host-` Dinámico y Transporte (`src/payload.config.ts`):**
  - Determina `isProductionEnvironmentBoolean` vía `GatherEnvironmentMetadata()`
    (`NODE_ENV === 'production'`) e `isSecureHttpsProtocolBoolean`
    (`resolvedServerUrlLiteral.startsWith('https://')`).
  - Fija `cookiePrefix: '__Host-fd_cms'` cuando ambos son verdaderos (Payload deriva la cookie
    física `__Host-fd_cms-token`), o `'fd_cms'` en desarrollo HTTP (`fd_cms-token`).
  - Configura `auth.cookies: { secure: isSecureHttpsProtocolBoolean, sameSite: 'Lax' }` omitiendo
    `Domain` para preservar restricción estricta de host.
- `[IMPLEMENTADO]` **Orígenes Autorizados `csrf` / `cors` en Vercel (`src/payload.config.ts`):**
  - Construye y deduplica `allowedOriginsCollection` a partir de `resolvedServerUrlLiteral`,
    `NEXT_PUBLIC_SITE_URL` y las variables inyectadas por Vercel (`VERCEL_URL`, `VERCEL_BRANCH_URL`,
    `VERCEL_PROJECT_PRODUCTION_URL`) normalizadas con `https://`, evitando rechazos `403` en
    despliegues _preview_ sin abrir orígenes comodín (`*`).
- `[IMPLEMENTADO]` **Validación Server-Side e Invalidación (`ResolveCmsSessionSnapshot.ts` +
  `CmsLogoutButton.tsx`):**
  - `ResolveCmsSessionSnapshot` verifica en servidor con
    `payload.auth({ headers, canSetHeaders: false })` en rutas `force-dynamic`; `CmsLogoutButton`
    ejecuta `POST /api/citizen-users/logout` con `credentials: 'include'` y timeout de `8000 ms`.
- `[IMPLEMENTADO]` **Despliegue Independiente (`apps/content-manager-system/vercel.json`):**
  - Compila standalone con `pnpm vercel:build:cms` hacia
    `../../dist/apps/content-manager-system/.next`, separado del proyecto Vercel del Portal.

### 2.2. Aislamiento en el Portal Ciudadano y Contratos (`apps/floripa-dignidade`, `contracts`, `identity`)

- `[IMPLEMENTADO]` **Contrato de Cookie de Sesión del Portal (`ProfileSessionPolicy.schema.ts` +
  `ResolveProfileSessionPolicy.ts`):**
  - Nombres canónicos definidos en código real: `__Host-fd_portal_session`
    (`PORTAL_SESSION_COOKIE_SECURE_NAME`) para HTTPS y `fd_portal_session`
    (`PORTAL_SESSION_COOKIE_LOCAL_NAME`) para entorno HTTP local _(reemplaza la denominación previa
    `__Host-fd_citizen_session` de versiones documentales anteriores)_.
  - Atributos contractuales: `httpOnlyBoolean: true`, `sameSiteLiteral: 'lax'`, `pathLiteral: '/'`,
    `isSecureBoolean`, con `domain` omitido por diseño y TTL diferenciado (`31_536_000 s`
    ciudadanos, `604_800 s` organización, `7_200 s` gestión/auditoría).
- `[IMPLEMENTADO]` **Emisión y Verificación HMAC-SHA256 Isomórfica (`SignPortalSessionToken.ts` +
  `VerifyPortalSessionToken.ts`):**
  - Tokens compactos `fd1.<payload_b64u>.<hmac_b64u>` sin PII en claims (`sub`, `org`, `role`,
    `trust`, `iat`, `exp`, `jti`), firmados y verificados en tiempo constante mediante Web Crypto
    `crypto.subtle.sign` / `crypto.subtle.verify` con separador de dominio
    `'FLORIPA_PORTAL_SESSION_V1:'`.
- `[IMPLEMENTADO]` **Prohibición de Tokens en Cliente (`@floripa-dignidade/shared-state-store`):**
  - `useGlobalStateStore` persiste únicamente preferencias, presencia, gobernanza e indicadores sin
    almacenar nunca JWTs, cookies ni secretos de autenticación.
- `[IMPLEMENTADO]` **Hardening HTTP y Despliegue Portal
  (`apps/floripa-dignidade/{next.config.js,vercel.json,src/proxy.ts}`):**
  - `next.config.js` fija `poweredByHeader: false`, lista blanca TLS estricta en
    `images.remotePatterns` (`*.supabase.co`, `*.storage.supabase.co`,
    `*.vercel.app/api/media-vault/**` y URLs HTTPS de entorno) e inyecta
    `libs/shared/utility/src/headers/GlobalSecurityHeaders.json` sobre `/(.*)`.
  - `src/proxy.ts` excluye en `config.matcher` `/api/*`, `_next/*`, `/brand/*`, `/meta/*`,
    manifiestos W3C/SEO y activos estáticos para no interferir con cookies ni webhooks.
- `[PARCIAL]` **Adopción Activa de `__Host-fd_portal_session` en `apps/floripa-dignidade`:**
  - Las utilidades de firma y verificación existen en `@floripa-dignidade/identity`, pero el Portal
    aún no emite ni lee la cookie `__Host-fd_portal_session` en `src/proxy.ts` ni en
    `ValidateObservatoryAccess.ts`.

---

## 3. Reglas de Inviolabilidad, Contratos y Límites Modulares

### 3.1. Matriz Canónica de Cookies Aisladas

| Aplicación                    | Entorno                       | Prefijo / Constante en Código       | Cookie Emitida al Navegador | Atributos Obligatorios                                             |
| :---------------------------- | :---------------------------- | :---------------------------------- | :-------------------------- | :----------------------------------------------------------------- |
| `apps/content-manager-system` | Producción HTTPS              | `cookiePrefix: '__Host-fd_cms'`     | `__Host-fd_cms-token`       | `HttpOnly`, `Secure: true`, `SameSite=Lax`, `Path=/`, sin `Domain` |
| `apps/content-manager-system` | Desarrollo HTTP (`localhost`) | `cookiePrefix: 'fd_cms'`            | `fd_cms-token`              | `HttpOnly`, `Secure: false`, `SameSite=Lax`, `Path=/`              |
| `apps/floripa-dignidade`      | Producción HTTPS              | `PORTAL_SESSION_COOKIE_SECURE_NAME` | `__Host-fd_portal_session`  | `HttpOnly`, `Secure: true`, `SameSite=Lax`, `Path=/`, sin `Domain` |
| `apps/floripa-dignidade`      | Desarrollo HTTP (`localhost`) | `PORTAL_SESSION_COOKIE_LOCAL_NAME`  | `fd_portal_session`         | `HttpOnly`, `Secure: false`, `SameSite=Lax`, `Path=/`              |

### 3.2. Leyes de Aislamiento y Transporte

1. **Separación Estricta Entre Aplicaciones:** El Portal Ciudadano jamás leerá, decodificará ni
   validará `__Host-fd_cms-token`, ni viceversa. Cada aplicación opera bajo un proyecto Vercel
   separado con su propio origen HTTPS.
2. **Prohibición de `Domain` en Cookies `__Host-` (RFC 6265bis):** Toda cookie con prefijo `__Host-`
   debe omitir el atributo `Domain`, fijar `Path=/` y requerir `Secure: true`. Nunca se debe forzar
   `NODE_ENV=development` en producción para evitar desactivar el prefijo `__Host-`.
3. **Prohibición de Almacenamiento en Navegador:** Queda prohibido guardar tokens de sesión
   (`fd1.*`, `payload-token`, `access_token`, `refresh_token`) o secretos de infraestructura en
   `localStorage`, `sessionStorage`, `IndexedDB` o `@floripa-dignidade/shared-state-store`.
4. **Presupuesto de Cabecera (`< 4 KB`):** Las cookies de sesión contienen únicamente
   identificadores opacos y claims mínimos acotados (`PortalSessionClaimsSchema`), manteniendo las
   cabeceras HTTP muy por debajo de `4 KB` para evitar rechazos `HTTP 431` en Vercel Edge.
5. **Aislamiento de Entorno en Código de Librerías:** La lectura de `NODE_ENV` o URLs base dentro de
   aplicaciones/módulos se resuelve mediante `ValidateEnvironmentContract()` o
   `GatherEnvironmentMetadata()`.

### 3.3. Implementación Verificada en Payload CMS (`apps/content-manager-system/src/payload.config.ts`)

```typescript
const validatedEnvironmentMetadata = await ValidateEnvironmentContract();
const runtimeEnvironmentSnapshot = GatherEnvironmentMetadata();
const isProductionEnvironmentBoolean = runtimeEnvironmentSnapshot.NODE_ENV === 'production';
const isSecureHttpsProtocolBoolean = resolvedServerUrlLiteral.startsWith('https://');
const isHostPrefixedCookieEligibleBoolean =
  isProductionEnvironmentBoolean && isSecureHttpsProtocolBoolean;

const cmsCookiePrefixLiteral = isHostPrefixedCookieEligibleBoolean ? '__Host-fd_cms' : 'fd_cms';

export default buildConfig({
  serverURL: resolvedServerUrlLiteral,
  cookiePrefix: cmsCookiePrefixLiteral,
  csrf: allowedOriginsCollection,
  cors: allowedOriginsCollection,
  collections: [
    {
      ...CitizenUsersCollection,
      auth: {
        ...(typeof CitizenUsersCollection.auth === 'object' ? CitizenUsersCollection.auth : {}),
        cookies: {
          secure: isSecureHttpsProtocolBoolean,
          sameSite: 'Lax' as const,
        },
      },
    },
  ],
});
```

### 3.4. Validación, Cierre de Sesión y Matriz de Regresiones

| Escenario                                 | Riesgo Técnico                                                        | Mitigación Obligatoria                                                                                                                                                                                        |
| :---------------------------------------- | :-------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Desarrollo local sobre `http://localhost` | Los navegadores rechazan cookies `__Host-` sin TLS.                   | Conmutar dinámicamente a `fd_cms` / `fd_portal_session` cuando el origen no inicia con `https://`.                                                                                                            |
| Despliegues _preview_ en Vercel           | Bloqueo CSRF (`403`) si `csrf`/`cors` solo autoriza producción.       | Inyectar dinámicamente `VERCEL_URL`, `VERCEL_BRANCH_URL` y `VERCEL_PROJECT_PRODUCTION_URL` en `payload.config.ts`.                                                                                            |
| Cookie expirada o firma manipulada        | Escalada de privilegios o sesión fantasma en Edge/RSC.                | Política _Fail-Closed_ (`VerifyPortalSessionToken` $\rightarrow$ `null`, `ResolveCmsSessionSnapshot` $\rightarrow$ `UNAUTHENTICATED_VISITOR`) y redirección controlada propagando `X-Floripa-Correlation-ID`. |
| Despliegue conjunto en Vercel Services    | Colisiones de chunks estáticos y fugas de cookies en el mismo origen. | Mantener `apps/floripa-dignidade/vercel.json` y `apps/content-manager-system/vercel.json` como proyectos Vercel separados.                                                                                    |

---

## 4. Brechas Detectadas entre Código y Estándar (Deuda Activa)

1. **`[BRECHA_DETECTADA]` Cookie `__Host-fd_portal_session` sin Cablear en
   `apps/floripa-dignidade`:**
   - `ResolveProfileSessionPolicy`, `SignPortalSessionToken` y `VerifyPortalSessionToken` están
     implementados en `@floripa-dignidade/identity`, pero `apps/floripa-dignidade/src/proxy.ts` y
     `ValidateObservatoryAccess.ts` todavía no leen ni verifican `__Host-fd_portal_session`, y no
     existen endpoints de login/logout ni emisión `Set-Cookie` en el Portal.
2. **`[BRECHA_DETECTADA]` Asimetría de Cabeceras HTTP y Orígenes de Imagen en
   `apps/content-manager-system/next.config.js`:**
   - A diferencia de `apps/floripa-dignidade/next.config.js`,
     `apps/content-manager-system/next.config.js` no configura `poweredByHeader: false`, no aplica
     `headers()` con `GlobalSecurityHeaders.json` sobre `/(.*)`, y autoriza `images.remotePatterns`
     con `hostname: '**'` abierto.
3. **`[BRECHA_DETECTADA]` Exención Amplia de `process.env` en ESLint de Ambas Aplicaciones:**
   - Tanto `apps/floripa-dignidade/eslint.config.mjs` como
     `apps/content-manager-system/eslint.config.mjs` desactivan `no-restricted-syntax`
     (`process.env`) para todo `src/**/*` (no solo en archivos de servidor/configuración),
     permitiendo potencialmente lecturas directas dentro de componentes cliente (`'use client'`).
4. **`[BRECHA_DETECTADA]` Inconsistencias en `VerifyPortalSessionToken.ts`,
   `ResolveProfileSessionPolicy.ts` y `apps/floripa-dignidade/next.config.js`:**
   - `VerifyPortalSessionToken.ts` calcula `sessionMaxAgeInSecondsQuantity` como
     `expiresAt - issuedAt` en lugar del tiempo restante real hasta la expiración
     (`expiresAt - now`).
   - `ResolveProfileSessionPolicy.ts` fija `sameSiteLiteral: 'lax'` sin soporte configurable a
     `'strict'` para acciones sensibles de mutación en el mismo sitio.
   - `apps/floripa-dignidade/next.config.js` incluye `19` paquetes en `transpilePackages` (`6` de
     ellos sin consumo actual en `src/` ni declaración en `apps/floripa-dignidade/package.json`:
     `health-monitor`, `identity`, `resend-provider`, `search-engine`, `shared-design-system`,
     `territorial-engine`).

---

## 5. Protocolo de Verificación Terminal (`pnpm`)

```bash
pnpm exec nx run-many -t lint typecheck --projects=@floripa-dignidade/contracts,@floripa-dignidade/identity,@floripa-dignidade/routing,@floripa-dignidade/content-manager-system,@floripa-dignidade/floripa-dignidade --parallel=1
pnpm format:check
pnpm vercel:build:cms
pnpm vercel:build:portal
```

---

## 6. Mejoras Futuras e Implementación Gradual

1. **Integración End-to-End de `__Host-fd_portal_session` en el Portal (Corto Plazo):**
   - Conectar `VerifyPortalSessionToken` en `apps/floripa-dignidade/src/proxy.ts` (o en guardas de
     servidor de rutas protegidas) y en `ValidateObservatoryAccess.ts`, añadiendo un endpoint de
     cierre de sesión ciudadano que invalide `__Host-fd_portal_session` con `Max-Age=0`.
   - Corregir en `VerifyPortalSessionToken.ts` el cálculo de `sessionMaxAgeInSecondsQuantity`
     restante (`expiresAt - currentEpoch`) y permitir `sameSiteLiteral: 'strict'` opcional en
     `ResolveProfileSessionPolicy.ts`.
2. **Paridad de Endurecimiento HTTP en el CMS (Corto Plazo):**
   - Incorporar `poweredByHeader: false`, inyección de `GlobalSecurityHeaders.json` en `headers()` y
     lista blanca estricta de `images.remotePatterns` dentro de
     `apps/content-manager-system/next.config.js` (siguiendo el modelo de
     `apps/floripa-dignidade/next.config.js`).
3. **Acotación de `process.env` en ESLint de Aplicaciones y Limpieza de `transpilePackages` (Mediano
   Plazo):**
   - Restringir la exención de `no-restricted-syntax` en `apps/*/eslint.config.mjs` hacia
     `src/instrumentation.ts`, `src/app/api/**/*` y archivos de configuración, exigiendo
     `ValidateEnvironmentContract()` en el resto de `src/`, y depurar los paquetes no consumidos en
     `apps/floripa-dignidade/next.config.js` (manteniendo `@floripa-dignidade/identity` cuando se
     cablee la sesión).
4. **Pruebas Espejo de Cookies y Seguridad en `@floripa-dignidade/qa-mirror` (Mediano Plazo):**
   - Incorporar suites en `tests/src/lib/modules/identity/` validando firma/caducidad de tokens
     `fd1.*`, rechazo ante manipulación de firma/claims y conmutación `__Host-fd_portal_session` vs
     `fd_portal_session`.
