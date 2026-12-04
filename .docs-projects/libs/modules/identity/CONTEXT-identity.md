# CONTEXT-identity — Módulo de Identidad, Sesiones HTTPOnly, Credenciales PBKDF2 y RBAC (`libs/modules/identity`)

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
  `__Host-fd_portal_session` RFC 6265bis), ISO/IEC 27001 (PBKDF2-SHA256 y HMAC-SHA256 en tiempo
  constante vía Web Crypto), ISO/IEC 11179, ISO/IEC 25010, LGPD (Lei 13.709/2018).

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Gobernar el control de acceso multi-tenant (RBAC), la emisión y
  verificación isomórfica de tokens de sesión del portal ciudadano (`fd1.*` sobre Web Crypto), la
  resolución segura de dashboards por rol (`ResolveRoleDashboardRoute`), la evaluación de fortaleza
  y hashing/verificación PBKDF2-SHA256 de contraseñas ciudadanas, el control de bloqueos temporales
  por intentos fallidos, el cálculo bayesiano de confianza (`0.1..1.0`) y su sincronización hacia
  Supabase.
- **Lo que SÍ hace:**
  - Resuelve políticas de sesión por rol (`ResolveProfileSessionPolicy`: `31_536_000 s` ciudadanos,
    `604_800 s` organización, `7_200 s` gestión/auditoría; cookie `__Host-fd_portal_session` en
    HTTPS o `fd_portal_session` en HTTP local).
  - Resuelve rutas localizadas de destino post-autenticación según rol institucional con protección
    anti-Open-Redirect (`ResolveRoleDashboardRoute` y `ROLE_DASHBOARD_SUBPATH_BY_ROLE_MAPPING`).
  - Firma (`SignPortalSessionToken`) y verifica (`VerifyPortalSessionToken` +
    `PortalSessionTokenVerificationHelpers`) tokens `fd1.<payload_b64u>.<hmac_b64u>` mediante Web
    Crypto HMAC-SHA256 con política _Fail-Closed_ (`null`) y TTL restante exacto
    (`expiresAt - now`).
  - Evalúa entropía de contraseñas (`EvaluatePasswordStrength`: puntaje `0..4`, mínimo `12`
    caracteres, mayúsculas, minúsculas, números y símbolos bajo `IDENTITY_SECURITY_STANDARDS`).
  - Genera y verifica contraseñas ciudadanas vía Web Crypto PBKDF2-HMAC-SHA256 con sal de `16`
    bytes, `310_000` iteraciones y comparación en tiempo constante
    (`globalThis.crypto.subtle.verify` sobre HMAC-SHA256 en `HashCitizenPassword` y
    `VerifyCitizenPassword`).
  - Evalúa y persiste bloqueos temporales por intentos fallidos (`maxAttempts: 5`,
    `lockTime: 1_800 s` en `EvaluateCitizenLoginLock`, `ManageCitizenLoginAttempts` y
    `TransmitCitizenCredentialAttemptPatch`) hacia `public.citizen_auth_credentials`.
  - Valida jurisdicción multi-tenant y jerarquía RBAC (`ValidateAccessIntegrity`), desafíos
    administrativos (`ValidateInfrastructureAdministrativeAuthority`), cálculo de peso
    (`CalculateIdentityAuthority`), sincronización con `citizen_identities_ledger`
    (`SynchronizeIdentityAuthority`) y anonimización de nombres (`AnonymizeIdentityName`).
- **Lo que NO hace:**
  - No implementa aún el generador PKCE `S256` ni el adaptador OAuth/OIDC (siguientes pasos de
    **Fase 8.1.1 / 8.1.4**).
  - No gestiona la autenticación del CMS Payload (`__Host-fd_cms-token`).
  - No posee carpeta `src/lib/i18n/` ni depende de `node:*` o `@floripa-dignidade/shared-utility`.

---

## 3. Convenciones e Invariantes Obligatorios

1. **Isomorfismo Real (`platform:isomorphic`):** Cero importaciones `node:*` en `src/`; toda
   operación criptográfica (HMAC-SHA256 y PBKDF2-SHA256) utiliza exclusivamente `globalThis.crypto`.
2. **Privacidad LGPD en Telemetría:** Ningún UUID completo, contraseña, hash, sal ni nombre crudo se
   emite en `contextMetadataSnapshot`; los UUIDs se reducen mediante `maskOpaqueUuidLiteral`.
3. **Comparaciones Criptográficas en Tiempo Constante:** Verificación HMAC de sesión, desafíos
   administrativos y digests PBKDF2 ejecutados mediante `globalThis.crypto.subtle.verify`.
4. **Inmutabilidad y Validación `.parse()`:** Constantes (`AUTHORITY_WEIGHT_GROUND_TRUTH`,
   `IDENTITY_SECURITY_STANDARDS`, `ROLE_DASHBOARD_SUBPATH_BY_ROLE_MAPPING`), resultados
   criptográficos y metadatos se sellan con `Object.freeze`.
5. **Clean Paths & Source-First:** `tsconfig.json` y `tsconfig.lib.json` fijan `composite: false`,
   `noEmit: true`, `declaration: false`, `"include": ["src/**/*.ts", "src/**/*.json"]`, cero
   `"references"`, cero `outDir` residual y `tsc --noEmit` en `project.json`.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`29` archivos)

```text
libs/modules/identity/
├── package.json | project.json | README.md | tsconfig.json | tsconfig.lib.json
└── src/
    ├── index.ts                                                     # Master Barrel (v1.3.2) + re-exports @contracts
    └── lib/
        ├── constants/
        │   ├── AuthorityWeightGroundTruth.ts                        # Object.freeze (0.1 base, +0.2 fed, +0.5 legal, 1.0 máx)
        │   └── IdentitySecurityStandards.ts                         # Object.freeze sobre IdentitySecurityStandardsSchema
        └── logic/
            ├── ValidateAccessIntegrity.ts                           # Guard multi-tenant + RBAC (<= 145 líneas)
            ├── SynchronizeIdentityAuthority.ts                      # Orquestador sync -> citizen_identities_ledger (<= 140 líneas)
            └── atomic/
                ├── AnonymizeIdentityName.ts                         # "NOMBRE APELLIDO" -> "NOMBRE A." + correlación
                ├── CalculateIdentityAuthority.ts                    # Orquestador peso bayesiano [0.1..1.0]
                ├── CalculateIdentitySeniorityBonus.ts               # Progresión lineal 0..365d -> 0..0.2 congelada
                ├── EvaluateCitizenLoginLock.ts                      # Evaluación pura bloqueo 1800s y transición tras 5 fallos
                ├── EvaluateIdentityAuthorityHierarchy.ts            # Escala RBAC 0..100 + correlación propagada
                ├── EvaluatePasswordStrength.ts                      # Evaluador puro 0..4 alineado con mínimo 12 chars
                ├── HashCitizenPassword.ts                           # PBKDF2-SHA256 Web Crypto (sal 16B, 310,000 iter)
                ├── ManageCitizenLoginAttempts.ts                    # Orquestador de intentos fallidos y reinicio en PostgREST
                ├── MapIdentityAuthorityBonuses.ts                   # +0.2 federado, +0.5 verificación legal
                ├── MapIdentityAuthorityToPhysicalRecord.ts          # Mapper inmutable (Object.freeze) a snake_case SQL
                ├── PortalSessionCryptoPrimitives.ts                 # Base64URL + Web Crypto HMAC-SHA256
                ├── PortalSessionTokenVerificationHelpers.ts         # Sub-átomos segmentación, HMAC verify y snapshot
                ├── ResolveProfileSessionPolicy.ts                   # Cookie __Host-fd_portal_session + TTL por rol
                ├── ResolveRoleDashboardRoute.ts                     # Mapeo seguro de destino por rol + anti-Open-Redirect
                ├── SignPortalSessionToken.ts                        # Emisor token fd1.<payload>.<hmac>
                ├── TransmitCitizenCredentialAttemptPatch.ts         # PATCH PostgREST -> citizen_auth_credentials (8_000 ms)
                ├── TransmitIdentityAuthorityLedgerPatch.ts          # PATCH PostgREST -> citizen_identities_ledger
                ├── ValidateInfrastructureAdministrativeAuthority.ts  # Desafío HMAC Web Crypto + EMERGENCY_SECURITY_TOKEN
                ├── VerifyCitizenPassword.ts                         # Verificación PBKDF2-SHA256 en tiempo constante (Fail-Closed)
                └── VerifyPortalSessionToken.ts                      # Verificador Fail-Closed de cookie de sesión
```

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** **Ola 5.1 + Fase 8.1.2 + Fase 8.1.3/8.1.4 (`EvaluatePasswordStrength` +
  PBKDF2 Web Crypto + Lockout):**
  - Sesiones `fd1.*` HMAC-SHA256 isomórficas, validación administrativa `EMERGENCY_SECURITY_TOKEN`,
    enmascaramiento LGPD, `ResolveRoleDashboardRoute.ts`, `EvaluatePasswordStrength.ts`,
    `HashCitizenPassword.ts`, `VerifyCitizenPassword.ts`, `EvaluateCitizenLoginLock.ts`,
    `TransmitCitizenCredentialAttemptPatch.ts` y `ManageCitizenLoginAttempts.ts`.
- **`[IMPLEMENTADO]`** Consumo activo en `apps/floripa-dignidade`: `GET`/`POST /api/auth/session`,
  `POST /api/auth/logout`, `POST /api/presence/sync` y `ValidateObservatoryAccess.ts`.
- **`[PROYECTADO]`** Generador PKCE `S256` (`state` + `nonce`) para OAuth/OIDC, Route Handlers
  `/api/auth/{register,login,oauth/*}` y actualización de `IdentityModule.spec.ts` /
  `PasswordStrength.spec.ts` en **Fase 8.1 / 8.5**.

---

## 6. Dependencias y Flujo de Datos

- **Consume (en código real `src/`):**
  - `@floripa-dignidade/contracts`, `@floripa-dignidade/environment-validator`,
    `@floripa-dignidade/exceptions`, `@floripa-dignidade/telemetry`, `zod`, `@swc/helpers`.
- **Persistencia destino:** `public.citizen_identities_ledger` (`database/00_`) y
  `public.citizen_auth_credentials` (`database/04_`).
- **Consumido por:** `libs/modules/interaction-engine`, `libs/modules/messaging-engine`,
  `libs/shared/ui-foundry` (`EvaluatePasswordStrength`) y `apps/floripa-dignidade` (`/api/auth/*`,
  `/api/presence/sync`, `ValidateObservatoryAccess`).

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos en Fase 8.1 (Bloque 1 — Ola A)

- Implementados átomos isomórficos Web Crypto de hashing PBKDF2-SHA256 (`HashCitizenPassword.ts`),
  verificación en tiempo constante (`VerifyCitizenPassword.ts`) y gestión de bloqueo temporal
  (`EvaluateCitizenLoginLock.ts`, `ManageCitizenLoginAttempts.ts`,
  `TransmitCitizenCredentialAttemptPatch.ts`).

### Mejoras Pendientes (Siguientes Pasos de Fase 8.1 y 8.5)

1. **Generador PKCE `S256` y Route Handlers `/api/auth/*`:** Implementar endpoints `register`,
   `login` y `oauth/[provider]/{start,callback}` en `apps/floripa-dignidade` y ampliar cobertura en
   `tests/`.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\modules\identity
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\tests\src\lib\modules\identity\IdentityModule.spec.ts
```
