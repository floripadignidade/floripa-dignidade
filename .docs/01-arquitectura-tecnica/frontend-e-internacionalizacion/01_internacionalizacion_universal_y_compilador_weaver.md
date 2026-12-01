# 01. INTERNACIONALIZACIÓN UNIVERSAL BCP 47 Y COMPILADOR LINGÜÍSTICO WEAVER

**Código:** ADR 0030 / OEDP-V18.1  
**Estado de Verificación:** AUDITADO CONTRA CÓDIGO REAL  
**Ámbito de Aplicación:** `@floripa-dignidade/contracts` (`src/lib/internationalization/`),
`@floripa-dignidade/tools` (`src/lib/i18n-builder/`), `@floripa-dignidade/scripts`
(`run-weaver.ts`), `@floripa-dignidade/routing`, `apps/floripa-dignidade` (`[locale]/*` y
`src/app/i18n/dictionaries/`), silos `i18n/` en `libs/*` y
`reports/internationalization-audit-report.json`  
**Normas de Referencia:** BCP 47 (RFC 5646), ISO 639-1 / ISO 639-2, ISO 3166-1, UN M.49, ISO 15924,
ISO/IEC 11179 (Nomenclatura Técnica), ISO/IEC 25010 (Mantenibilidad, Portabilidad y Confiabilidad),
W3C WCAG 2.2.  
**Última Evidencia Auditada:** `2026-11-22` (`libs/contracts/src/lib/internationalization/*` [6
archivos], `libs/tools/src/lib/i18n-builder/*` [18], `scripts/src/run-weaver.ts`,
`reports/internationalization-audit-report.json`,
`apps/floripa-dignidade/src/app/i18n/dictionaries/{pt-BR,es-ES,en-US}.json` [3],
`apps/floripa-dignidade/src/app/[locale]/{layout,page}.tsx`,
`apps/floripa-dignidade/src/app/[locale]/logic/*`,
`apps/floripa-dignidade/src/app/[locale]/{denuncia,prensa}/i18n/*` [8])

---

## 1. Propósito Arquitectónico y Alcance

Este estándar gobierna la arquitectura multilingüe descentralizada del ecosistema **Floripa
Dignidade**, la **Única Fuente de Verdad (SSOT)** de idiomas BCP 47 en
`@floripa-dignidade/contracts`, el motor compilador **Weaver**
(`InternationalizationDictionaryBuilder`), las reglas de paridad estructural en tiempo de
compilación y la cascada resiliente en tiempo de ejecución para **N idiomas** sin bloqueos de ruta
(`404`) ni conflictos de fusión en Git.

### 1.1. Absorción Documental (Cuarentena)

Este documento absorbe y reemplaza definitivamente a los siguientes manifiestos de
`.docs/99-archivo-legado-para-purga/manifestos-deprecados/`:

- `internationalization-i18n.md` (ADR 0030): Consolida la topología `i18n/<bcp47>/<namespace>.json`,
  el catálogo SSOT en `@floripa-dignidade/contracts` y la cascada resiliente de `5` niveles,
  corrigiendo el formato real de salida del diccionario compilado (claves planas de módulo en raíz y
  reparación de bloques Markdown previos).
- `internationalization-weaver-engine.md`: Consolida la arquitectura, rendimiento, verificación
  `W_OK`, auditoría de paridad y hoja de ruta evolutiva del compilador `i18n-builder`, alineada
  contra los `18` archivos reales de código.

---

## 2. Mapa Real de Implementación (Estado Verificado)

### 2.1. Catálogo SSOT BCP 47 (`@floripa-dignidade/contracts`)

- `[IMPLEMENTADO]` **Esquemas y Auditoría Preventiva
  (`libs/contracts/src/lib/internationalization/`):**
  - `LocaleRegistryContract.schema.ts`: Define `LocaleTextDirectionSchema` (`'ltr' | 'rtl'`) y
    `LocaleRegistryEntrySchema` (`.readonly()`, validando BCP 47, ISO 639, ISO 3166-1 / UN M.49 /
    ISO 15924, `nativeLabelLiteral`, `isEnabledBoolean`, `isDefaultBoolean`,
    `fallbackLocaleIdentifier`).
  - `LocalesRegistryIntegrity.schema.ts`: Valida con `.superRefine()` al importar el módulo la
    unicidad insensible a mayúsculas de códigos, existencia de al menos `1` idioma habilitado,
    exactamente `1` idioma por defecto activo y validez referencial de `fallbackLocaleIdentifier`.
  - `SupportedLocales.schema.ts`: Congela `SUPPORTED_LOCALES_REGISTRY` con **`27` entradas** (`3`
    activas en `ActiveLocalesCatalog.ts`: `pt-BR` por defecto, `es-ES`, `en-US`; `12` variantes
    regionales en `PlannedRegionalVariantsCatalog.ts`; `12` globales/humanitarias en
    `PlannedGlobalLocalesCatalog.ts`, incluyendo `ar-SA` `rtl` y scripts `zh-Hans-CN`,
    `zh-Hant-TW`). Exporta dinámicamente `SupportedLocaleSchema`, `CatalogedLocaleSchema`,
    `ACTIVE_LOCALES_ENTRIES_COLLECTION`, `DEFAULT_LOCALE_IDENTIFIER` y
    `SUPPORTED_LOCALE_CODES_COLLECTION`.

### 2.2. Motor Compilador Weaver (`@floripa-dignidade/tools` + `@floripa-dignidade/scripts`)

- `[IMPLEMENTADO]` **Pipeline de Consolidación (`libs/tools/src/lib/i18n-builder/`, `18` archivos +
  `scripts/src/run-weaver.ts`):**
  - `WeaverConfiguration.ts` + `ResolveWorkspaceRootDirectory.ts`: Deriva `SOURCE_LOCALE_IDENTIFIER`
    (`pt-BR`) y `SUPPORTED_LOCALES_COLLECTION` dinámicamente desde `@floripa-dignidade/contracts`;
    escanea `libs/` y `apps/` excluyendo `apps/floripa-dignidade/src/app/i18n`, `dictionaries/`,
    `schemas/`, `node_modules`, `dist`, `out-tsc`, `coverage`, `reports`, `public`, `tmp`,
    `test-output`, `__mocks__` y directorios ocultos `.*`.
  - `InternationalizationDictionaryBuilder.ts`:
    1. Purga `apps/floripa-dignidade/src/app/i18n/dictionaries` (`ExecuteRecursiveEmissionsPurge`).
    2. Valida directorios destino y permisos `fs.constants.W_OK` (`InitializeWeaverInfrastructure`).
    3. Descubre silos `i18n/` de forma concurrente (`ScanAndExtractLinguisticSilos` $\rightarrow$
       `DiscoverLinguisticSiloDirectories`), deriva identificadores normalizados
       (`ResolveSiloModuleIdentifier`, eliminando `src`, `lib`, `app`, `[locale]`, `i18n`) y alerta
       colisiones de identificador (`DUPLICATE_SILO_IDENTIFIER_DETECTED`).
    4. Detecta formato dual (`DetectLinguisticSiloFormat`: `FOLDER_PER_LOCALE` con
       `ReadLocaleFolderNamespaces` frente a `LEGACY_FLAT_FILE` con `ParseLinguisticJsonFile`),
       validando sintaxis y raíz de objeto plano (`PlainJsonObjectSchema`).
    5. Audita paridad exacta de archivos, namespaces y claves hoja frente a `pt-BR`
       (`AuditLocaleKeyParity` + `CollectLinguisticLeafKeyPaths`), detectando `MISSING_LOCALE_FILE`,
       `MISSING_TRANSLATION_KEY`, `EXTRA_TRANSLATION_KEY` e `INVALID_JSON_SYNTAX`.
    6. Escribe diccionarios `<locale>.json` con claves de módulo ordenadas alfabéticamente y salto
       de línea final Prettier (`WriteLocaleDictionariesToDisk`), más el informe
       `reports/internationalization-audit-report.json` (`WriteWeaverAuditReportToDisk`).
  - `scripts/src/run-weaver.ts` (`pnpm weaver:build` /
    `nx run @floripa-dignidade/scripts:internationalization-build` con caché por
    `inputs`/`outputs`): Invoca `BuildInternationalizationDictionaries` con
    `isFailFastOnParityViolationBoolean: true`.

### 2.3. Cobertura Actual de Silos y Consumo en Runtime (`reports/` + `apps/floripa-dignidade`)

- `[IMPLEMENTADO]` **Estado del Reporte Compilado (`reports/internationalization-audit-report.json`,
  `2026-11-19T19:33:50Z`):**
  - Consolidó **`28` módulos** en `pt-BR`, `es-ES` y `en-US` (`741` líneas por diccionario
    compilado, `isParityVerifiedBoolean: true`, `0` violaciones): **`15`** en formato canónico
    `FOLDER_PER_LOCALE` (`health-analysis`, `health-monitor`, `search-engine`, `interaction-engine`,
    `whatsapp/communication-service`, `shared/state-store`, `shared/ui-contracts`,
    `shared/ui-foundry/organisms/newsletter-form`, `tools/build-auditor`, y
    `apps/floripa-dignidade/{error, [locale], identidad, newsletter/invalid-token, transparencia, unauthorized}`)
    y **`13`** en formato plano `LEGACY_FLAT_FILE` (`contracts/identity`,
    `core/{analytics, environment-validator, exceptions, telemetry}`,
    `engines/{adversarial-simulation-engine, impact-analytics-engine}`,
    `modules/{messaging-engine, newsletter, reputation-engine, territorial-engine}`,
    `apps/floripa-dignidade/{newsletter/welcome, observatorio}`).
- `[IMPLEMENTADO]` **Silos Adicionales en Disco Aún No Compilados en Reporte:**
  - `apps/floripa-dignidade/src/app/[locale]/denuncia/i18n/` (`pt-BR`, `es-ES`, `en-US` +
    `DenunciaPage.i18n.schema.ts`) y `apps/floripa-dignidade/src/app/[locale]/prensa/i18n/`
    (`pt-BR`, `es-ES`, `en-US` + `PrensaPage.i18n.schema.ts`) existen en formato
    `FOLDER_PER_LOCALE`, pendientes de re-ejecución de `pnpm weaver:build` para incorporarse a
    `dictionaries/*.json` y `reports/internationalization-audit-report.json` (`30` silos totales
    reales).
- `[IMPLEMENTADO]` **Consumo Resiliente en Runtime (`apps/floripa-dignidade/src/app/[locale]/`):**
  - `layout.tsx` genera rutas estáticas dinámicas (`generateStaticParams`) desde
    `SUPPORTED_LOCALE_CODES_COLLECTION`, valida `[locale]` contra
    `SupportedLocaleSchema.safeParse()` y carga `LoadNavigationHeaderDictionary`.
  - `page.tsx` valida `[locale]` con `SupportedLocaleSchema.safeParse()`, carga en paralelo
    diccionarios con `LoadFrontpageDictionaries` y cuenta con respaldo
    `ResolveFrontpageInMemoryFallback` en caso de fallo imprevisto.
  - Los cargadores por ruta aplican cascada resiliente de `5` niveles con imports analizables por
    Turbopack y telemetría `WARNING` ante conmutación de respaldo.
- `[PROYECTADO]` **Selector de Idioma (`LanguageSwitcher`), Validación de Esquemas Zod en Weaver y
  Fragmentación por Ruta:** Aún no implementados en código.

---

## 3. Reglas de Inviolabilidad, Contratos y Límites Modulares

### 3.1. Única Fuente de Verdad y Expansión a N Idiomas

1. **Prohibición de Enumeraciones Duplicadas:** Queda prohibido repetir listas
   `['pt-BR', 'es-ES', 'en-US']` o conmutadores fijos `switch (locale)` fuera de
   `@floripa-dignidade/contracts`. Todo consumidor (enrutamiento, metadatos SEO,
   `generateStaticParams`, Weaver, store cliente) deriva los idiomas activos de
   `SUPPORTED_LOCALES_REGISTRY` / `SupportedLocaleSchema`.
2. **Protocolo de Alta de un Nuevo Idioma (`O(1)`):**
   1. Habilitar `isEnabledBoolean: true` en `ActiveLocalesCatalog.ts` (o registrar la nueva entrada
      BCP 47 cumpliendo `LocalesRegistryCollectionSchema`).
   2. Crear la carpeta `<nuevo-locale>/` replicando exactamente los `<namespace>.json` de `pt-BR/`
      en cada silo (y archivos `<nuevo-locale>.json` en los silos `LEGACY_FLAT_FILE` aún pendientes
      de migrar).
   3. Ejecutar `pnpm weaver:build` para certificar `100%` de paridad estructural.

### 3.2. Topología de Silo Canónico (`FOLDER_PER_LOCALE`) y Contrato de Salida Weaver

Todo silo nuevo o refactorizado debe estructurarse por carpeta de idioma
(`i18n/<bcp47-locale>/<namespace>.json`) acompañada de sus esquemas Zod inmutables
(`i18n/schemas/<Namespace>.i18n.schema.ts`):

```text
<modulo-o-ruta>/i18n/
├── schemas/
│   └── <Namespace>.i18n.schema.ts
├── pt-BR/                        # Idioma fuente de verdad (obligatorio)
│   └── <namespace>.json
├── es-ES/                        # Paridad 1:1 de archivos y claves hoja con pt-BR
│   └── <namespace>.json
└── en-US/                        # Paridad 1:1 de archivos y claves hoja con pt-BR
    └── <namespace>.json
```

**Formato Real de Salida Compilada
(`apps/floripa-dignidade/src/app/i18n/dictionaries/<locale>.json`):**  
Cada clave de primer nivel corresponde al `moduleIdentifierLiteral` normalizado por
`ResolveSiloModuleIdentifier`:

```json
{
  "apps/floripa-dignidade": { "frontpage": { "...": "..." } },
  "apps/floripa-dignidade/error": { "error": { "...": "..." } },
  "contracts/identity": { "authorityRoles": { "...": "..." } },
  "core/exceptions": { "localizedErrorMessagesMapping": { "...": "..." } },
  "shared/ui-contracts": { "header": { "...": "..." }, "newsletterForm": { "...": "..." } },
  "shared/ui-foundry/organisms/newsletter-form": { "newsletterTelemetry": { "...": "..." } }
}
```

### 3.3. Reglas de Resiliencia en Runtime y Límites Nx

1. **Cero Textos Hardcoded:** Todo texto visible por humanos, etiquetas WAI-ARIA o mensajes de
   correo deben residir en diccionarios JSON validados por Zod con claves descriptivas bajo
   ISO/IEC 11179.
2. **Cascada de Fallback de 5 Niveles (ADR 0030):**
   `1) Diccionario compilado Weaver (<locale>.json)` $\rightarrow$
   `2) Silo JSON local de la ruta/módulo` $\rightarrow$
   `3) Variante activa del mismo idioma base ISO 639` $\rightarrow$
   `4) Idioma base por defecto (pt-BR)` $\rightarrow$
   `5) Respaldo inmutable en memoria validado por Zod` (emitiendo `EmitTelemetrySignal` en severidad
   `WARNING`). Ninguna clave secundaria ausente puede provocar `notFound()` ni pantalla en blanco.
3. **Fronteras Modulares (`eslint.config.mjs`):** `i18n-builder` (`scope:tools`, `platform:node`)
   puede consumir `@floripa-dignidade/contracts`, `@floripa-dignidade/exceptions` y
   `@floripa-dignidade/telemetry`, pero nunca debe importarse desde aplicaciones web. Los
   diccionarios compilados en `apps/floripa-dignidade/src/app/i18n/dictionaries/` son artefactos
   generados consumidos únicamente por los cargadores del Portal (excluidos de `.prettierignore` y
   snapshots de contexto general).

---

## 4. Brechas Detectadas entre Código y Estándar (Deuda Activa)

1. **`[BRECHA_DETECTADA]` Diccionarios Compilados y Reporte Desfasados Respecto al Árbol:**
   - `reports/internationalization-audit-report.json` (`2026-11-19`) y
     `apps/floripa-dignidade/src/app/i18n/dictionaries/*.json` auditan `28` módulos y **omiten
     `apps/floripa-dignidade/denuncia` y `apps/floripa-dignidade/prensa`**, cuyos silos
     `FOLDER_PER_LOCALE` ya existen en disco.
2. **`[BRECHA_DETECTADA]` Persistencia de `13` Silos `LEGACY_FLAT_FILE` y Falta de Validación Zod
   por Silo en Weaver:**
   - `13` de los `28` módulos reportados (`contracts/identity`, `core/*`,
     `adversarial-simulation-engine`, `impact-analytics-engine`, `messaging-engine`, `newsletter`,
     `reputation-engine`, `territorial-engine`, `observatorio`, `newsletter/welcome`) mantienen
     archivos planos heredados.
   - El Weaver certifica sintaxis JSON, raíz de objeto plano y paridad de claves frente a `pt-BR`,
     pero **no ejecuta los esquemas `*.i18n.schema.ts` individuales en compilación** (validándose
     los contratos semánticos recién en runtime).
3. **`[BRECHA_DETECTADA]` Duplicación de Cargadores, Selector de Idioma Ausente y `<html lang>`
   Estático:**
   - Las rutas localizadas en `apps/floripa-dignidade/src/app/[locale]/` replican la lógica de
     cascada de `5` niveles en `9` cargadores (`LoadFrontpageDictionaries.ts`,
     `LoadNavigationHeaderDictionary.ts`, etc.).
   - `MainNavigationHeader.tsx` carece aún de un selector de idioma (`LanguageSwitcher`) enlazado a
     `ACTIVE_LOCALES_ENTRIES_COLLECTION`.
   - `apps/floripa-dignidade/src/app/layout.tsx` fija `lang="pt-BR"` estáticamente en `<html>`
     incluso al renderizar `/es-ES` o `/en-US`, y no inyecta `dir` desde `LocaleTextDirectionSchema`
     para futuros idiomas RTL (`ar-SA`).
4. **`[BRECHA_DETECTADA]` Deuda Léxica, Código Muerto en `tools/build-auditor` y Límites SRP en
   `i18n-builder`:**
   - Los diccionarios actuales en `apps/floripa-dignidade/src/app/i18n/dictionaries/*.json`
     conservan terminología heredada o desalineada: `INFRASTRUCTURE_CORE_AUDITOR` en
     `contracts/identity` (rol real: `INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR`), `"Neural Sentinel"`,
     `"Aduana"`, `"enxame"`/`"enjambre"`/`"swarm"` y `"soberana"`/`"sovereign"` en `core/*`,
     `adversarial-simulation-engine` y `modules/newsletter` `[DEUDA_NOMENCLATURA_PARA_PURGA]`.
   - `tools/build-auditor` (`buildAuditor.json`) se teje en el bundle de diccionarios del Portal sin
     ser consumido por el frontend ni por `AuditExceptionsBuildArtifacts.ts`.
   - Superan `150` líneas en `i18n-builder/`: `InternationalizationDictionaryBuilder.ts` (`206`),
     `ScanAndExtractLinguisticSilos.ts` (`198`), `AuditLocaleKeyParity.ts` (`185`),
     `ExtractSiloLocaleDictionaries.ts` (`174`), `WeaverConfiguration.ts` (`170`) y
     `ProcessIndividualLinguisticSilo.ts` (`158`). Además `AuditLocaleKeyParity.ts` clasifica todo
     objeto de primer nivel como namespace y usa `'default'` como namespace sintético en
     `LEGACY_FLAT_FILE`.

---

## 5. Protocolo de Verificación Terminal (`pnpm`)

```bash
pnpm weaver:build
pnpm exec nx run-many -t lint typecheck --projects=@floripa-dignidade/contracts,@floripa-dignidade/tools,@floripa-dignidade/scripts,@floripa-dignidade/floripa-dignidade --parallel=1
pnpm format:check
pnpm build:portal
```

---

## 6. Mejoras Futuras e Implementación Gradual

1. **Sincronización Inmediata del Weaver y Consolidación DRY de Cargadores (Corto Plazo):**
   - Ejecutar `pnpm weaver:build` para incorporar `apps/floripa-dignidade/denuncia` y
     `apps/floripa-dignidade/prensa` (`30` silos) en `dictionaries/*.json` y
     `reports/internationalization-audit-report.json`.
   - Unificar los cargadores de ruta de `apps/floripa-dignidade` en una factoría genérica
     `CreateResilientPageDictionaryLoader<T>` compatible con imports estáticos de Turbopack.
2. **Selector de Idioma (`LanguageSwitcher`) y `<html lang>`/`dir` Dinámico (Corto Plazo):**
   - Incorporar `LanguageSwitcher` accesible en `GlobalMainNavigationHeader` consumiendo
     `ACTIVE_LOCALES_ENTRIES_COLLECTION` desde `@floripa-dignidade/contracts`.
   - Sincronizar el atributo `lang` (y futuro `dir`) por segmento `[locale]` sin romper el
     `RootLayout`.
3. **Migración Completa a `FOLDER_PER_LOCALE` y Limpieza de Diccionarios (Mediano Plazo):**
   - Convertir gradualmente los `13` silos `LEGACY_FLAT_FILE` restantes al formato
     `i18n/<locale>/<namespace>.json`, retirar `tools/build-auditor/i18n` si permanece sin uso en
     runtime, y depurar los literales heredados (`"Neural Sentinel"`, `"Aduana"`, `"soberana"`,
     `INFRASTRUCTURE_CORE_AUDITOR`).
4. **Evolución Next-Gen del Motor Weaver (Mediano/Largo Plazo):**
   - Añadir validación automática opcional contra los esquemas `*.i18n.schema.ts` durante
     `pnpm weaver:build`, división de diccionarios por ruta (_Route-Based Code Splitting_),
     generación de tipos `.d.ts` para claves compiladas y puente de traducción asistida vía
     `@floripa-dignidade/health-analysis-engine`.

   ***
