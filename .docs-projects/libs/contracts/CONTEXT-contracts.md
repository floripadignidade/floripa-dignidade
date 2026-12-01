# CONTEXT-contracts — Contratos Globales SSOT (`libs/contracts`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `libs/contracts`
- **Archivo conceptual:** `.docs-projects/libs/contracts/CONTEXT-contracts.md`
- **Paquete:** `@floripa-dignidade/contracts` (`v1.0.0`, `private: true`, `type: "module"`,
  `sideEffects: false`, `exports: { ".": "./src/index.ts" }`)
- **Tags Nx:** `scope:contracts`, `type:schema`, `platform:isomorphic`
- **Dependencias declaradas:** `zod` (`^3.25.76`)
- **Verificación (`pnpm`):**
  - `pnpm exec nx typecheck @floripa-dignidade/contracts`
    (`tsc -p libs/contracts/tsconfig.json --noEmit`)
  - `pnpm exec nx lint @floripa-dignidade/contracts` (`@nx/eslint:lint`)
  - `pnpm audit:workspace` · `pnpm weaver:build`
- **Estándares aplicables:** OEDP-V18.1 (Source-First / Clean Paths), ISO/IEC 11179, ISO/IEC 25010,
  ISO/IEC 27001, BCP 47 (RFC 5646 / ADR 0030), RFC 6265bis (ADR 0031 / ADR 0032), LGPD (Lei
  13.709/2018).

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Actuar como **Única Fuente de Verdad (SSOT)** estructural del monorepo
  para tipos nominales (_Branded Types_), esquemas Zod inmutables, jerarquía RBAC, políticas de
  sesión por perfil, validación fiscal brasileña (CPF/CNPJ Módulo 11) y catálogo maestro de
  internacionalización BCP 47.
- **Lo que SÍ hace:**
  - Define, valida en runtime (Zod) y tipa estáticamente (`verbatimModuleSyntax: true`) los
    contratos transversales de Identidad/Sesiones, Finanzas Públicas e Internacionalización.
  - Ejecuta autocomprobación de integridad referencial sobre el catálogo BCP 47 al cargar
    `SupportedLocales.schema.ts`.
  - Expone todos los símbolos públicos mediante exportaciones nominales explícitas agrupadas por
    dominio en `src/index.ts`.
- **Lo que NO hace:**
  - No ejecuta lógica de negocio, llamadas de red, acceso a disco ni lectura de entorno
    (`process.env`).
  - No importa otros workspaces `@floripa-dignidade/*`, SDKs Node.js ni librerías de UI (`zod` es su
    única dependencia permitida).

---

## 3. Convenciones e Invariantes Obligatorios

1. **Nodo hoja puro (`scope:contracts`, `type:schema`):** Ningún archivo dentro de `libs/contracts/`
   puede importar otro paquete del workspace ni dependencias distintas de `zod`.
2. **Inmutabilidad estructural:** Todo esquema compuesto finaliza en `.readonly()` y los catálogos
   exportados utilizan `Object.freeze(...)` junto con `as const`.
3. **Tipado nominal (_Branded Types_):** Los identificadores críticos (`IdentityIdentifier`,
   `OrganizationIdentifier`, `TerritorialTechnicalIdentifier`, `DeviceFingerprintIdentifier`,
   `PublicExpenditureIdentifier`, `ProviderTaxIdentifier`, `SupportedLocale`, `CatalogedLocale`)
   emplean `.brand<...>()` para impedir intercambio accidental de `string` planos.
4. **Doctrina Source-First y Clean Paths:** `tsconfig.json` extiende `../../tsconfig.base.json` con
   `noEmit: true`, cero `baseUrl`, cero `paths` locales y cero extensiones `.ts`/`.js` en imports
   relativos; `src/index.ts` evita `export *` para prevenir colisiones `TS2308`.
5. **Paridad estricta con DB (`database/`):** Los `6` roles de `IDENTITY_ACCESS_ROLES_COLLECTION`
   coinciden `1:1` con el `CHECK` de `public.citizen_identities_ledger` (`database/00_`) y el enum
   `enum_citizen_users_assigned_authority_role_literal` (`database/03_`).

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico

```text
libs/contracts/
├── package.json | project.json | README.md | tsconfig.json
└── src/
    ├── index.ts                                              # Master Barrel (exportaciones nominales ordenadas por dominio)
    └── lib/
        ├── financial/
        │   └── PublicExpenditure.schema.ts                   # Contrato de gasto público municipal (PMF / E-PUBLICA)
        ├── identity/
        │   ├── IdentityAccessRole.schema.ts                  # Puente nominal hacia UserAccessRole.schema.ts
        │   ├── UserAccessRole.schema.ts                      # SSOT único de los 6 roles RBAC + alias
        │   ├── UserIdentity.schema.ts                        # Puente simétrico UserIdentity <-> IdentityProfile
        │   ├── i18n/
        │   │   ├── IdentityLinguistic.schema.ts              # Contrato Zod de diccionario de identidad (paridad RBAC)
        │   │   └── {pt-BR,es-ES,en-US}.json                  # Silos planos con paridad de 6 roles SSOT
        │   └── schemas/
        │       ├── AccessIntegrityRequest.schema.ts          # Solicitud de autorización multi-tenant
        │       ├── AnonymizeIdentityName.schema.ts           # Purificación UpperCase + fallback anónimo
        │       ├── IdentityAuthorityAudit.schema.ts          # SocialIdentityProviderSchema + entrada/salida bayesiana
        │       ├── IdentityDocument.schema.ts                # CitizenCpfSchema / EnterpriseCnpjSchema (Módulo 11)
        │       ├── IdentityIdentifiers.schema.ts             # 4 Branded Types de identidad/territorio/dispositivo
        │       ├── IdentityOperations.schema.ts              # Re-export acíclico de SocialIdentityProviderSchema, evaluación jerárquica y sync
        │       ├── IdentityPhysicalRecord.schema.ts          # Contrato snake_case de parche para citizen_identities_ledger
        │       ├── IdentityProfile.schema.ts                 # Perfil multidimensional (gov.br trust, contacto LGPD, IBGE)
        │       ├── IdentitySecurityStandards.schema.ts       # Política de credenciales, sesiones, bloqueo y MFA
        │       ├── IdentitySeniority.schema.ts               # Bono de antigüedad [0.0..0.2]
        │       ├── ProfileSessionPolicy.schema.ts            # TTL por perfil (1a/7d/2h) + PortalSessionClaims/Snapshot
        │       └── ValidateAdministrativeAuthority.schema.ts # Desafío de token administrativo (>= 32 chars)
        ├── internationalization/
        │   ├── LocaleRegistryContract.schema.ts              # Contrato de entrada BCP 47 + direcciones ltr/rtl
        │   ├── ActiveLocalesCatalog.ts                       # 3 idiomas activos (pt-BR default, es-ES, en-US)
        │   ├── PlannedRegionalVariantsCatalog.ts             # 12 variantes regionales catalogadas (inactivas)
        │   ├── PlannedGlobalLocalesCatalog.ts                # 12 idiomas globales/humanitarios (incl. ar-SA rtl)
        │   ├── LocalesRegistryIntegrity.schema.ts            # Validación superRefine (unicidad, 1 default, fallbacks)
        │   └── SupportedLocales.schema.ts                    # Registro congelado, enums branded y colecciones SSOT
        ├── pmf/                                              # Carpeta vacía (placeholder)
        └── social/                                           # Carpeta vacía (placeholder)
```

### 4.2. Ficha Funcional por Dominio y Aparato

#### A. Dominio Identidad, Autoridad y Sesiones (`src/lib/identity/`)

- **Roles RBAC (`UserAccessRole.schema.ts` + puente `IdentityAccessRole.schema.ts`):**
  - Exporta `IDENTITY_ACCESS_ROLES_COLLECTION` (y alias `USER_ACCESS_ROLES_COLLECTION`) con `6`
    roles: `INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR`, `PLATFORM_GLOBAL_MANAGER`,
    `ORGANIZATION_ADMINISTRATOR`, `ORGANIZATION_OPERATOR`, `IDENTITY_REGISTERED`,
    `IDENTITY_ANONYMOUS`.
  - Deriva `IdentityAccessRoleSchema` (`UserAccessRoleSchema`) y tipos `TIdentityAccessRole` /
    `UserAccessRole`.
- **Identificadores Nominales (`schemas/IdentityIdentifiers.schema.ts`):**
  - `IdentityIdentifierSchema` (UUID), `OrganizationIdentifierSchema` (UUID multi-tenant),
    `TerritorialTechnicalIdentifierSchema` (`min(3)`, códigos IBGE) y
    `DeviceFingerprintIdentifierSchema` (`min(32)`).
- **Documentos Fiscales (`schemas/IdentityDocument.schema.ts`):**
  - `CitizenCpfSchema` (11 dígitos) y `EnterpriseCnpjSchema` (14 dígitos) con rechazo de secuencias
    repetidas y función pura exportada `validateModulo11CheckDigitAction`.
- **Perfil Multidimensional (`schemas/IdentityProfile.schema.ts` + puente
  `UserIdentity.schema.ts`):**
  - `IdentityTrustLevelEnum` (`ANONYMOUS`, `BRONZE`, `SILVER`, `GOLD`), `ContactPointMetadataSchema`
    (email normalizado + consentimiento LGPD), `TerritorialAddressSnapshotSchema` (CEP 8 dígitos +
    IDs IBGE + vía UpperCase) y `IdentityProfileSchema` (alias `UserIdentitySchema` exportado en
    `UserIdentity.schema.ts` y re-exportado en `src/index.ts`, `156` líneas).
- **Política de Sesiones (`schemas/ProfileSessionPolicy.schema.ts`):**
  - TTLs por perfil: `31_536_000`s (1 año, persistente, ciudadanos), `604_800`s (7 días,
    persistente, organización) y `7_200`s (2 horas, cookie de sesión, `PLATFORM_GLOBAL_MANAGER` e
    `INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR`).
  - Valida cobertura total y estricta de los `6` roles vía `ProfileSessionPolicyRegistrySchema`
    (`z.object({...}).strict().readonly()`) sobre `PROFILE_SESSION_POLICY_BY_ROLE_MAPPING` y define
    `PortalSessionClaimsSchema` (libre de PII) y `PortalSessionSnapshotSchema`.
- **Contratos Operacionales y Auditoría (`schemas/*`):**
  - `AccessIntegrityRequestSchema`, `AnonymizeIdentityNameSchema`,
    `IdentityAuthorityAudit.schema.ts` (`SocialIdentityProviderSchema`,
    `IdentityAuthorityAuditSchema` con `IdentityIdentifierSchema`, `IdentityAuthorityResultSchema`),
    `IdentitySeniorityResultSchema`, `IdentityOperations.schema.ts`
    (`EvaluateIdentityAuthoritySchema` `{ activeRoleLiteral, requiredRoleLiteral }`,
    `SynchronizeIdentityAuthoritySchema`
    `{ identityIdentifier, organizationIdentifier, authorityResultSnapshot, correlationIdentifier }`
    re-exportando `SocialIdentityProviderSchema`), `IdentityPhysicalRecordSchema` (parche
    `snake_case` de 4 columnas), `IdentitySecurityStandardsSchema` y
    `ValidateAdministrativeAuthoritySchema` (`min(32)`).
- **Silo Lingüístico (`i18n/`):** `IdentityLinguisticDictionarySchema` + `pt-BR.json`, `es-ES.json`,
  `en-US.json` (4 dominios, paridad mutua de claves sincronizada con los `6` roles RBAC reales).

#### B. Dominio Finanzas Públicas (`src/lib/financial/PublicExpenditure.schema.ts`)

- **Propósito:** Modelar registros de gasto público municipal (PMF / `E-PUBLICA`) mediante
  `PublicExpenditureSchema` (`expenditureIdentifier`, `managementUnitTechnicalCode`,
  `governmentTechnicalReferenceLiteral`, `targetTerritoryIdentifier` reutilizando
  `TerritorialTechnicalIdentifierSchema` desde `IdentityIdentifiers.schema.ts`,
  `totalExecutedAmountNumeric`, `ProviderMetadataSchema` con `ProviderTaxIdentifierSchema`
  `.brand<'ProviderTaxIdentifier'>()`, `FunctionalCategorySchema`, `serviceDescriptionLiteral`,
  `ExpenditureAuditMetadataSchema`).
- **Alcance:** Diferente de `public.project_financial_ledger` (`database/02_`), que registra
  presupuestos mensuales por proyecto/organización.

#### C. Dominio Internacionalización BCP 47 (`src/lib/internationalization/`)

- **Propósito:** Soportar escalabilidad a `N` idiomas sin listas hardcodeadas en librerías ni apps
  (`ADR 0030`).
- **Aparatos:** `LocaleRegistryContract.schema.ts` (`LocaleRegistryEntrySchema`,
  `LocaleTextDirectionSchema`) + 3 catálogos (`3` activos en `ActiveLocalesCatalog.ts`, `12`
  regionales en `PlannedRegionalVariantsCatalog.ts`, `12` globales/humanitarios en
  `PlannedGlobalLocalesCatalog.ts`, total `27` entradas) -> validados al importar por
  `LocalesRegistryCollectionSchema` (`superRefine` de unicidad, 1 default activo y referencias de
  fallback) -> `SupportedLocales.schema.ts` expone `SupportedLocaleSchema`, `CatalogedLocaleSchema`,
  `DEFAULT_LOCALE_IDENTIFIER`, `ACTIVE_LOCALES_ENTRIES_COLLECTION`,
  `SUPPORTED_LOCALE_CODES_COLLECTION` y `CATALOGED_LOCALE_CODES_COLLECTION`.

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** Declaración explícita de `"zod": "^3.25.76"`, `"sideEffects": false` y bloque
  `"nx"` en `libs/contracts/package.json`.
- **`[IMPLEMENTADO]`** Cobertura completa y estricta en `ProfileSessionPolicyRegistrySchema`
  (`TS2322` resuelto sin `Partial<Record<...>>`).
- **`[IMPLEMENTADO]`** Unificación de `IdentityAccessRole.schema.ts` como puente nominal hacia
  `UserAccessRole.schema.ts` (con TSDoc saneado ISO/IEC 11179 y paridad 1:1 con `database/00_` y
  `database/03_`).
- **`[IMPLEMENTADO]`** Paridad RBAC en `identity/i18n/` (`INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR`) y
  TSDoc saneado en `IdentityLinguistic.schema.ts`.
- **`[IMPLEMENTADO]`** Unificación de `TerritorialTechnicalIdentifierSchema` y migración de
  `ProviderTaxIdentifierSchema` (`.brand<'ProviderTaxIdentifier'>()`) en
  `PublicExpenditure.schema.ts`.
- **`[IMPLEMENTADO]`** Unificación de `IdentityIdentifierSchema`, consolidación acíclica de
  `SocialIdentityProviderSchema` (`sort-imports` alineado) y reconciliación contractual de
  `EvaluateIdentityAuthoritySchema` y `SynchronizeIdentityAuthoritySchema` en
  `IdentityOperations.schema.ts` con `libs/modules/identity`.
- **`[IMPLEMENTADO]`** Exportación efectiva de `validateModulo11CheckDigitAction` en
  `IdentityDocument.schema.ts` y corrección integral de `src/index.ts` (`UserIdentitySchema` /
  `IUserIdentity` desde `UserIdentity.schema.ts` y Dominio 3 saneado).
- **`[IMPLEMENTADO]`** Validación fiscal CPF/CNPJ Módulo 11, perfil ciudadano multidimensional,
  política de TTL de sesiones `HttpOnly` y claims libres de PII.
- **`[IMPLEMENTADO]`** Registro BCP 47 (`27` idiomas catalogados, `3` activos) con autocomprobación
  de integridad y exportación nominal explícita en `src/index.ts`.
- **`[PARCIAL]`** Formato `LEGACY_FLAT_FILE` en `identity/i18n/` (reservado para migración global a
  `FOLDER_PER_LOCALE`).
- **`[PROYECTADO]`** Contratos editoriales compartidos de `ADR 0034` (`NewsArticleSummarySchema`,
  `MunicipalSecretariatSummarySchema`) y definición de uso o retiro de `src/lib/pmf/` y
  `src/lib/social/`.

---

## 6. Dependencias y Flujo de Datos

- **Consume:** Únicamente `zod` (`^3.25.76`, declarado explícitamente en
  `libs/contracts/package.json`).
- **Consumido por:** `apps/floripa-dignidade`, `apps/content-manager-system`,
  `libs/core/{exceptions,routing}`, `libs/shared/state-store`,
  `libs/engines/{health-monitor,health-analysis,data-ingestion-engine,financial-ingestion-engine,impact-analytics-engine,search-engine,context-snapshot-engine}`,
  `libs/modules/{identity,interaction-engine,messaging-engine,newsletter,reputation-engine,territorial-engine}`
  y `libs/tools`.

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos en Plan "Reloj Suizo" (Ola 1 + Nivelación de Build)

- **Dependencia implícita de `zod` y metadatos en `libs/contracts/package.json`:** Declarados
  `"zod": "^3.25.76"`, `"sideEffects": false`, descripción técnica y `"nx"` alineado con
  `project.json`.
- **Error `TS2322` en `ProfileSessionPolicy.schema.ts` (`z.record` -> `Partial<Record>`):**
  Sustituido por `z.object({...}).strict().readonly()` validando cobertura estricta de los `6` roles
  RBAC en tiempo de carga y compilación.
- **Duplicación y léxico heredado entre `IdentityAccessRole.schema.ts` y
  `UserAccessRole.schema.ts`:** `IdentityAccessRole.schema.ts` convertido en puente nominal hacia
  `UserAccessRole.schema.ts`, y saneados los comentarios de `UserAccessRole.schema.ts`.
- **Desajuste de clave RBAC en `src/lib/identity/i18n/`:** Migrada `INFRASTRUCTURE_CORE_AUDITOR`
  $\rightarrow$ `INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR` en `IdentityLinguistic.schema.ts` y
  `{pt-BR,es-ES,en-US}.json`, purgando metáforas en comentarios TSDoc.
- **Duplicación territorial y brand legado en `PublicExpenditure.schema.ts`:** Reutilizado
  `TerritorialTechnicalIdentifierSchema` desde `IdentityIdentifiers.schema.ts` (heredando
  `.min(3)`), migrado `.brand<'ProviderTaxIdentifier'>()`, añadidos `.describe()` semánticos y
  purgados comentarios heredados.
- **Brand legado `UserIdentifier`, duplicación `SocialIdentityProviderSchema` y deriva en
  `IdentityOperations.schema.ts`:** Unificado `identityIdentifier` hacia `IdentityIdentifierSchema`,
  ordenado `sort-imports` y reconciliados `EvaluateIdentityAuthoritySchema` /
  `SynchronizeIdentityAuthoritySchema` contra `libs/modules/identity`.
- **Fallo ESM `SyntaxError` / `TS2305` en `libs/contracts/src/index.ts` (Dominio 3):** Retiradas las
  exportaciones inexistentes `LocaleRegistryContractSchema`, `type ILocaleRegistryContract` y
  `type ILocalesRegistryCollection`.
- **Error `TS2459` en `IdentityDocument.schema.ts`:** Exportado `validateModulo11CheckDigitAction`.
- **Errores `TS2305` / `SyntaxError` ESM en `src/index.ts` (`UserIdentitySchema` /
  `IUserIdentity`):** Reubicada la re-exportación desde
  `./lib/identity/schemas/IdentityProfile.schema` hacia `./lib/identity/UserIdentity.schema`.

### Desalineamientos Vivos Pendientes

1. **Formato `LEGACY_FLAT_FILE` en `src/lib/identity/i18n/`:**
   - _Hallazgo:_ `identity/i18n/` usa formato plano legado en lugar de
     `i18n/<bcp47>/<namespace>.json` (`ADR 0030`).
   - _Propuesta gradual:_ Migrar a `FOLDER_PER_LOCALE` coordinadamente durante el ciclo de
     nivelación lingüística de módulos.
2. **Carpetas vacías de reserva (`pmf/`, `social/`):**
   - _Hallazgo:_ `src/lib/pmf/` y `src/lib/social/` no tienen archivos en disco.
   - _Propuesta gradual:_ Poblar con los contratos editoriales de `ADR 0034` y redes sociales, o
     retirarlas si se centralizan bajo otra ruta.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

Para auditar o intervenir este paquete desde `_granular-snapshoots/targets-list.txt`
(`pnpm run granular`):

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\contracts
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\.docs\00-gobernanza-y-calidad\03_estandar_nomenclatura_iso_atomicidad_y_contratos_zod.md
```
