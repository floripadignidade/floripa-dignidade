# 03. ESTÁNDAR DE NOMENCLATURA ISO/IEC 11179, ATOMICIDAD FUNCIONAL Y CONTRATOS ZOD

**Código:** ADR 0002 / OEDP-V18.1  
**Estado de Verificación:** AUDITADO CONTRA CÓDIGO REAL  
**Ámbito de Aplicación:** Todo el código TypeScript, contratos Zod e internacionalización del
monorepo (`apps/`, `libs/`, `scripts/`, `tests/`)  
**Normas de Referencia:** ISO/IEC 11179 (Metadata Registry & Naming Conventions), ISO/IEC 25010
(Mantenibilidad, Modularidad y Confiabilidad), BCP 47 (RFC 5646), LGPD (Lei 13.709/2018).  
**Última Evidencia Auditada:** `2026-11-21` (`eslint.config.mjs`, `tsconfig.base.json`,
`libs/contracts/` [31 archivos],
`.docs/05-prompts-actualizacion-ia/01_prompt_actualizar_gobernanza_y_calidad.md`)

---

## 1. Propósito Arquitectónico y Alcance

Este estándar fija la gramática técnica obligatoria, los criterios de descomposición funcional
(Principio de Responsabilidad Única — SRP) y las reglas de diseño de contratos estructurales en
tiempo de ejecución con **Zod** para todo el ecosistema **Floripa Dignidade**.

Absorbe y reemplaza definitivamente a los siguientes documentos en cuarentena de
`.docs/99-archivo-legado-para-purga/manifestos-deprecados/`:

- `engineering-nomenclature-manual.md`
- `standard-naming-iso.md`
- `convenciones-codigo-proyecto.md`
- `functional-atomicity.md`
- `zod-soberano.md`

_(Nota de evolución histórica: las referencias legadas presentes en los documentos anteriores a
`core-logger`, `core-ai-audit-brain` o `System Lego` quedan formalmente sustituidas por
`@floripa-dignidade/telemetry` [`EmitTelemetrySignal` / `TraceExecutionTime`],
`@floripa-dignidade/exceptions` [`GlobalBaseException`] y
`@floripa-dignidade/health-analysis-engine`)._

---

## 2. Mapa Real de Implementación (Estado Verificado)

- `[IMPLEMENTADO]` **Reglas Mecánicas de Nomenclatura y Complejidad en `eslint.config.mjs`:**
  - `@typescript-eslint/naming-convention`: interfaces con prefijo `I` en `PascalCase`, `typeLike`
    en `PascalCase`, variables booleanas con verbo (`is|has|should|can|did|will|was`) y sufijo
    `Boolean`, parámetros en `camelCase`.
  - `complexity: ['error', 10]`,
    `max-lines: ['error', { max: 1000, skipBlankLines: true, skipComments: true }]`,
    `@typescript-eslint/no-explicit-any`, `@typescript-eslint/no-floating-promises`, `eqeqeq` y
    `sort-imports`.
- `[IMPLEMENTADO]` **Única Fuente de Verdad de Contratos (`@floripa-dignidade/contracts`, `31`
  archivos):**
  - **Identidad y Sesiones (`src/lib/identity/`):** `UserAccessRole.schema.ts` (`6` roles RBAC en
    `IDENTITY_ACCESS_ROLES_COLLECTION`), `IdentityIdentifiers.schema.ts` (`4` Branded Types),
    `IdentityDocument.schema.ts` (`CitizenCpfSchema` y `EnterpriseCnpjSchema` con Módulo 11 de la
    Receita Federal), `IdentityProfile.schema.ts` (`IdentityTrustLevelEnum`,
    `ContactPointMetadataSchema`, `TerritorialAddressSnapshotSchema`),
    `ProfileSessionPolicy.schema.ts` (TTLs de `31_536_000`s, `604_800`s y `7_200`s,
    `PortalSessionClaimsSchema`, `PortalSessionSnapshotSchema`), `IdentityOperations.schema.ts`,
    `IdentityAuthorityAudit.schema.ts`, `IdentitySecurityStandards.schema.ts`,
    `IdentitySeniority.schema.ts`, `IdentityPhysicalRecord.schema.ts`,
    `AccessIntegrityRequest.schema.ts`, `AnonymizeIdentityName.schema.ts`,
    `ValidateAdministrativeAuthority.schema.ts` e `i18n/`.
  - **Finanzas Públicas (`src/lib/financial/`):** `PublicExpenditure.schema.ts`.
  - **Internacionalización BCP 47 (`src/lib/internationalization/`):**
    `LocaleRegistryContract.schema.ts`, `LocalesRegistryIntegrity.schema.ts` (validación
    `superRefine` al importar), `ActiveLocalesCatalog.ts` (`3` activos),
    `PlannedRegionalVariantsCatalog.ts` (`12`), `PlannedGlobalLocalesCatalog.ts` (`12`) y
    `SupportedLocales.schema.ts`.
- `[IMPLEMENTADO]` **Encapsulamiento por Barril (`libs/contracts/src/index.ts`):** Exportaciones
  nominales explícitas (sin `export *`) segregadas por dominio (`MANAGEMENT & IDENTITY`,
  `FINANCIAL & MUNICIPAL DATA`, `INTERNATIONALIZATION`).
- `[PARCIAL]` **Adopción Uniforme de Límites SRP y Purga Léxica:** `eslint.config.mjs` mantiene
  `max-lines: 1000` (superior al objetivo arquitectónico `<= 150` / `<= 300`), y coexisten símbolos
  heredados en `libs/contracts/` y módulos consumidores pendientes de saneamiento gradual.

---

## 3. Reglas de Inviolabilidad, Contratos y Límites Modulares

### 3.1. Nomenclatura Técnica ISO/IEC 11179 (`[Objeto][Propiedad][Representación]`)

1. **Cero Abreviaturas en Identificadores:** Queda prohibido abreviar identificadores de variables,
   funciones, esquemas o archivos (`req`, `res`, `err`, `btn`, `msg`, `qty`, `ctx`, `nav`, `auth`,
   `intl`, `src`). Se admiten únicamente siglas técnicas estandarizadas de la industria (`API`,
   `URL`, `UUID`, `HTTP`, `HTML`, `SEO`, `UI`, `SQL`, `IBGE`, `CPF`, `CNPJ`, `BCP47`, `RBAC`,
   `LGPD`, `SRE`, `TLS`, `HMAC`).
2. **Purga Semántica de Metáforas Informales:** En todo código nuevo o refactorizado se prohíben las
   metáforas informales, aplicándose obligatoriamente el reemplazo industrial:

| Término Prohibido | Término Técnico Obligatorio        | Ámbito de Aplicación                              |
| :---------------- | :--------------------------------- | :------------------------------------------------ |
| `Sovereign`       | `Core` / `Primary` / `Enterprise`  | Identidad, infraestructura, almacenamiento, datos |
| `Zenith`          | `Reference` / `Standard`           | Arquitectura, configuraciones, estándares         |
| `Bunker`          | `Module` / `Library` / `Component` | Workspaces `libs/` y encapsulamiento lógico       |
| `Aduana`          | `Validator` / `Guard` / `Contract` | Validaciones de frontera con Zod                  |
| `Lego`            | `Modular` / `Atomic`               | Arquitectura de componentes y átomos              |
| `Neural Sentinel` | `HealthMonitor` / `AnalysisEngine` | Observabilidad e inferencia cognitiva             |
| `Blood Flow`      | `EventStream` / `DataFlow`         | Flujos de telemetría y datos                      |
| `Swarm`           | `Orchestrated` / `Concurrent`      | Ejecución coordinada de procesos                  |
| `God Tier`        | `Global` / `Root`                  | Jerarquía arquitectónica                          |
| `Handshake`       | `Verification` / `Synchronization` | Protocolos criptográficos y webhooks              |

3. **Sufijos y Prefijos por Categoría Sintáctica:**
   - **Interfaces (`interface`):** Prefijo `I` + `PascalCase` (`IIdentityProfile`,
     `IPublicExpenditure`).
   - **Tipos (`type`):** `PascalCase`, preferentemente con prefijo `T` en tipos unión/nominales
     nuevos (`TIdentityAccessRole`, `TSupportedLocale`).
   - **Booleanos:** Prefijo verbal (`is`, `has`, `should`, `can`, `did`, `will`, `was`) + sufijo
     `Boolean` (`isEnabledBoolean`, `hasGivenPrivacyConsentBoolean`).
   - **Magnitudes y Unidades:** `*Quantity` (conteos), `*Numeric` (valores/ratios),
     `*InMillisecondsQuantity` / `*InSecondsQuantity` (tiempos), `*InBytesQuantity` (tamaños).
   - **Cadenas, Snapshots, Colecciones y Mapas:** `*Literal`, `*Snapshot`, `*Collection`,
     `*Mapping`, `*ISO` (timestamps ISO 8601).
   - **Archivos y Directorios:**
     - Aparatos lógicos exportados y componentes React: `PascalCase` (`ValidateAccessIntegrity.ts`,
       `FeatureActionCard.tsx`).
     - Hooks React: `camelCase` con prefijo `use` (`useNewsletterSubscription.ts`).
     - Contratos Zod: `*.schema.ts` o `*.i18n.schema.ts`.
     - Workspaces y carpetas de categoría: `kebab-case` (`libs/modules/reputation-engine`).
     - Constantes globales inmutables: `UPPER_SNAKE_CASE`.

### 3.2. Atomicidad Funcional (Principio de Responsabilidad Única)

1. **Un Archivo = Una Responsabilidad Exportada:** Cada aparato de lógica exporta una única función
   pública cohesiva (orquestador o átomo puro). Cuando un archivo supera las `150` líneas (o mezcla
   validación, I/O, mapeo y emisión telemétrica) debe descomponerse en sub-átomos puros bajo
   `atomic/` o `atoms/`.
2. **Umbrales de Complejidad y Tamaño:**
   - **Complejidad ciclomática:** objetivo `<= 5` por función (límite duro ESLint: `10`).
   - **Extensión de archivo:** objetivo `<= 150` líneas, máximo operativo recomendado `<= 300`
     (límite duro ESLint actual: `1000`).
3. **Anatomía Estándar de un Aparato de Dominio:**
   - `schemas/<Aparato>.schema.ts`: contrato Zod inmutable de entrada/salida.
   - `<Aparato>.ts`: función pura u orquestador con validación `.safeParse()`, telemetría
     `EmitTelemetrySignal` + `TraceExecutionTime` y manejo tipado `GlobalBaseException` /
     `ReportForensicException`.
   - `i18n/<bcp47>/<namespace>.json` + `i18n/schemas/<Namespace>.i18n.schema.ts`: obligatorio para
     todo literal visible por humanos o mensaje localizado.

### 3.3. Reglas de Construcción de Contratos Zod y SSOT (`libs/contracts/`)

1. **Nodo Hoja Puro (`scope:contracts`, `type:schema`):** Prohibido importar lógica de negocio,
   telemetría, excepciones, `process.env` o UI dentro de `libs/contracts/`. Su única dependencia
   permitida es `zod`.
2. **Cinco Reglas de Oro de Contratos Zod:**
   - **Inmutabilidad:** Todo objeto compuesto termina en `.readonly()` y todo catálogo constante usa
     `Object.freeze(...)` con `as const`.
   - **Tipado Nominal (_Branded Types_):** Todo identificador crítico, código de locale y documento
     fiscal emplea `.brand<'...'>()` (`IdentityIdentifierSchema`, `OrganizationIdentifierSchema`,
     `SupportedLocaleSchema`, etc.) para evitar mezcla de primitivos `string`.
   - **Documentación Semántica:** Cada campo y esquema raíz incluye `.describe('...')`.
   - **Transformación Proactiva y Validación Segura:** Normalizar entradas en la frontera
     (`.trim()`, `.toLowerCase()` / `.toUpperCase()`). Usar `.safeParse()` sobre entradas
     externas/usuario lanzando `ValidationException` ante fallo, evitando `.parse()` sin contención
     en flujos HTTP/UI.
   - **Códigos Semánticos, Cero Textos de UI:** Los mensajes de error en esquemas de dominio usan
     códigos constantes en `UPPER_SNAKE_CASE` (`CPF_INVALID_DIGITS`, `ERROR_CONSENT_REQUIRED`) que
     resuelven contra diccionarios i18n.
3. **Exportación Nominal Explícita:** El barril `libs/contracts/src/index.ts` declara exportaciones
   explícitas por símbolo y tipo (`export { ... }`, `export type { ... }`) sin `export *`,
   garantizando compatibilidad con `verbatimModuleSyntax: true` y evitando colisiones `TS2308`.

---

## 4. Brechas Detectadas entre Código y Estándar (Deuda Activa)

1. **`[BRECHA_DETECTADA]` Dependencia Implícita de `zod` en `libs/contracts/package.json`:**
   - `libs/contracts/package.json` solo declara metadatos básicos y `exports`, omitiendo
     `"dependencies": { "zod": "^3.25.76" }` pese a que todos sus esquemas importan `zod`.
2. **`[BRECHA_DETECTADA]` Deuda Nominal y Duplicación Interna en `libs/contracts/`:**
   - `PublicExpenditure.schema.ts` conserva `.brand<'SovereignTaxIdentifier'>()`
     `[DEUDA_NOMENCLATURA_PARA_PURGA]` y redefine su propio `TerritorialTechnicalIdentifierSchema`
     (sin `.min(3)` ni exportación en `src/index.ts`) en vez de importar el de
     `IdentityIdentifiers.schema.ts`.
   - `IdentityAuthorityAudit.schema.ts` utiliza `.brand<'UserIdentifier'>()` en lugar de
     `IdentityIdentifierSchema`.
   - `IdentityAccessRole.schema.ts` duplica íntegramente `IDENTITY_ACCESS_ROLES_COLLECTION` y
     `IdentityAccessRoleSchema` definidos en `UserAccessRole.schema.ts`, en lugar de actuar como
     puente de re-exportación (como ya hace `UserIdentity.schema.ts`).
   - `libs/contracts/README.md` y comentarios TSDoc en `libs/contracts/` conservan `Zenith`,
     `Búnker`, `Aduana` y `Sovereign` `[DEUDA_NOMENCLATURA_PARA_PURGA]`.
3. **`[BRECHA_DETECTADA]` Desfase de Clave de Rol en `libs/contracts/src/lib/identity/i18n/`:**
   - `IdentityLinguistic.schema.ts` y `{pt-BR,es-ES,en-US}.json` utilizan la clave
     `INFRASTRUCTURE_CORE_AUDITOR`, mientras el enum oficial en `UserAccessRole.schema.ts` (y
     `database/00_`, `03_`) es `INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR`.
4. **`[BRECHA_DETECTADA]` Directorios Vacíos y Permisividad en ESLint:**
   - Persisten las carpetas vacías `libs/contracts/src/lib/pmf/` y `libs/contracts/src/lib/social/`.
   - `eslint.config.mjs` mantiene `max-lines: 1000` en lugar de `300`, y carece de verificación
     automática que impida introducir nuevos identificadores con metáforas heredadas.

---

## 5. Protocolo de Verificación Terminal (`pnpm`)

```bash
pnpm exec nx run-many -t lint typecheck --projects=@floripa-dignidade/contracts --parallel=1
pnpm audit:workspace
pnpm weaver:build
pnpm format:check
pnpm test:unit
```

---

## 6. Mejoras Futuras e Implementación Gradual

1. **Saneamiento Directo de `libs/contracts` (Corto Plazo):**
   - Declarar `"zod": "^3.25.76"` en `libs/contracts/package.json`.
   - Convertir `IdentityAccessRole.schema.ts` en puente de re-exportación desde
     `UserAccessRole.schema.ts`.
   - Añadir/migrar `INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR` en
     `libs/contracts/src/lib/identity/i18n/` y reutilizar `TerritorialTechnicalIdentifierSchema`
     desde `IdentityIdentifiers.schema.ts` dentro de `PublicExpenditure.schema.ts`.
2. **Migración Controlada de Marcas Nominales Heredadas (Mediano Plazo):**
   - Migrar `.brand<'SovereignTaxIdentifier'>()` $\rightarrow$ `'ProviderTaxIdentifier'` y
     `.brand<'UserIdentifier'>()` $\rightarrow$ `IdentityIdentifierSchema`, verificando impacto en
     `data-ingestion-engine`, `identity` y Observatorio, y depurar `libs/contracts/README.md`.
3. **Resolución de `pmf/` y `social/` Vacíos (Mediano Plazo):**
   - Incorporar aquí los esquemas compartidos de ADR 0034 (`NewsArticleSummarySchema`,
     `MunicipalSecretariatSummarySchema`) y contratos `social-media`, o retirar las subcarpetas si
     no se utilizan.
4. **Endurecimiento Escalonado de `max-lines` en `eslint.config.mjs` (Largo Plazo):**
   - Introducir advertencia en `300` líneas (objetivo `150` en átomos puros) y reducir
     progresivamente el límite duro desde `1000` hacia `300` conforme avancen las olas de
     atomización.

---
