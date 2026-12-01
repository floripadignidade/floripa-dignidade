# `@floripa-dignidade/search-engine` (`v1.3.0`)

**Estándar:** `OEDP-V18.1` (`Source-First` / `Clean Paths` / `ADR 0030`)  
**Clasificación Nx:** `scope:engines` · `type:logic` · `platform:isomorphic`  
**Normas Aplicadas:** ISO/IEC 11179, ISO/IEC 25010, ISO/IEC 27001, BCP 47 (RFC 5646)

---

## 1. Propósito y Alcance

Motor de búsqueda difusa en memoria (`fuse.js`) con filtrado jerárquico RBAC previo
(_Security-by-Design_) para el ecosistema **Floripa Dignidade**. Valida consultas anti-DoS (`<= 160`
caracteres) y rutas internas seguras (`^\/(?!\/)[^\s]*$`), purga el índice según el rol del actor
(`@floripa-dignidade/contracts`) antes de instanciar `Fuse`, pondera coincidencias combinando
similitud textual y `discoveryRelevanceWeightScore` y emite trazabilidad SRE sin exponer consultas
crudas en errores.

## 2. Arquitectura y Flujo de Ejecución

```mermaid
flowchart LR
  Input["Consulta + Índice + Rol + Opciones"] --> Validate["ValidateSearchRequestInput (<=160 chars, limit 1..100)"]
  Validate --> Filter["FilterSearchIndexByAuthority (RBAC Fail-Closed + Correlación)"]
  Filter --> Driver["ExecuteTechnicalFuzzySearch (Fuse.js + discoveryRelevanceWeightScore)"]
  Driver --> Output["SearchResponseSchema.parse"]
```

## 3. Superficie Pública (`src/index.ts`)

- **Orquestador:** `ExecuteFuzzySearch` (default `'IDENTITY_ANONYMOUS'`).
- **Contratos y Opciones:** `SearchIndexSchema`, `SearchResponseSchema`,
  `SearchAuthorityRoleSchema`, `SearchEntityCategorySchema`, `SearchableEntityIdentifierSchema`,
  `ExecuteFuzzySearchParametersSchema`, `SearchEngineI18nSchema`,
  `MAXIMUM_SEARCH_QUERY_LENGTH_QUANTITY`, `GLOBAL_FUSE_CONFIGURATION_OPTIONS` y tipos
  (`ISearchableEntity`, `ISearchResponse`, `IExecuteFuzzySearchOptions`, etc.).
- **Encapsulado:** `ExecuteTechnicalFuzzySearch` permanece privado dentro del paquete para exigir
  siempre el paso por `FilterSearchIndexByAuthority`.

## 4. Verificación Terminal (`pnpm`)

```bash
pnpm exec nx run-many -t lint typecheck build --projects=@floripa-dignidade/search-engine --parallel=1
pnpm weaver:build
pnpm format:check
```
