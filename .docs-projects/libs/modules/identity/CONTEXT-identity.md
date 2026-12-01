# CONTEXT-identity — Módulo de Identidad, Sesiones HTTPOnly y Autoridad RBAC (`libs/modules/identity`)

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
  `__Host-fd_portal_session` RFC 6265bis), ISO/IEC 27001 (HMAC-SHA256 en tiempo constante vía Web
  Crypto), ISO/IEC 11179, ISO/IEC 25010, LGPD (Lei 13.709/2018).

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Gobernar el control de acceso multi-tenant (RBAC), la emisión y
  verificación isomórfica de tokens de sesión del portal ciudadano (`fd1.*` sobre Web Crypto), el
  cálculo del coeficiente bayesiano de confianza (`0.1..1.0`), su sincronización hacia
  `public.citizen_identities_ledger`, la anonimización de nombres legales y la verificación
  criptográfica isomórfica de desafíos administrativos de infraestructura.
- **Lo que SÍ hace:**
  - Resuelve políticas de sesión por rol (`ResolveProfileSessionPolicy`: `31_536_000 s` ciudadanos,
    `604_800 s` organización, `7_200 s` gestión/auditoría; cookie `__Host-fd_portal_session` en
    HTTPS o `fd_portal_session` en HTTP local).
  - Firma (`SignPortalSessionToken`) y verifica (`VerifyPortalSessionToken` +
    `PortalSessionTokenVerificationHelpers`) tokens `fd1.<payload_b64u>.<hmac_b64u>` mediante Web
    Crypto HMAC-SHA256 con política _Fail-Closed_ (`null`) y TTL restante exacto
    (`expiresAt - now`).
  - Valida jurisdicción multi-tenant y jerarquía RBAC (`ValidateAccessIntegrity` propagando
    `correlationIdentifier` a `EvaluateIdentityAuthorityHierarchy`, escala `0..100` con bypass
    global para `INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR` y `PLATFORM_GLOBAL_MANAGER`).
  - Verifica tokens administrativos de emergencia (`EMERGENCY_SECURITY_TOKEN`) mediante Web Crypto
    `globalThis.crypto.subtle.sign` + `subtle.verify` en tiempo constante sin acoplar `node:crypto`
    (`ValidateInfrastructureAdministrativeAuthority`).
  - Calcula peso de autoridad en `[0.1, 1.0]` (`CalculateIdentityAuthority`) y sincroniza vía
    `PATCH` PostgREST hacia `public.citizen_identities_ledger` (`SynchronizeIdentityAuthority`
    $\rightarrow$ `MapIdentityAuthorityToPhysicalRecord` congelado $\rightarrow$
    `TransmitIdentityAuthorityLedgerPatch` con `encodeURIComponent` y `X-Floripa-Correlation-ID`).
  - Enmascara UUIDs en telemetría (`xxxxxxxx...xxxx`, LGPD) y anonimiza nombres legales
    (`AnonymizeIdentityName` con `ResolveCorrelationIdentifier`).
- **Lo que NO hace:**
  - No implementa flujos OIDC `gov.br` ni el cableado HTTP en `ValidateObservatoryAccess.ts`
    (diferidos a **Ola 6.1** / Fase 5 para no bloquear el acceso público al Observatorio antes de
    contar con login ciudadano).
  - No gestiona la autenticación del CMS Payload (`__Host-fd_cms-token`).
  - No posee carpeta `src/lib/i18n/` ni depende de `@floripa-dignidade/shared-utility`.

---

## 3. Convenciones e Invariantes Obligatorios

1. **Isomorfismo Real (`platform:isomorphic`):** Cero importaciones `node:*` en `src/`; toda
   operación criptográfica utiliza `globalThis.crypto.subtle`.
2. **Privacidad LGPD en Telemetría:** Ningún UUID completo ni nombre legal crudo se emite en
   `contextMetadataSnapshot`; los UUIDs se reducen mediante `maskOpaqueUuidLiteral`.
3. **Correlación y Reporte Forense Único:** Todos los orquestadores y átomos aceptan/propagan
   `correlationIdentifier` vía `ResolveCorrelationIdentifier` y evitan re-reportar excepciones ya
   normalizadas.
4. **Inmutabilidad y Validación .parse():** Constantes (`AUTHORITY_WEIGHT_GROUND_TRUTH`,
   `IDENTITY_SECURITY_STANDARDS`), mappers (`MapIdentityAuthorityToPhysicalRecord`) y metadatos de
   telemetría se sellan con `Object.freeze`; cero casteos `as ModuleIdentifier` /
   `as OperationCode`.
5. **Clean Paths & Source-First:** `tsconfig.json` y `tsconfig.lib.json` fijan `composite: false`,
   `noEmit: true`, `declaration: false`, `"include": ["src/**/*.ts", "src/**/*.json"]`, cero
   `"references"`, cero `outDir` residual y `tsc --noEmit` en `project.json`.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`23` archivos tras retiro de `MapAuthorityToLedgerRecord.ts` y adición de helper)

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
                ├── PortalSessionCryptoPrimitives.ts                 # Base64URL + Web Crypto HMAC-SHA256
                ├── PortalSessionTokenVerificationHelpers.ts         # Sub-átomos segmentación, HMAC verify y snapshot
                ├── ResolveProfileSessionPolicy.ts                   # Cookie __Host-fd_portal_session + TTL por rol
                ├── SignPortalSessionToken.ts                        # Emisor token fd1.<payload>.<hmac> (<= 150 líneas)
                ├── VerifyPortalSessionToken.ts                      # Verificador Fail-Closed (<= 115 líneas)
                ├── ValidateInfrastructureAdministrativeAuthority.ts  # Desafío HMAC Web Crypto + EMERGENCY_SECURITY_TOKEN (<= 150)
                ├── EvaluateIdentityAuthorityHierarchy.ts            # Escala RBAC 0..100 + correlación propagada
                ├── CalculateIdentityAuthority.ts                    # Orquestador peso bayesiano [0.1..1.0] (<= 145 líneas)
                ├── CalculateIdentitySeniorityBonus.ts               # Progresión lineal 0..365d -> 0..0.2 congelada
                ├── MapIdentityAuthorityBonuses.ts                   # +0.2 federado, +0.5 verificación legal
                ├── AnonymizeIdentityName.ts                         # "NOMBRE APELLIDO" -> "NOMBRE A." + correlación
                ├── MapIdentityAuthorityToPhysicalRecord.ts          # Mapper inmutable (Object.freeze) a snake_case SQL
                └── TransmitIdentityAuthorityLedgerPatch.ts          # PATCH PostgREST encodeURIComponent + X-Floripa-Correlation-ID
```

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** **Ola 5.1 (`@floripa-dignidade/identity`) completada:**
  - `package.json` (`1.3.2`, declarado `@floripa-dignidade/contracts`), `project.json` (`--noEmit`),
    `tsconfig.json` / `tsconfig.lib.json` (_Source-First_ puro sin comentarios ni `"references"` ni
    `"outDir"`) y `README.md` (`OEDP-V18.1`).
  - `ValidateInfrastructureAdministrativeAuthority.ts` migrado a Web Crypto isomórfico (sin
    `node:crypto`) y `EMERGENCY_SECURITY_TOKEN`.
  - `SynchronizeIdentityAuthority.ts`, `CalculateIdentityAuthority.ts` y
    `ValidateAccessIntegrity.ts` corregidos en enmascaramiento LGPD de UUID, propagación de
    correlación, `.parse()` y reporte único.
  - Eliminado `MapAuthorityToLedgerRecord.ts`, atomizados `SignPortalSessionToken.ts` y
    `VerifyPortalSessionToken.ts` (`<= 150` líneas), y creada suite espejo
    `tests/src/lib/modules/identity/IdentityModule.spec.ts`.
- **`[PROYECTADO]`** Integración en `apps/floripa-dignidade` (`ValidateObservatoryAccess` +
  `/api/auth/govbr/*`) en **Ola 6.1** / Fase 5.

---

## 6. Dependencias y Flujo de Datos

- **Consume (en código real `src/`):**
  - `@floripa-dignidade/contracts`, `@floripa-dignidade/environment-validator`,
    `@floripa-dignidade/exceptions`, `@floripa-dignidade/telemetry`, `zod`, `@swc/helpers`.
- **Persistencia destino:** `public.citizen_identities_ledger`
  (`database/00_migration_master_schema.sql`).
- **Consumido por:** `libs/modules/interaction-engine`, `libs/modules/messaging-engine`, y
  proyectado para `apps/floripa-dignidade`.

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos en Ola 5.1

- **Dependencia omitida `@floripa-dignidade/contracts` y versión (`1.3.0` $\rightarrow$ `1.3.2`).**
- **Acoplamiento `node:crypto` y `SOVEREIGN_EMERGENCY_TOKEN` en
  `ValidateInfrastructureAdministrativeAuthority.ts`:** Migrado a Web Crypto API +
  `EMERGENCY_SECURITY_TOKEN`.
- **Bug LGPD `'CITIZEN_NAME'` sobre UUID y exposición completa en telemetría:** Corregido con
  `maskOpaqueUuidLiteral` y desacoplado de `@floripa-dignidade/shared-utility`.
- **Código muerto `MapAuthorityToLedgerRecord.ts`, ruptura de correlación, casteos `as`, `> 150`
  líneas, `README.md` y falta de pruebas espejo:** Resueltos al `100%`.

### Mejoras Pendientes (Olas Posteriores)

1. **Cableado de sesión en `apps/floripa-dignidade` (`Ola 6.1` / Fase 5):**
   - Conectar `ValidateObservatoryAccess.ts` y endpoints `/api/auth/*` cuando exista emisión activa
     de `__Host-fd_portal_session`.
2. **Declaración de dependencia en `tests/package.json` (`Ola 6.3`):**
   - Añadir `"@floripa-dignidade/identity": "workspace:*"` en `devDependencies` de
     `tests/package.json` junto con el cierre consolidado de `qa-mirror`.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\modules\identity
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\tests\src\lib\modules\identity\IdentityModule.spec.ts
```
