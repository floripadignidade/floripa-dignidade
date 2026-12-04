# Actualización Incremental: Contratos Opcionales OAuth 2.0 / OIDC (`libs/core/environment-validator`)

**Fecha:** `2026-12-02 21:51` (`America/Sao_Paulo`)  
**Alcance:** `EnvironmentTokens.schema.ts`, `Environment.schema.ts`, `src/index.ts` y `.env.example`

---

## Resumen de Cambios Aplicados

1. **Tokens OAuth/OIDC (`EnvironmentTokens.schema.ts`):** Añadidos `OAuthClientIdentifierSchema`,
   `OAuthClientSecretSchema`, `OidcIssuerUniformResourceLocatorSchema` y
   `OAuthRedirectUniformResourceLocatorSchema`.
2. **Variables opcionales (`Environment.schema.ts` + `src/index.ts` + `.env.example`):**
   Incorporadas `GOOGLE_OAUTH_CLIENT_*`, `APPLE_OAUTH_CLIENT_*`, `FACEBOOK_OAUTH_APP_*`,
   `GOV_BR_CLIENT_*`, `GOV_BR_OIDC_ISSUER_URL` y `GOV_BR_REDIRECT_URI` sin afectar despliegues ni
   `instrumentation.ts` cuando no estén configuradas.

`````

#### `.docs-projects/libs/modules/identity/CONTEXT-identity.md`

````markdown
# CONTEXT-identity — Módulo de Identidad, Sesiones HTTPOnly, Credenciales PBKDF2 y PKCE (`libs/modules/identity`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `libs/modules/identity`
- **Archivo conceptual:** `.docs-projects/libs/modules/identity/CONTEXT-identity.md`
- **Paquete:** `@floripa-dignidade/identity` (`v1.3.2` sincronizada en `package.json` y
  `MODULE_IDENTITY_VERSION`, `private: true`, `type: "module"`, `sideEffects: false`,
  `exports: { ".": { "types": "./src/index.ts", "import": "./src/index.ts", "default": "./src/index.ts" } }`)
- **Tags Nx:** `scope:modules`, `type:logic`, `platform:isomorphic`
- **Verificación (`pnpm`):**
  - `pnpm exec nx run-many -t lint typecheck build --projects=@floripa-dignidade/identity --parallel=1`
  - `pnpm test:unit` (suite espejo en `tests/src/lib/modules/identity/IdentityModule.spec.ts`)
  - `pnpm audit:workspace`
- **Estándares aplicables:** OEDP-V18.1 (Source-First / Clean Paths), ADR 0031 / ADR 0032 (Cookies
  `__Host-fd_portal_session` RFC 6265bis), RFC 7636 (PKCE S256), ISO/IEC 27001, ISO/IEC 11179,
  ISO/IEC 25010, LGPD (Lei 13.709/2018).

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Gobernar el control de acceso multi-tenant (RBAC), la emisión y
  verificación isomórfica de tokens de sesión (`fd1.*`) y de estado OAuth (`fdo1.*`) sobre Web
  Crypto, la generación PKCE `S256`, el mapeo de confiabilidad `gov.br`, la resolución segura de
  dashboards por rol, la evaluación/hashing/verificación PBKDF2-SHA256 de contraseñas, el control de
  bloqueos temporales y la sincronización hacia Supabase.
- **Lo que SÍ hace:**
  - Sesiones `fd1.*` (`SignPortalSessionToken`, `VerifyPortalSessionToken`,
    `ResolveProfileSessionPolicy`), rutas por rol (`ResolveRoleDashboardRoute`), evaluación y
    hashing PBKDF2-SHA256 (`EvaluatePasswordStrength`, `HashCitizenPassword`,
    `VerifyCitizenPassword`), bloqueo temporal (`EvaluateCitizenLoginLock`,
    `ManageCitizenLoginAttempts`, `TransmitCitizenCredentialAttemptPatch`), desafíos PKCE `S256`
    (`GenerateOAuthPkceChallenge`), cookies temporales firmadas de estado OAuth
    (`OAuthStateCookieToken`: `SignOAuthStateToken`, `VerifyOAuthStateToken`, `__Host-fd_oauth_state`
    TTL `600 s`) y mapeo oficial de confiabilidad `gov.br` (`MapGovBrTrustLevel`: `Bronze -> 0.3`,
    `Silver/Prata -> 0.7`, `Gold/Ouro -> 1.0`).
- **Lo que NO hace:**
  - No realiza llamadas HTTP a proveedores externos OAuth (delegado a los Route Handlers de
    `apps/floripa-dignidade/src/app/api/auth/oauth/`).

---

## 3. Convenciones e Invariantes Obligatorios

1. **Isomorfismo Real (`platform:isomorphic`):** Cero importaciones `node:*` en `src/`.
2. **Privacidad LGPD en Telemetría:** Cero contraseñas, hashes, sales, verifiers ni UUIDs completos.
3. **Comparaciones Criptográficas en Tiempo Constante:** `globalThis.crypto.subtle.verify`.
4. **Inmutabilidad y Validación `.parse()`.**
5. **Clean Paths & Source-First.**

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`32` archivos)

```text
libs/modules/identity/
├── package.json | project.json | README.md | tsconfig.json | tsconfig.lib.json
└── src/
    ├── index.ts                                                     # Master Barrel (v1.3.2)
    └── lib/
        ├── constants/{AuthorityWeightGroundTruth, IdentitySecurityStandards}.ts
        └── logic/
            ├── {ValidateAccessIntegrity, SynchronizeIdentityAuthority}.ts
            └── atomic/
                ├── {AnonymizeIdentityName, CalculateIdentityAuthority, CalculateIdentitySeniorityBonus}.ts
                ├── {EvaluateCitizenLoginLock, EvaluateIdentityAuthorityHierarchy, EvaluatePasswordStrength}.ts
                ├── {GenerateOAuthPkceChallenge, HashCitizenPassword, ManageCitizenLoginAttempts, MapGovBrTrustLevel}.ts
                ├── {MapIdentityAuthorityBonuses, MapIdentityAuthorityToPhysicalRecord, OAuthStateCookieToken}.ts
                ├── {PortalSessionCryptoPrimitives, PortalSessionTokenVerificationHelpers}.ts
                ├── {ResolveProfileSessionPolicy, ResolveRoleDashboardRoute, SignPortalSessionToken}.ts
                ├── {TransmitCitizenCredentialAttemptPatch, TransmitIdentityAuthorityLedgerPatch}.ts
                └── {ValidateInfrastructureAdministrativeAuthority, VerifyCitizenPassword, VerifyPortalSessionToken}.ts
`````

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** Ola 5.1 + Fase 8.1 completa en dominio (`ResolveRoleDashboardRoute`,
  `EvaluatePasswordStrength`, `HashCitizenPassword`, `VerifyCitizenPassword`,
  `EvaluateCitizenLoginLock`, `ManageCitizenLoginAttempts`, `GenerateOAuthPkceChallenge`,
  `MapGovBrTrustLevel`, `OAuthStateCookieToken`).
- **`[PROYECTADO]`** Ampliación de pruebas espejo en `tests/` (**Fase 8.5**).

---

## 6. Dependencias y Flujo de Datos

- **Consume:** `@floripa-dignidade/contracts`, `@floripa-dignidade/environment-validator`,
  `@floripa-dignidade/exceptions`, `@floripa-dignidade/telemetry`, `zod`, `@swc/helpers`.
- **Consumido por:** `apps/floripa-dignidade` (`/api/auth/*`, `/api/presence/sync`,
  `ValidateObservatoryAccess`), `libs/shared/ui-foundry` (`EvaluatePasswordStrength`),
  `interaction-engine`, `messaging-engine`.

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

- Cobertura espejo pendiente para los nuevos átomos PBKDF2, bloqueo temporal y PKCE en **Fase 8.5**.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\modules\identity
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\tests\src\lib\modules\identity\IdentityModule.spec.ts
```
