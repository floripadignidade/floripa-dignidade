# CONTEXT-routing — Motor Perimetral de Enrutamiento y Localización (`libs/core/routing`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `libs/core/routing`
- **Archivo conceptual:** `.docs-projects/libs/core/routing/CONTEXT-routing.md`
- **Paquete:** `@floripa-dignidade/routing` (`v1.1.2` sincronizada en `package.json` y
  `CORE_ROUTING_VERSION`, `private: true`, `type: "module"`, `sideEffects: false`,
  `exports: { ".": "./src/index.ts" }`)
- **Tags Nx:** `scope:core`, `type:logic`, `platform:isomorphic`
- **Peer Dependencies:** `next` (`~16.1.7`)
- **Verificación (`pnpm`):**
  - `pnpm exec nx typecheck @floripa-dignidade/routing`
    (`tsc -p libs/core/routing/tsconfig.lib.json --noEmit`)
  - `pnpm exec nx lint @floripa-dignidade/routing` (`@nx/eslint:lint`)
  - `pnpm exec nx build @floripa-dignidade/routing` (`@nx/js:swc` $\rightarrow$
    `dist/libs/core/routing`)
  - `pnpm audit:workspace`
- **Estándares aplicables:** OEDP-V18.1 (Source-First / Clean Paths), BCP 47 (RFC 5646), RFC 9110
  (`Accept-Language`), ISO 639-1 / ISO 15924 / ISO 3166-1, ISO/IEC 11179, ISO/IEC 25010, ADR 0027,
  ADR 0030 (SSOT de locales en `@floripa-dignidade/contracts`).

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Actuar como motor perimetral de interceptación HTTP en el Edge Runtime
  de Next.js 16 (`src/proxy.ts`): inicializar y validar el contexto forense de la solicitud
  (`RoutingContextSchema`), inferir el idioma BCP 47 óptimo contra el registro SSOT
  (`@floripa-dignidade/contracts`), bloquear tráfico automatizado de navegadores (`403`), aplicar
  redirección lingüística, validar autoridad RBAC ordinal por prefijo de ruta y certificar contratos
  de diccionarios i18n en runtime.
- **Lo que SÍ hace:**
  - Orquesta el pipeline secuencial Edge (`GlobalRequestOrchestrator` $\rightarrow$
    `EDGE_ROUTING_SENSORS_PIPELINE`) con medición de latencia (`TraceExecutionTime`), correlación
    validada (`ResolveCorrelationIdentifier`) y reporte forense único (`ReportForensicException`).
  - Bloquea herramientas de automatización (`headlesschrome`, `puppeteer`, `selenium`, `playwright`,
    `cypress`, `phantomjs`, `webdriver`) preservando rastreadores SEO y previsualizadores sociales.
  - Parsea `Accept-Language` conforme a RFC 9110 (`q` weights + normalización BCP 47) y resuelve
    idiomas activos en cascada (`EXACT_ACTIVE_MATCH` $\rightarrow$ `PLANNED_VARIANT_FALLBACK`
    $\rightarrow$ `BASE_LANGUAGE_MATCH` $\rightarrow$ `DEFAULT_FALLBACK`).
  - Redirige rutas sin prefijo de idioma válido (`^\/<locale>(?:\/|$)`) hacia `/${detectedLocale}` o
    `/${detectedLocale}${pathname}` preservando íntegramente `search` (query params) y `hash`
    (`CalculateRouteRedirection`), marcando
    `X-Floripa-Redirect-Reason: BCP47_LOCALE_PREFIX_ENFORCED`.
  - Valida acceso RBAC jerárquico ordinal contra `ROUTE_PROTECTION_MANIFESTO` con límite estricto de
    segmento `(?:\/|$)` y evaluación _Fail-Closed_ (`ValidateRouteAuthority`), además de certificar
    diccionarios JSON i18n contra esquemas Zod (`ValidateLinguisticContract`).
- **Lo que NO hace:**
  - No autentica sesiones ni decodifica cookies/JWT (`HttpOnly` session gates residen en
    módulos/apps).
  - No define listas propias de idiomas ni roles (consume el SSOT de
    `@floripa-dignidade/contracts`).
  - No implementa aún rate limiting ni fingerprinting cognitivo de dispositivo.
  - No posee diccionarios `src/lib/i18n/` propios ni pruebas espejo en `tests/`.

---

## 3. Convenciones e Invariantes Obligatorios

1. **Única Fuente de Verdad (ADR 0030 & RBAC):** Locales BCP 47 y roles de autoridad provienen
   exclusivamente de `@floripa-dignidade/contracts`. `ValidateRouteAuthority` valida cualquier rol
   entrante mediante `IdentityAccessRoleSchema.safeParse()` con escala ordinal sincronizada
   (`100..0`) y rechaza roles desconocidos (_Fail-Closed_).
2. **Short-Circuit y orden de sensores (SRE):** `EDGE_ROUTING_SENSORS_PIPELINE` (congelado con
   `Object.freeze`) ejecuta `FilterAutomatedInterference` antes que `ApplyLinguisticRedirection`
   para ahorrar cómputo ante bots.
3. **Inmutabilidad integral:** `RoutingContextSchema` (incluyendo `clientMetadata`),
   `ROUTE_PROTECTION_MANIFESTO`, veredictos de automatización, cálculos de redirección
   (`CalculateRouteRedirection`), metadatos de telemetría (`DetermineDeviceLocale`,
   `ValidateLinguisticContract`), contexto inicializado (`InitializeRoutingContext`) y enriquecido
   (`AnalyzeRequestMetadata`) se validan y sellan con `.readonly()` / `Object.freeze`.
4. **Resiliencia perimetral sin duplicidad:** Todo fallo imprevisto en `GlobalRequestOrchestrator`
   se normaliza con `MapHttpErrorToException(500, ...)`, emite un único reporte mediante
   `ReportForensicException` y responde `500 INTERNAL_SERVICE_RELIABILITY_FAULT` con
   `Cache-Control: no-store` y `X-Floripa-Correlation-ID`.
5. **Preservación SEO y activos estáticos:** `DetectAutomatedUserAgent` no bloquea indexadores SEO;
   además `apps/floripa-dignidade/src/proxy.ts` excluye en su `matcher` `/api`, `/_next/*`,
   `/brand`, `/meta`, `favicon.ico`, `manifest.webmanifest`, `robots.txt`, `sitemap.xml` y
   extensiones estáticas.
6. **Barril Nominal y Source-First:** `src/index.ts` exporta nominalmente símbolos y tipos sin
   aliases `@deprecated` (cero `export *`); `tsconfig.json` y `tsconfig.lib.json` fijan
   `composite: false`, `noEmit: true`, `declaration: false`, `verbatimModuleSyntax: true`, cero
   `"references"` en `tsconfig.json`, cero `"outDir"` residual en `tsconfig.lib.json` y
   `tsc --noEmit` en `project.json`.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`24` archivos)

```text
libs/core/routing/
├── package.json | project.json | README.md | tsconfig.json | tsconfig.lib.json
└── src/
    ├── index.ts                                          # Master Barrel nominal (CORE_ROUTING_VERSION = '1.1.2')
    └── lib/
        ├── schemas/
        │   ├── RoutingConfiguration.schema.ts            # Re-export SSOT locales + RoutingConfigurationSchema
        │   └── RoutingContext.schema.ts                  # IRoutingContext (.readonly() completo incl. clientMetadata)
        ├── constants/
        │   ├── RouteAuthorityManifesto.ts                # Mapa RBAC sellado por RouteProtectionManifestoSchema
        │   └── RoutingGlobalConfiguration.ts             # Colecciones derivadas de locales + TTL trazas (60s)
        └── logic/
            ├── GlobalRequestOrchestrator.ts              # Entrypoint Edge consumido por proxy.ts (reporte único)
            ├── constants/
            │   └── RoutingSensorRegistry.ts              # EDGE_ROUTING_SENSORS_PIPELINE congelado
            ├── handlers/
            │   ├── MiddlewareHandler.schema.ts           # Tipo IMiddlewareHandler (OEDP-V18.1)
            │   ├── FilterAutomatedInterference.ts        # Sensor #1: bloqueo HTTP 403 a automatización
            │   └── ApplyLinguisticRedirection.ts         # Sensor #2: redirección BCP47_LOCALE_PREFIX_ENFORCED
            └── atomic/
                ├── InitializeRoutingContext.ts           # Hidrata, valida RoutingContextSchema y congela
                ├── AnalyzeRequestMetadata.ts             # Extrae IP (x-forwarded-for) y User-Agent (Object.freeze)
                ├── DetectAutomatedUserAgent.ts             # Clasifica User-Agent vs 7 firmas de automatización
                ├── ParseAcceptLanguageHeader.ts          # Parser RFC 9110 + normalización BCP 47
                ├── ResolveSupportedLocaleFromRegistry.ts # Cascada 4 niveles contra SSOT
                ├── DetermineDeviceLocale.ts              # Orquestador Accept-Language (.parse + Object.freeze)
                ├── CalculateRouteRedirection.ts          # Cálculo puro con límite (?:/|$) y preservación search/hash
                ├── ValidateRouteAuthority.ts             # Evaluador RBAC ordinal con límite (?:/|$) y Fail-Closed
                └── ValidateLinguisticContract.ts         # Validador Zod runtime para JSON i18n (.parse + correlación)
```

### 4.2. Ficha Funcional por Aparato

#### A. Barril, Esquemas y Constantes (`src/index.ts`, `schemas/`, `constants/`)

- **`src/index.ts` (`61` líneas):** Exporta nominalmente `CORE_ROUTING_VERSION = '1.1.2'`, contratos
  de `RoutingConfiguration.schema.ts` y `RoutingContext.schema.ts`, constantes de
  `RouteAuthorityManifesto.ts` y `RoutingGlobalConfiguration.ts`, y los `5` puntos de lógica
  públicos (libre de `export *` y aliases `@deprecated`).
- **`RoutingConfiguration.schema.ts` (`59` líneas):** Re-exporta `SupportedLocaleSchema`,
  `ISupportedLocale`, `TSupportedLocale` y define `RoutingConfigurationSchema` (`defaultLocale`,
  `excludedPathPatternsCollection`, `routeAuthorityMapping`).
- **`RoutingContext.schema.ts` (`47` líneas):** Define `RoutingContextSchema` (`.readonly()`
  integral incluyendo `clientMetadata` y `.describe()` en todos los campos).
- **`RouteAuthorityManifesto.ts` (`52` líneas):** Valida y congela `ROUTE_PROTECTION_MANIFESTO`
  (`/administracion`, `/auditoria`, `/gestion`, `/perfil`) y exporta `TRouteAuthorityRole`.
- **`RoutingGlobalConfiguration.ts` (`49` líneas):** Exporta `SUPPORTED_LOCALE_COLLECTION`,
  `PLANNED_LOCALE_CODES_COLLECTION`, `DEFAULT_SYSTEM_LOCALE_IDENTIFIER` y
  `ROUTING_TRACE_TIME_TO_LIVE_IN_MILLISECONDS_QUANTITY = 60_000`.

#### B. Orquestador Edge y Sensores (`GlobalRequestOrchestrator.ts`, `constants/`, `handlers/`)

- **`GlobalRequestOrchestrator.ts` (`127` líneas):** Invocado por
  `apps/floripa-dignidade/src/proxy.ts`. Resuelve correlación mediante
  `ResolveCorrelationIdentifier` (parámetro o cabecera `x-floripa-correlation-id`), envuelve en
  `TraceExecutionTime`, ejecuta `InitializeRoutingContext`, recorre `EDGE_ROUTING_SENSORS_PIPELINE`
  (short-circuit con `X-Floripa-Correlation-ID` si un sensor responde) o continúa con
  `NextResponse.next()` inyectando `X-Floripa-Correlation-ID` y `X-Floripa-Detected-Locale`. En
  `catch`, normaliza mediante `normalizeOrchestratorFailureAction`, emite reporte único vía
  `ReportForensicException` y responde `500` `no-store`.
- **`FilterAutomatedInterference.ts` (`95` líneas) + `DetectAutomatedUserAgent.ts` (`95` líneas):**
  Valida cabecera `user-agent`, recorta a `256` chars y verifica `7` firmas de automatización; si
  coincide, emite `CRITICAL` (`AUTOMATED_INTERFERENCE_BLOCKED`) y devuelve
  `403 AUTOMATED_ACCESS_DENIED` (`no-store`).
- **`ApplyLinguisticRedirection.ts` (`54` líneas) + `CalculateRouteRedirection.ts` (`80` líneas):**
  Evalúa `normalizedPathnameLiteral` con límite de segmento `^\/<locale>(?:\/|$)`; si no coincide,
  clona `baseRequestUrlLiteral` asignando `/${detectedLocale}` (si es raíz `/`) o
  `/${detectedLocale}${normalizedPathnameLiteral}` preservando `search` y `hash`, sellado con
  `Object.freeze`, e inyecta `X-Floripa-Correlation-ID` y
  `X-Floripa-Redirect-Reason: BCP47_LOCALE_PREFIX_ENFORCED`.

#### C. Átomos de Contexto, Idioma y Validación (`logic/atomic/`)

- **`InitializeRoutingContext.ts` (`58` líneas) + `AnalyzeRequestMetadata.ts` (`46` líneas):**
  Resuelven correlación con `ResolveCorrelationIdentifier`, propagan hacia `DetermineDeviceLocale`,
  extraen IP (`x-forwarded-for[0]`) y `user-agent`, validan con `RoutingContextSchema.parse(...)` y
  sellan con `Object.freeze`.
- **`ParseAcceptLanguageHeader.ts` (`141` líneas) + `ResolveSupportedLocaleFromRegistry.ts` (`124`
  líneas) + `DetermineDeviceLocale.ts` (`110` líneas):** Normalizan subetiquetas BCP 47, ordenan por
  peso `q` (descartando `*` y `q <= 0`), aplican la cascada de `4` niveles contra
  `SUPPORTED_LOCALES_REGISTRY` y emiten señal `INFO` (`LOCALE_INFERENCE_RESOLVED`) o `WARNING` con
  `Object.freeze`, `ResolveCorrelationIdentifier` y `.parse(...)`.
- **`ValidateRouteAuthority.ts` (`188` líneas totales; complejidad `<= 3`):** Resuelve correlación
  vía `ResolveCorrelationIdentifier`, remueve prefijo BCP 47, busca coincidencia en
  `ROUTE_PREFIX_MATCHERS_COLLECTION` (`^<prefijo>(?:/|$)`), valida rol con
  `IdentityAccessRoleSchema.safeParse()` y evalúa jerarquía ordinal (`100..0` alineada con
  `EvaluateIdentityAuthorityHierarchy.ts`); si falla emite `WARNING` y lanza
  `ValidationException('AUTORIDAD_INSUFICIENTE_PARA_RUTA')`.
- **`ValidateLinguisticContract.ts` (`101` líneas):** Ejecuta `safeParse` sobre payloads JSON i18n
  con `ResolveCorrelationIdentifier` y constantes `.parse(...)`; si falla emite `CRITICAL`
  (`LINGUISTIC_CONTRACT_VIOLATION`) y lanza `InternalSystemException`; si pasa emite `INFO` y
  retorna `Object.freeze(data)`.

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** **Ola 2.6 (`6/6`) completada (cierre 100% de Ola 2 `libs/core/`):**
  - `CalculateRouteRedirection.ts`: límites `(?:\/|$)`, raíz sin barra final y preservación de
    `search` / `hash`.
  - `ValidateRouteAuthority.ts`: límites `(?:\/|$)`, retiro de `'INFRASTRUCTURE_SOVEREIGN_AUDITOR'`,
    evaluación ordinal RBAC (`100..0` _Fail-Closed_), `ResolveCorrelationIdentifier` y `.parse()`.
  - `GlobalRequestOrchestrator.ts`: reporte único `ReportForensicException` y correlación propagada.
  - `src/index.ts`: exportaciones nominales explícitas y `CORE_ROUTING_VERSION = '1.1.2'`.
  - Purga léxica y de aliases/casteos en `RoutingSensorRegistry.ts`
    (`EDGE_ROUTING_SENSORS_PIPELINE`), `ApplyLinguisticRedirection.ts`
    (`BCP47_LOCALE_PREFIX_ENFORCED`), `RouteAuthorityManifesto.ts`, `RoutingGlobalConfiguration.ts`,
    `DetermineDeviceLocale.ts` y `ValidateLinguisticContract.ts`.
  - Cierre del paquete: `RoutingContext.schema.ts` (`.readonly()` integral + `.describe()`),
    `InitializeRoutingContext.ts` (validación Zod + `ResolveCorrelationIdentifier`),
    `AnalyzeRequestMetadata.ts` (`Object.freeze`), `MiddlewareHandler.schema.ts`, `package.json`,
    `project.json` (`--noEmit`), `tsconfig*.json` (_Source-First_ puro) y `README.md`
    (`src/proxy.ts` bajo `OEDP-V18.1`).
- **`[PROYECTADO]`** Rate limiting, device fingerprinting (`deviceFingerprintLiteral`) y pruebas
  unitarias espejo en `tests/src/lib/core/routing/`.

---

## 6. Dependencias y Flujo de Datos

- **Consume:**
  - `@floripa-dignidade/contracts` (`IDENTITY_ACCESS_ROLES_COLLECTION`, `IdentityAccessRoleSchema`,
    `TIdentityAccessRole`, `DEFAULT_LOCALE_IDENTIFIER`, `SUPPORTED_LOCALE_CODES_COLLECTION`,
    `SUPPORTED_LOCALES_REGISTRY`, `SupportedLocaleSchema`, `ISupportedLocale`, `TSupportedLocale`)
  - `@floripa-dignidade/exceptions` (`GlobalBaseException`, `InternalSystemException`,
    `ValidationException`, `MapHttpErrorToException`)
  - `@floripa-dignidade/telemetry` (`EmitTelemetrySignal`, `GenerateCorrelationIdentifier`,
    `ResolveCorrelationIdentifier`, `ReportForensicException`, `TraceExecutionTime`,
    `CorrelationIdentifierSchema`, `ModuleIdentifierSchema`, `OperationCodeSchema`)
  - `next/server` (`NextRequest`, `NextResponse`), `zod`, `@swc/helpers`
- **Consumido por:** `apps/floripa-dignidade/src/proxy.ts` (`GlobalRequestOrchestrator`),
  `apps/floripa-dignidade/src/app/{page,not-found}.tsx` (`DetermineDeviceLocale`) y cargadores de
  diccionarios i18n en `apps/floripa-dignidade` (`ValidateLinguisticContract`).

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos en Ola 2.6 (`6/6` Aparatos — Cierre Completado)

- **Límite de segmento `(?:\/|$)`, raíz sin barra final y preservación de `search`/`hash` en
  `CalculateRouteRedirection.ts`** (Aparato 1).
- **Límites `(?:\/|$)`, retiro de `'INFRASTRUCTURE_SOVEREIGN_AUDITOR'`, jerarquía ordinal RBAC
  (`100..0` Fail-Closed), `ResolveCorrelationIdentifier` y eliminación de casteos `as` en
  `ValidateRouteAuthority.ts`** (Aparato 2).
- **Supresión de doble emisión `CRITICAL` en `catch`, `ResolveCorrelationIdentifier` y purga léxica
  en `GlobalRequestOrchestrator.ts`** (Aparato 3).
- **Exportaciones nominales explícitas y `CORE_ROUTING_VERSION = '1.1.2'` en `src/index.ts`**
  (Aparato 4).
- **Purga de `SWARM_SENSORS_PIPELINE`, `LINGUISTIC_SOVEREIGNTY`, aliases `@deprecated`
  (`SovereignAuthorityRoleLiteral`, `ROUTING_TRACE_TTL_MILLISECONDS`) y casteos `as`** (Aparato 5).
- **`.readonly()` en `clientMetadata`, validación `RoutingContextSchema` en
  `InitializeRoutingContext.ts`, inmutabilidad en `AnalyzeRequestMetadata.ts`, purga de
  `MiddlewareHandler.schema.ts`, manifiestos TS/Nx (_Source-First_ puro) y `README.md`
  (`proxy.ts`)** (Aparato 6).

### Mejoras Pendientes (Opcionales / Ciclo QA)

1. **Pruebas unitarias espejo en `tests/` (`Ola 6.3`):**
   - _Propuesta gradual:_ Añadir especificaciones `.spec.ts` para `CalculateRouteRedirection`
     (límites `(?:\/|$)` y preservación de query string), `ValidateRouteAuthority` (jerarquía
     ordinal RBAC y rutas públicas) y `GlobalRequestOrchestrator` bajo
     `@floripa-dignidade/qa-mirror`.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

Para auditar o modificar este paquete junto con su proxy consumidor desde
`_granular-snapshoots/targets-list.txt` (`pnpm run granular`):

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\core\routing
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\floripa-dignidade\src\proxy.ts
```
