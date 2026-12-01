# UPDATE 2026-11-20 — Línea Base Inicial (`apps/content-manager-system`)

- **Contexto:** Auditoría conceptual completa de `apps/content-manager-system` (Payload CMS 3.84.1 +
  Next.js 16.1.7, 41 archivos).
- **Capacidades registradas:** Arquitectura dual `(app)/` (gate de sesión `HttpOnly` y dashboard de
  bienvenida) y `(payload)/` (panel `/admin`, APIs REST/GraphQL), 3 colecciones (`citizen-users`,
  `organizations`, `media-vault`), adaptador PostgreSQL con `push: false` y exclusión de tablas
  operacionales, plugin S3 con compresión `sharp` WebP/AVIF, y aislamiento de cookies
  `__Host-fd_cms`.
- **Siguiente paso:** Proceder con el Workspace #31 (`apps/floripa-dignidade`), el portal ciudadano
  principal.
