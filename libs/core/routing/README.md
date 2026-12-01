# `@floripa-dignidade/routing`

**Versión:** `1.1.2` · **Estándar:** OEDP-V18.1 / ISO/IEC 11179 / ISO/IEC 25010 / BCP 47 (RFC 5646)
/ ADR 0030  
**Etiquetas Nx:** `scope:core`, `type:logic`, `platform:isomorphic`

Motor perimetral de interceptación HTTP para el Edge Runtime de Next.js 16 (`src/proxy.ts`),
responsable de hidratar el contexto inmutable de la solicitud, bloquear tráfico automatizado de
navegadores, negociar el idioma activo BCP 47 contra el catálogo SSOT en
`@floripa-dignidade/contracts`, validar autoridad RBAC ordinal por ruta y certificar contratos de
diccionarios i18n en tiempo de ejecución.

---

## Arquitectura del Módulo

```mermaid
flowchart LR
  A[apps/floripa-dignidade/src/proxy.ts] --> B[GlobalRequestOrchestrator]
  B --> C[InitializeRoutingContext]
  C -->|DetermineDeviceLocale + AnalyzeRequestMetadata| D[EDGE_ROUTING_SENSORS_PIPELINE]
  D -->|1. FilterAutomatedInterference| E{Bot Detectado}
  E -->|Si| F[HTTP 403 AUTOMATED_ACCESS_DENIED]
  E -->|No| G[2. ApplyLinguisticRedirection]
  G -->|Sin prefijo BCP 47| H[HTTP 307 Redirect preservando search/hash]
  G -->|Prefijo valido| I[NextResponse.next con Correlation ID]
```

### Componentes Principales

- **`GlobalRequestOrchestrator` (`src/lib/logic/GlobalRequestOrchestrator.ts`):** Orquesta
  `EDGE_ROUTING_SENSORS_PIPELINE` bajo `TraceExecutionTime`, propaga `X-Floripa-Correlation-ID` vía
  `ResolveCorrelationIdentifier` y contiene fallos con reporte único `ReportForensicException`.
- **`FilterAutomatedInterference` & `DetectAutomatedUserAgent`:** Bloquean herramientas de
  automatización (`headlesschrome`, `puppeteer`, `selenium`, `playwright`, `cypress`, `phantomjs`,
  `webdriver`) preservando rastreadores SEO y previsualizadores sociales.
- **`ApplyLinguisticRedirection` & `CalculateRouteRedirection`:** Evalúan prefijos BCP 47 con límite
  estricto de segmento `(?:\/|$)`, normalizan raíz sin barra final y preservan `search` y `hash` en
  la redirección (`X-Floripa-Redirect-Reason: BCP47_LOCALE_PREFIX_ENFORCED`).
- **`DetermineDeviceLocale`, `ParseAcceptLanguageHeader` & `ResolveSupportedLocaleFromRegistry`:**
  Implementan negociación RFC 9110 (`q` weights) y cascada de `4` niveles contra
  `SUPPORTED_LOCALES_REGISTRY` (`@floripa-dignidade/contracts`).
- **`ValidateRouteAuthority`:** Evalúa jerarquía ordinal RBAC (`100..0`, _Fail-Closed_) con límite
  estricto `(?:\/|$)` sobre `ROUTE_PROTECTION_MANIFESTO`.
- **`ValidateLinguisticContract`:** Certifica payloads JSON de traducción contra esquemas Zod
  emitiendo señales estructuradas a `@floripa-dignidade/telemetry`.

---

## Comandos de Verificación (`pnpm`)

```bash
pnpm exec nx run-many -t lint typecheck --projects=@floripa-dignidade/routing,@floripa-dignidade/floripa-dignidade --parallel=1
pnpm audit:workspace
pnpm format:check
```
