# CONTEXT-content-manager-system — Portal Administrativo y Payload CMS (`apps/content-manager-system`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `apps/content-manager-system`
- **Archivo conceptual:**
  `.docs-projects/apps/content-manager-system/CONTEXT-content-manager-system.md`
- **Paquete:** `@floripa-dignidade/content-manager-system` (`v1.2.1` en `package.json`,
  `private: true`, `type: "module"`)
- **Tags Nx:** `scope:app`, `type:app`, `platform:node`
- **Stack:** Payload CMS `^3.84.1` + Next.js `~16.1.7` (App Router, Vercel `gru1` `vercel.json`),
  React `^19.0.0`, `@payloadcms/db-postgres`, `@payloadcms/storage-s3`,
  `@payloadcms/richtext-lexical`, `sharp` (`^0.34.5`), `lucide-react`, `zod`.
- **Verificación (`pnpm`):**
  - `pnpm exec nx typecheck @floripa-dignidade/content-manager-system`
    (`tsc -p apps/content-manager-system/tsconfig.app.json --noEmit`)
  - `pnpm exec nx lint @floripa-dignidade/content-manager-system` (`@nx/eslint:lint`)
  - `pnpm exec nx build @floripa-dignidade/content-manager-system` (`@nx/next:build` $\rightarrow$
    `dist/apps/content-manager-system`)
  - `pnpm vercel:build:cms` · `pnpm audit:workspace`
- **Estándares aplicables:** OEDP-V18.1 (Source-First / Clean Paths), ADR 0015 (PostgreSQL TLS +
  S3), ADR 0029 (Branding institucional), ADR 0031
  (`01_autenticacion_sesiones_y_gobernanza_cms.md`), ADR 0032
  (`02_aislamiento_cookies_y_dominios_seguridad.md`), ADR 0034
  (`01_arquitectura_editorial_blog_cms_y_portal.md`), ISO/IEC 11179, ISO/IEC 25010, ISO/IEC 27001,
  LGPD (Lei 13.709/2018), RFC 6265bis, W3C WCAG 2.2 AAA.

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Proveer el panel administrativo institucional, la consola de gobernanza
  SRE y el motor headless de gestión de contenidos (CMS) del ecosistema Floripa Dignidade,
  gobernando entidades multi-tenant (`organizations`), identidades/operadores con RBAC
  (`citizen-users`), custodia multimedia S3 (`media-vault`) y observabilidad forense
  (`system_telemetry_logs`) bajo puerta de acceso Fail-Closed en `/` mediante verificación
  server-side de cookie `HttpOnly` (`__Host-fd_cms-token`).
- **Lo que SÍ hace:**
  - Implementa arquitectura dual aislada en App Router (`(app)/`, `(payload)/` y
    `/api/sre/telemetry`).
  - Consulta métricas agregadas reales (`FetchCmsGovernanceMetrics`) y registros sanitizados de
    `public.system_telemetry_logs` (`FetchCmsTelemetryLogs` + `FetchCmsTelemetryLogsHelpers` +
    `SanitizeTelemetryContextForDisplay`) con timeout `8_000 ms`, paginación acotada (`limit=20`),
    filtro por severidad y contingencia degradada segura.
  - Aplica endurecimiento HTTP completo en `next.config.js` (`poweredByHeader: false`,
    `GlobalSecurityHeaders.json` y lista blanca HTTPS en `images.remotePatterns`), PostgreSQL
    (`push: false` + `tablesFilter`) y cookies `__Host-fd_cms-token`.
- **Lo que NO hace:**
  - No sustituye al Portal Ciudadano (`apps/floripa-dignidade`) ni comparte cookie con él
    (`__Host-fd_portal_session`).
  - No ejecuta `db push` automático en runtime (`database/03_payload_cms_schema.sql`).
  - No expone secretos ni credenciales de `system_telemetry_logs` al navegador.

---

## 3. Convenciones e Invariantes Obligatorios

1. **Control de Acceso Fail-Closed en `/` y `/api/sre/telemetry` (`ResolveCmsSessionSnapshot`).**
2. **Bootstrap Seguro del Primer Administrador (`CitizenUsers*`).**
3. **Privacidad LGPD y Redacción Preventiva (`SanitizeTelemetryContextForDisplay`).**
4. **Endurecimiento `next.config.js` y ESLint (`@next/next`, `process.env` acotado).**
5. **WCAG 2.2 AAA y Source-First (`<= 150` líneas por átomo, `complexity <= 10`).**

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`apps/content-manager-system` + `database/03_`)

- `src/payload.config.ts`, `src/utility/pathUtility.ts`
- `src/infrastructure/{CloudStoragePlugin,CmsOriginConfigurationHelpers,LexicalRichTextEditor,PostgresConnectionHelpers,PostgresDatabaseAdapter}.ts`
- `src/infrastructure/auth/{schemas/CmsSessionSnapshot.schema.ts,CmsSessionEvaluationHelpers.ts,ResolveCmsSessionSnapshot.ts}`
- `src/infrastructure/governance/FetchCmsGovernanceMetrics.ts`
- `src/infrastructure/telemetry/{schemas/CmsTelemetryViewer.schema.ts,FetchCmsTelemetryLogs.ts,FetchCmsTelemetryLogsHelpers.ts,SanitizeTelemetryContextForDisplay.ts}`
- `src/collections/{identity/*,governance/*,infrastructure/*}`
- `src/app/{(app)/*,(payload)/*,api/sre/telemetry/route.ts,components/*,fonts.ts,global.css}`

### 4.2. Ficha Funcional Reciente (`2026-12-03`)

- **`FetchCmsTelemetryLogs.ts`:** Restituido el lector PostgREST server-only con
  `CmsTelemetryQueryParametersSchema`, `TraceExecutionTime`, timeout `8_000 ms`, reporte forense
  único sin duplicación y contingencia degradada (`buildDegradedTelemetryPageSnapshot`).

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** Ola 6.2 + Fase 8.3 completa + restitución de `FetchCmsTelemetryLogs.ts`
  (`2026-12-03`).
- **`[PARCIAL]`** Bootstrap operativo en vivo `/admin/create-first-user` sobre el despliegue de
  producción (**Paso 4** del Roadmap).
- **`[PROYECTADO]`** Colecciones editoriales `ADR 0034` (`municipal-secretariats`, `news-articles`),
  webhook de revalidación hacia el Portal y pruebas espejo en `tests/`.

---

## 6. Dependencias y Flujo de Datos

- **Consume:** `@floripa-dignidade/contracts`, `@floripa-dignidade/environment-validator`,
  `@floripa-dignidade/exceptions`, `@floripa-dignidade/telemetry`, `@payloadcms/*`, `next`, `react`,
  `react-dom`, `lucide-react`, `sharp`, `graphql`, `zod`.
- **Persistencia:** `database/03_payload_cms_schema.sql`, bucket `media-vault` (S3) y lectura de
  `public.system_telemetry_logs`.

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos (`2026-12-03`)

- Restituido `FetchCmsTelemetryLogs.ts` eliminando los errores `TS2307` en `(app)/page.tsx` y
  `api/sre/telemetry/route.ts`.

### Pendiente (Pasos Posteriores)

- Completar bootstrap `/admin` en producción (**Paso 4**), añadir cobertura espejo en `tests/` y
  habilitar colecciones editoriales ADR 0034 en Fase 9.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\content-manager-system
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\database\02_ecosystem_operational_ledgers.sql
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\database\03_payload_cms_schema.sql
```
