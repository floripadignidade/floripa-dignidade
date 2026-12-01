# UPDATE 2026-11-24 — Reconciliación Fase 6.1 (`apps/content-manager-system`)

- **Contexto:** Auditoría y reconciliación de
  `.docs-projects/apps/content-manager-system/CONTEXT-content-manager-system.md` frente a los `44`
  archivos del CMS y `database/03_payload_cms_schema.sql` (Fase 6.1 de `TODO-DOCS.md`).
- **Cambios consolidados:**
  - Reparado el formato Markdown roto en las secciones `4.2` a `8` y estandarizada la ficha bajo las
    `8` secciones canónicas con estados `[IMPLEMENTADO]`, `[PARCIAL]` y `[PROYECTADO]`.
  - Corregida la especificación de cookies (`__Host-fd_cms-token` / `fd_cms-token` vía
    `cookiePrefix`) y contrastada la paridad real de las `3` colecciones contra
    `database/03_payload_cms_schema.sql` (`10` tablas + `2` enums + `10` FKs + RLS).
  - Documentadas las brechas reales verificadas: lectura abierta `read: () => true` en
    `OrganizationsAccessPolicy` y `MediaVaultAccessPolicy`, falta de validación CNPJ en
    `OrganizationsFields.ts`, `hostname: '**'` y ausencia de `GlobalSecurityHeaders.json` en
    `next.config.js`, activos faltantes en `public/` (`/brand/favicon*`,
    `/meta/opengraph-image.png`), URL hardcoded en `CmsAuthenticatedDashboard.tsx`, `5` archivos
    `> 150` líneas, `tsconfig.app.json` / `tsconfig.json` / `package.json` desalineados y deuda
    léxica (`LexicalEditorSovereign`, `ResolveAbsoluteSovereignPath`, etc.).
  - Actualizada la Sección `8` al protocolo vigente `FD-GRANULAR-SNAPSHOT-PROTOCOL-02`.
