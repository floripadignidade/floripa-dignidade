# UPDATE 2026-11-20 — Línea Base Inicial (`libs/engines/search-engine`)

- **Contexto:** Auditoría conceptual completa de `@floripa-dignidade/search-engine` (`20` archivos).
- **Capacidades registradas:** `ExecuteFuzzySearch` (orquestador RBAC + Fuse.js),
  `FilterSearchIndexByAuthority`, `ResolveSearchAuthorityRank`, `ExecuteTechnicalFuzzySearch`,
  `SearchIndexSchema`, `SearchEngineI18nSchema` + JSONs trilingües.
- **Hallazgos principales:**
  1. `FilterSearchIndexByAuthority` rompe la correlación única al generar un `CorrelationIdentifier`
     nuevo; `ValidateSearchRequestInput` omite validar `maximumResultsLimitQuantity`.
  2. `discoveryRelevanceWeightScore` del esquema aún no influye en el ordenamiento de Fuse.js.
  3. Desfase de versión (`1.1.0` en `package.json` vs `1.3.0` en `src/index.ts`) y `README.md`
     desactualizado/sin saltos Markdown.
- **Siguiente paso:** Verificar en `apps/floripa-dignidade/src/app/api/search` cómo se construye y
  consulta el índice en runtime.
