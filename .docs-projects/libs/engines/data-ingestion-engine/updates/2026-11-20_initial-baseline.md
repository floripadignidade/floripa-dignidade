# UPDATE 2026-11-20 — Línea Base Inicial (`libs/engines/data-ingestion-engine`)

- **Contexto:** Auditoría conceptual de `@floripa-dignidade/data-ingestion-engine` (`v1.0.0`, 10
  archivos).
- **Aparatos registrados:** `PortalScrapeRequestSchema`, `PortalScrapeResponseSchema`,
  `ResolveExternalPortalFetchConfiguration`, `ExecuteExternalPortalScrape`.
- **Hallazgos principales:**
  1. Protección SSRF solo valida prefijo `https://` mientras `redirect: 'follow'` permite
     redirecciones a orígenes internos/HTTP.
  2. El bloque `catch` de `ExecuteExternalPortalScrape` sobrescribe el código HTTP real
     (`MapHttpErrorToException`) y timeouts (`AbortError`) con `502`.
  3. Sin límite de memoria en `networkResponse.text()`.
- **Siguiente paso:** Auditar `libs/engines/financial-ingestion-engine` para verificar cómo consume
  este scraper.
