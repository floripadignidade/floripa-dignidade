# 03. INTEGRACIÓN OIDC LOGIN ÚNICO `gov.br` Y PROGRESIÓN DE CONFIANZA CIUDADANA

**Código:** FD-EST-INST-03 / OEDP-V18.1  
**Estado de Verificación:** AUDITADO CONTRA CÓDIGO REAL (`[PROYECTADO]` en OIDC `gov.br` ·
`[IMPLEMENTADO]` en primitivas de sesión HMAC y modelo de confianza base)  
**Ámbito de Aplicación:** `@floripa-dignidade/contracts` (`IdentityProfile.schema.ts`,
`ProfileSessionPolicy.schema.ts`, `IdentityOperations.schema.ts`), `@floripa-dignidade/identity`
(`SignPortalSessionToken.ts`, `VerifyPortalSessionToken.ts`, `ResolveProfileSessionPolicy.ts`,
`CalculateIdentityAuthority.ts`), `@floripa-dignidade/environment-validator`,
`apps/floripa-dignidade` (`ValidateObservatoryAccess.ts`, futuros `/api/auth/*`) y
`database/00_migration_master_schema.sql`  
**Normas de Referencia:** OAuth 2.0 / OpenID Connect (OIDC Core 1.0 + PKCE RFC 7636), RFC 6265bis
(Cookies `__Host-`), Roteiro de Integração Login Único `gov.br`, Lei Federal 13.709/2018 (LGPD),
ISO/IEC 27001 / 27701, ISO/IEC 11179, ISO/IEC 25010.  
**Última Evidencia Auditada:** `2026-11-22`
(`libs/contracts/src/lib/identity/schemas/{IdentityProfile,ProfileSessionPolicy,IdentityOperations}.schema.ts`,
`database/00_migration_master_schema.sql`,
`libs/modules/identity/src/lib/logic/atomic/{ResolveProfileSessionPolicy,SignPortalSessionToken,VerifyPortalSessionToken,CalculateIdentityAuthority}.ts`,
`apps/floripa-dignidade/src/app/[locale]/observatorio/gastos-publicos/logic/ValidateObservatoryAccess.ts`)

---

## 1. Propósito Arquitectónico y Alcance

Este estándar define la hoja de ruta técnica e institucional para integrar el proveedor oficial de
identidad del Gobierno Federal de Brasil (**Login Único `gov.br`** vía OAuth 2.0 / OpenID Connect)
en el **Portal Ciudadano** (`apps/floripa-dignidade`).

El objetivo es validar criptográficamente la identidad civil (`CPF`) y el nivel oficial de
confiabilidad (_Bronze_, _Prata_ u _Ouro_) de los ciudadanos y representantes institucionales,
emitiendo sesiones `HttpOnly` aisladas mediante `@floripa-dignidade/identity` sin almacenar tokens
OIDC ni PII sensible en el navegador.

### 1.1. Recursos Oficiales y Análisis Administrativo/Financiero (`[PROYECTADO]`)

- **Manual oficial:**
  [Roteiro de Integração Login Único `gov.br`](https://manual-roteiro-integracao-login-unico.servicos.gov.br/)
- **Ejemplos de referencia:**
  [servicosgovbr/login-unico-exemplos](https://github.com/servicosgovbr/login-unico-exemplos)
- **Portal de servicios institucionales:**
  [gov.br/empresas-e-negocios](https://www.gov.br/empresas-e-negocios/pt-br)
- **Requisito habilitante:** Constitución jurídica como OSC y posesión de **Certificado Digital
  e-CNPJ A1** para solicitar alta de aplicación productiva ante el Ministerio de Gestión e
  Innovación.
- **Costos operativos estimados:**
  - Uso de la API `gov.br`: gratuito para instituciones sin fines de lucro que acrediten interés
    público/social.
  - Renovación anual del Certificado Digital `e-CNPJ` A1: `~R$ 250,00/año`.
  - Cómputo de verificación en aplicación: sin costo adicional (primitivas Web Crypto ejecutables en
    Vercel Edge / Node.js).

---

## 2. Mapa Real de Implementación (Estado Verificado)

- `[IMPLEMENTADO]` **Taxonomía de Confianza `gov.br` (`IdentityProfile.schema.ts`):**
  - `IdentityTrustLevelEnum` define `'ANONYMOUS'`, `'BRONZE'` (declarativo), `'SILVER'` (_Prata_ —
    bancos/biometría CNH) y `'GOLD'` (_Ouro_ — biometría TSE/certificado e-CPF), junto con
    `civilIdentificationDocumentLiteral` (`11..14` dígitos), `identityTrustWeightScoreNumeric`
    (`0.1..1.0`) y `ContactPointMetadataSchema` (consentimiento LGPD).
- `[IMPLEMENTADO]` **Motor de Ponderación de Autoridad (`CalculateIdentityAuthority.ts`):**
  - Calcula `authorityCoefficientNumeric` en `[0.1, 1.0]` con base `0.1` + bonificaciones por
    origen/verificación legal (`isIdentityLegallyVerifiedBoolean`) + antigüedad
    (`CalculateIdentitySeniorityBonus`).
- `[IMPLEMENTADO]` **Emisión, Política y Verificación Isomórfica de Sesiones
  (`libs/modules/identity` + `ProfileSessionPolicy.schema.ts`):**
  - `ResolveProfileSessionPolicy` asigna `31_536_000 s` (`1` año, cookie persistente) para
    `IDENTITY_REGISTERED` / `IDENTITY_ANONYMOUS`, `604_800 s` (`7` días) para `ORGANIZATION_*` y
    `7_200 s` (`2` horas, no persistente) para perfiles globales/auditores.
  - `SignPortalSessionToken` y `VerifyPortalSessionToken` firman y verifican tokens
    `fd1.<payload>.<hmac>` en tiempo constante mediante Web Crypto (`crypto.subtle`) para cookie
    `__Host-fd_portal_session` (`fd_portal_session` en HTTP local), sin incluir PII en
    `PortalSessionClaimsSchema`.
- `[IMPLEMENTADO]` **Persistencia Base de Identidades (`database/00_migration_master_schema.sql`):**
  - `public.citizen_identities_ledger` provisionada con `citizen_id` UUID PK, `trust_weight_score`
    (`[0.1..1.0]`), `is_verified_human`, `assigned_authority_role`, `full_legal_name_literal`,
    `email_address_literal`, RLS _Fail-Closed_ y trigger `trg_citizen_identity_update_timestamp`.
- `[PROYECTADO]` **Flujo OIDC `gov.br` y Cableado en el Portal:**
  - No existen todavía el proveedor `'GOV_BR_OIDC'` en `SocialIdentityProviderSchema`, las variables
    OIDC en `@floripa-dignidade/environment-validator`, los Route Handlers
    `/api/auth/govbr/{login,callback}` ni la lectura de `__Host-fd_portal_session` dentro de
    `apps/floripa-dignidade` (`ValidateObservatoryAccess.ts` mantiene bypass fijo).

---

## 3. Reglas de Inviolabilidad, Contratos y Límites Modulares

1. **Seguridad OIDC Obligatoria (RFC 7636 / RFC 6265bis):**
   - El intercambio de autorización hacia `gov.br` empleará **Authorization Code Flow con PKCE
     (`S256`)**, parámetros `state` y `nonce` aleatorios ligados a cookie temporal `HttpOnly`, y
     validación estricta de firma JWKS del `id_token` antes de crear sesión interna.
   - La sesión resultante se emitirá exclusivamente mediante `SignPortalSessionToken` en cookie
     `__Host-fd_portal_session` (`HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, sin `Domain`).
2. **Mapeo Oficial de Confiabilidad (`gov.br` $\rightarrow$ `IdentityTrustLevelEnum`):**

| Nivel `gov.br` (`confiabilidade`) | Valor `IdentityTrustLevelEnum` | Efecto en Autoridad / Acceso                                                                                                         |
| :-------------------------------- | :----------------------------- | :----------------------------------------------------------------------------------------------------------------------------------- |
| Sin cuenta / Visitante            | `'ANONYMOUS'`                  | Navegación pública y peso base (`0.1`).                                                                                              |
| `Bronze`                          | `'BRONZE'`                     | Cuenta `IDENTITY_REGISTERED` básica; `isIdentityLegallyVerifiedBoolean: false`.                                                      |
| `Prata`                           | `'SILVER'`                     | Identidad verificada (`isIdentityLegallyVerifiedBoolean: true`); habilita denuncias con respaldo reforzado y participación validada. |
| `Ouro`                            | `'GOLD'`                       | Máxima certidumbre civil (`isIdentityLegallyVerifiedBoolean: true`); habilita flujos institucionales y firma/representación de OSC.  |

3. **Privacidad LGPD en Tokens y Telemetría:**
   - Prohibido incluir `cpf`, `email` o nombre civil completo dentro de la cookie
     `__Host-fd_portal_session` (`PortalSessionClaimsSchema`) o en `EmitTelemetrySignal`. Los claims
     contienen únicamente `sessionIdentifier`, `identityIdentifier` opaco,
     `assignedAuthorityRoleLiteral`, `anonymizedPublicNameLiteral` y `trustWeightScoreNumeric`.
   - El `cpf` devuelto por `gov.br` se valida con `CitizenCpfSchema` (Módulo 11) y se persiste solo
     en forma protegida/hasheada en servidor, nunca expuesto al cliente.
4. **Fronteras Modulares (`eslint.config.mjs`):**
   - El cliente OIDC/JWKS y el adaptador de identidad residirán en `@floripa-dignidade/identity`
     (`scope:modules`) consumiendo contratos de `@floripa-dignidade/contracts` (`scope:contracts`),
     mientras los Route Handlers `/api/auth/*` y `ValidateObservatoryAccess.ts` pertenecerán a
     `apps/floripa-dignidade` (`scope:app`).

---

## 4. Brechas Detectadas entre Código y Estándar (Deuda Activa)

1. **`[BRECHA_DETECTADA]` Bypass RBAC Activo en `ValidateObservatoryAccess.ts`:**
   - `apps/floripa-dignidade/src/app/[locale]/observatorio/gastos-publicos/logic/ValidateObservatoryAccess.ts`
     mantiene
     `activeAuthorityRoleLiteral = IDENTITY_ACCESS_ROLES_COLLECTION.INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR`
     en duro (`TODO: En Fase 8`), sin leer la cookie `__Host-fd_portal_session` ni invocar
     `VerifyPortalSessionToken`. Además utiliza aserciones `as ModuleIdentifier` /
     `as OperationCode` en lugar de `.parse(...)`.
2. **`[BRECHA_DETECTADA]` Cálculo de Expiración Restante en `VerifyPortalSessionToken.ts` y Ausencia
   de `trustLevelLiteral` en Sesión:**
   - `VerifyPortalSessionToken.ts` (`187` líneas) asigna
     `sessionMaxAgeInSecondsQuantity = expiresAtEpochSecondsNumeric - issuedAtEpochSecondsNumeric`
     (el TTL total de emisión) en lugar del tiempo restante real
     (`expiresAtEpochSecondsNumeric - currentEpochSecondsNumeric`).
   - `PortalSessionClaimsSchema` y `PortalSessionSnapshotSchema` (`ProfileSessionPolicy.schema.ts`)
     no transportan todavía `trustLevelLiteral` (`IdentityTrustLevelEnum`), impidiendo que el Portal
     distinga `BRONZE` vs `SILVER`/`GOLD` desde la cookie verificada.
3. **`[BRECHA_DETECTADA]` Catálogo de Proveedores, Esquema SQL y Privacidad en
   `CalculateIdentityAuthority.ts`:**
   - `SocialIdentityProviderSchema` (`IdentityOperations.schema.ts`) no contempla `'GOV_BR_OIDC'`, y
     `CalculateIdentityAuthority.ts` (`187` líneas) no pondera diferencias entre `BRONZE`, `SILVER`
     y `GOLD`.
   - `database/00_migration_master_schema.sql` (`citizen_identities_ledger`) no cuenta aún con
     columna `trust_level_literal` ni con enlace de hash `cpf` / `govbr_sub` para conciliación
     federada.
   - `CalculateIdentityAuthority.ts` registra `identityIdentifier` sin truncar en
     `contextMetadataSnapshot` y emite reporte doble (`EmitTelemetrySignal` `CRITICAL` +
     `ReportForensicException`) en su bloque `catch`; `SignPortalSessionToken.ts` (`210` líneas) e
     `IdentityProfile.schema.ts` (`156` líneas) superan `150` líneas.

---

## 5. Protocolo de Verificación Terminal (`pnpm`)

```bash
pnpm exec nx run-many -t lint typecheck --projects=@floripa-dignidade/contracts,@floripa-dignidade/identity,@floripa-dignidade/floripa-dignidade --parallel=1
pnpm format:check
pnpm test:unit
```

---

## 6. Mejoras Futuras e Implementación Gradual

1. **Preparación de Contratos y Corrección de Sesión Local (Corto Plazo — Pre-`gov.br`):**
   - Corregir en `VerifyPortalSessionToken.ts` el cálculo de `remainingSecondsQuantity` usando
     `currentEpochSecondsNumeric`, añadir `trustLevelLiteral?: TIdentityTrustLevel` en
     `PortalSessionClaimsSchema` / `PortalSessionSnapshotSchema` y reemplazar las aserciones `as`
     por `.parse(...)` en `ValidateObservatoryAccess.ts`.
   - Conectar `ValidateObservatoryAccess.ts` (y rutas restringidas) con la lectura de
     `__Host-fd_portal_session` vía `VerifyPortalSessionToken` una vez definidos los flujos públicos
     vs. restringidos del Observatorio.
2. **Extensión de Entorno, Contrato `GOV_BR_OIDC` y Migración `04_` (Mediano Plazo — Tras Obtener
   `e-CNPJ`):**
   - Incorporar `'GOV_BR_OIDC'` en `SocialIdentityProviderSchema` y añadir `GOV_BR_CLIENT_ID`,
     `GOV_BR_CLIENT_SECRET`, `GOV_BR_OIDC_ISSUER_URL` y `GOV_BR_REDIRECT_URI` como opcionales en
     `@floripa-dignidade/environment-validator`.
   - Añadir `trust_level_literal` e índice hash único de identidad federada en
     `citizen_identities_ledger` mediante migración aditiva `database/04_*.sql`.
3. **Endpoints OIDC Edge (`login`, `callback`, `logout`) y Ponderación por Sello (Largo Plazo):**
   - Implementar `/api/auth/govbr/login` (PKCE + `state`/`nonce` en cookie `HttpOnly`),
     `/api/auth/govbr/callback` (verificación JWKS + consulta de confiabilidad `Prata`/`Ouro` +
     emisión de `__Host-fd_portal_session` vía `SignPortalSessionToken`) y `/api/auth/logout`
     (`Max-Age=0`), integrando el resultado en `CalculateIdentityAuthority.ts`.
