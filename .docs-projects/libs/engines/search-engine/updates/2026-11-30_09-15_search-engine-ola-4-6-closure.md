# UPDATE 2026-11-30 09:15 — Ola 4.6 (`libs/engines/search-engine`): Cierre Integral

- **Contexto:** Nivelación completa de `@floripa-dignidade/search-engine` bajo `OEDP-V18.1`.
- **Cambios consolidados:**
  - `FilterSearchIndexByAuthority.ts`: acepta y propaga `correlationIdentifierFallback` vía
    `ResolveCorrelationIdentifier`.
  - `ValidateSearchRequestInput.ts`: valida `maximumResultsLimitQuantity` (`1..100`) en frontera.
  - `ExecuteTechnicalFuzzySearch.ts`: ponderación combinada con `discoveryRelevanceWeightScore`
    (`0.75` texto + `0.25` relevancia editorial) previa al corte por límite, atomizado a `<= 150`
    líneas.
  - `NormalizeSearchOrchestrationError.ts`: evita doble `ReportForensicException` en
    `GlobalBaseException` y protege LGPD registrando `queryLengthQuantity` en lugar de la consulta
    cruda.
  - `ExecuteFuzzySearch.ts`: default `IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_ANONYMOUS`, mensaje
    `SEARCH_COMPLETED` validado desde `search.json` y propagación completa de opciones.
  - `src/index.ts` (`1.3.0`), `package.json`, `project.json` (`--noEmit`), `tsconfig*.json`
    (_Source-First_ puro), `README.md` y `CONTEXT-search-engine.md`: alineados a `OEDP-V18.1`.
- **Siguiente paso:** Iniciar **Ola 4.7 (`@floripa-dignidade/adversarial-simulation-engine`)**.
