# CONTEXT-tools — Motores de Automatización, Auditoría Cloud y Provisión SQL (`libs/tools`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `libs/tools`
- **Archivo conceptual:** `.docs-projects/libs/tools/CONTEXT-tools.md`
- **Paquete:** `@floripa-dignidade/tools` (`v1.3.7` sincronizada en `package.json` y
  `TOOLS_MODULE_VERSION`, `private: true`, `type: "module"`, `sideEffects: false`,
  `exports: { ".": { "types": "./src/index.ts", "import": "./src/index.ts", "default": "./src/index.ts" } }`)
- **Tags Nx:** `scope:tools`, `type:tool`, `platform:node`
- **Runtime:** Node.js `20+` (`node:{fs,path,net,tls,crypto,readline/promises,process}`,
  `pg ^8.23.1`).
- **Verificación (`pnpm`):**
  - `pnpm exec nx typecheck @floripa-dignidade/tools`
  - `pnpm exec nx lint @floripa-dignidade/tools`
  - `pnpm exec nx build @floripa-dignidade/tools`
  - `pnpm weaver:build` · `pnpm audit:workspace` · `pnpm audit:infrastructure` ·
    `pnpm db:audit:connection` · `pnpm db:audit:resources` · `pnpm db:dump:snapshot` ·
    `pnpm db:provision:initial`
- **Estándares aplicables:** OEDP-V18.1, ADR 0002, ADR 0003, ADR 0015, ADR 0018, ADR 0030,
  FD-EST-DB-02, ISO/IEC 11179, ISO/IEC 25010, ISO/IEC 27001, AWS SigV4, LGPD.

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Proveer la biblioteca programática de automatización, compilación i18n,
  auditoría estructural del monorepo, diagnóstico activo multi-proveedor de credenciales/servicios
  cloud, introspección/volcado LGPD de PostgreSQL, provisión idempotente SQL y limpieza
  _Source-First_.
- **Lo que SÍ hace:**
  - **Compilador Lingüístico Weaver (`i18n-builder`, `18` archivos):** Consolida `30` módulos
    trilingües y emite `reports/internationalization-audit-report.json`.
  - **Auditor de Infraestructura Cloud (`infrastructure-auditor`, `35` archivos):** Ejecuta sondas
    concurrentes contra PostgreSQL (TCP + `SSLRequest` + verificación estricta TLS vía
    `SUPABASE_DB_ROOT_CERT_PEM` propagada desde `AuditPostgresDatabaseProbe`), Supabase PostgREST,
    Storage S3, Resend, cola cognitiva dinámica (**Groq Cloud**, **OpenRouter**, **Google Gemini**,
    **Hugging Face Router**) y Meta WhatsApp, persistiendo reportes bajo
    `ResolveWorkspaceRootDirectory()`.
  - **Auditor y Provisionador SQL de Supabase (`supabase-auditor`, `22` archivos):** Catálogo de
    **`23` tablas** incluyendo `citizen_auth_credentials` y `citizen_federated_identities`.
  - **Auditor de Conformidad (`workspace-conformance`, `7` archivos):** Verifica `33/33` workspaces.
  - **Auditores Auxiliares e Ingesta CLI:** `build-auditor`, `maintenance-tools`, `financial-tools`.
- **Lo que NO hace:**
  - No se ejecuta en navegador ni Vercel Edge Runtime.

---

## 3. Convenciones e Invariantes Obligatorios

1. **Confinamiento al Monorepo:** `ResolveWorkspaceRootDirectory()` determina de forma determinista
   la raíz para reportes e i18n en `AuditCloudInfrastructureSecrets` e `i18n-builder`.
2. **Verificación TLS Estricta en PostgreSQL:** `AuditPostgresDatabaseProbe` propaga
   `SUPABASE_DB_ROOT_CERT_PEM` a `ExecutePostgresSocketHandshake`.
3. **Nomenclatura Limpia OEDP-V18.1:** Versión unificada `1.3.7` en `package.json` y `src/index.ts`
   sin alias `@deprecated`.

---

## 4. Arquitectura Interna y Mapa de Aparatos

- `i18n-builder/` (`18`), `infrastructure-auditor/` (`35`), `supabase-auditor/` (`22`),
  `workspace-conformance/` (`7`), `build-auditor/` (`6`), `maintenance-tools/` (`2`),
  `financial-tools/` (`1`).

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** Cierre integral de **Fase 8.6** (`package.json` `1.3.7`, retiro de
  `TOOLS_BUNKER_VERSION`, `SUPABASE_DB_ROOT_CERT_PEM` en `AuditPostgresDatabaseProbe.ts` y
  `ResolveWorkspaceRootDirectory()` en `AuditCloudInfrastructureSecrets.ts`).

---

## 6. Dependencias y Flujo de Datos

- **Consume:**
  `@floripa-dignidade/{contracts,environment-validator,exceptions,financial-ingestion-engine,shared-utility,telemetry}`,
  `pg`, `zod`, `@swc/helpers`, `node:*`.
- **Consumido por:** `scripts/src/*`.

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

- Higiene P2 de Fase 8.6 cerrada al 100%.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\tools
```
