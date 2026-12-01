# CONTEXT-search-engine — Motor de Búsqueda Difusa con Filtrado RBAC (`libs/engines/search-engine`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `libs/engines/search-engine`
- **Archivo conceptual:** `.docs-projects/libs/engines/search-engine/CONTEXT-search-engine.md`
- **Paquete:** `@floripa-dignidade/search-engine` (`v1.3.0` sincronizada en `package.json` y
  `MODULE_SEARCH_ENGINE_VERSION`, `private: true`, `type: "module"`, `sideEffects: false`,
  `exports: { ".": { "types": "./src/index.ts", "import": "./src/index.ts", "default": "./src/index.ts" } }`)
- **Tags Nx:** `scope:engines`, `type:logic`, `platform:isomorphic`
- **Verificación (`pnpm`):**
  - `pnpm exec nx typecheck @floripa-dignidade/search-engine`
    (`tsc -p libs/engines/search-engine/tsconfig.lib.json --noEmit`)
  - `pnpm exec nx lint @floripa-dignidade/search-engine` (`@nx/eslint:lint`)
  - `pnpm exec nx build @floripa-dignidade/search-engine` (`@nx/js:swc` $\rightarrow$
    `dist/libs/engines/search-engine`)
  - `pnpm audit:workspace` · `pnpm weaver:build`
- **Estándares aplicables:** OEDP-V18.1 (Source-First / Clean Paths), ADR 0030 (`FOLDER_PER_LOCALE`
  con SSOT en `@floripa-dignidade/contracts`), ISO/IEC 11179, ISO/IEC 25010 (Rendimiento y
  Confiabilidad), ISO/IEC 27001 / LGPD (Security-by-Design / Pre-Filtrado RBAC Fail-Closed).

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Proveer un motor agnóstico de búsqueda difusa en memoria
  (`fuse.js ^7.3.0`) con filtrado jerárquico RBAC aplicado estrictamente **antes** de indexar o
  consultar, validación anti-DoS de longitud de consulta (`<= 160` caracteres) y límite (`1..100`),
  ponderación combinada con `discoveryRelevanceWeightScore`, verificación de rutas internas seguras
  y diccionario i18n trilingüe.
- **Lo que SÍ hace:**
  - Valida entrada completa en frontera (`ValidateSearchRequestInput` incluyendo
    `maximumResultsLimitQuantity`).
  - Valida entidades indexables (`SearchIndexSchema`), restringiendo rutas internas mediante
    `^\/(?!\/)[^\s]*$`.
  - Evalúa jerárquicamente el rango RBAC (`ResolveSearchAuthorityRank`: escala `0..100` con fallback
    Fail-Closed `-1` / `1000`) y filtra el índice con correlación unificada antes de instanciar
    `Fuse` (`FilterSearchIndexByAuthority`).
  - Ejecuta búsqueda difusa ponderada (`titleLiteral: 1.0`, `indexKeywordsCollection: 0.8`,
    `contentDescriptionSnippet: 0.5`, `threshold: 0.35`, `minMatchCharLength: 2`), ordena por
    puntaje combinado (`0.75 * similitudTextual + 0.25 * discoveryRelevanceWeightScore`) y recorta a
    `maximumResultsLimitQuantity` (`ExecuteTechnicalFuzzySearch`, `<= 150` líneas).
  - Encapsula `ExecuteTechnicalFuzzySearch` fuera de `src/index.ts`, usa
    `IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_ANONYMOUS` por defecto en `ExecuteFuzzySearch`, emite
    mensaje validado desde `search.json` y protege la privacidad LGPD omitiendo la consulta cruda en
    fallos (`NormalizeSearchOrchestrationError`).
- **Lo que NO hace:**
  - No construye ni sincroniza índices desde Payload CMS ni Supabase (recibe
    `completeIndexCollection` en memoria).
  - No importa `@floripa-dignidade/identity` ni expone endpoints HTTP propios (`/api/search` y su
    conexión desde `GlobalSearchWidget.tsx` corresponden a `Ola 6.1`).

---

## 3. Convenciones e Invariantes Obligatorios

1. **Seguridad Pre-Índice (_Security-by-Design_):** `FilterSearchIndexByAuthority` purga el índice
   según `authenticatedUserAuthorityRole` antes de construir la instancia `Fuse`, propagando
   `correlationIdentifier`.
2. **Encapsulamiento del Driver y Ponderación:** `ExecuteTechnicalFuzzySearch` permanece privado
   dentro del paquete y aplica ordenación combinada con `discoveryRelevanceWeightScore` antes de
   recortar al límite solicitado.
3. **Privacidad LGPD y Reporte Único:** `NormalizeSearchOrchestrationError` propaga
   `GlobalBaseException` ya reportadas sin duplicar `ReportForensicException` y registra únicamente
   `queryLengthQuantity` en errores `500`.
4. **Barril Nominal y Source-First (`OEDP-V18.1`):** `src/index.ts` exporta nominalmente esquemas,
   tipos de entrada/opciones (`IExecuteFuzzySearchOptions`, `ExecuteFuzzySearchParametersSchema`,
   `MAXIMUM_SEARCH_QUERY_LENGTH_QUANTITY`, `GLOBAL_FUSE_CONFIGURATION_OPTIONS`), diccionario y
   `ExecuteFuzzySearch`; `tsconfig*.json` fija `composite: false`, `noEmit: true`,
   `declaration: false`, `"types": ["node"]`, `"lib": ["ES2022"]`, cero `"references"`, cero
   `outDir`, y `tsc --noEmit` en `project.json`.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`20` archivos)

```text
libs/engines/search-engine/
├── package.json | project.json | README.md | tsconfig.json | tsconfig.lib.json
└── src/
    ├── index.ts                                                # Master Barrel nominal (v1.3.0; oculta driver Fuse)
    └── lib/
        ├── schemas/
        │   └── SearchEngine.schema.ts                          # Roles SSOT + alias, SearchableEntityIdentifier, Index, Response
        ├── constants/
        │   └── SearchEngineConfiguration.ts                    # GLOBAL_FUSE_CONFIGURATION_OPTIONS (1.0/0.8/0.5, threshold 0.35)
        ├── i18n/
        │   ├── SearchEngineI18n.schema.ts                      # status (3), categories (4), placeholders (2), logs (1)
        │   └── {pt-BR, es-ES, en-US}/search.json               # Silos FOLDER_PER_LOCALE (ADR 0030)
        ├── drivers/
        │   ├── schemas/TechnicalFuzzySearch.schema.ts          # Límite 160 chars + limit 1..100 + correlationId
        │   └── ExecuteTechnicalFuzzySearch.ts                  # Fuse + ponderación discoveryRelevanceWeightScore (<= 150 líneas)
        └── logic/
            ├── ExecuteFuzzySearch.ts                           # Orquestador maestro (default IDENTITY_ANONYMOUS)
            └── atomic/
                ├── schemas/ExecuteFuzzySearch.schema.ts        # ExecuteFuzzySearchParametersSchema
                ├── ValidateSearchRequestInput.ts               # Validación integral incl. maximumResultsLimitQuantity
                ├── ResolveSearchAuthorityRank.ts               # Mapa de pesos RBAC 0..100 (SSOT + alias)
                ├── FilterSearchIndexByAuthority.ts             # Filtro RBAC Fail-Closed con correlación propagada
                └── NormalizeSearchOrchestrationError.ts        # Contención sin doble reporte ni query cruda LGPD
```

### 4.2. Ficha Funcional por Aparato Clave

- **`ExecuteFuzzySearch.ts`:** Default `IDENTITY_ACCESS_ROLES_COLLECTION.IDENTITY_ANONYMOUS`,
  resolución de `SEARCH_COMPLETED` desde `search.json`, propagación de `correlationIdentifier` y
  `maximumResultsLimitQuantity` en toda la cadena.
- **`ValidateSearchRequestInput.ts` & `FilterSearchIndexByAuthority.ts`:** Validación temprana de
  `maximumResultsLimitQuantity` (`1..100`) y trazabilidad distribuida unificada.
- **`ExecuteTechnicalFuzzySearch.ts`:** Reordenamiento combinado ponderado con
  `discoveryRelevanceWeightScore` previo al corte por límite, atomizado a `<= 150` líneas.
- **`NormalizeSearchOrchestrationError.ts`:** Preservación de `GlobalBaseException` ya reportada y
  registro seguro de `queryLengthQuantity`.

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** **Ola 4.6 (`@floripa-dignidade/search-engine`) completada:**
  - Propagación de `correlationIdentifier` en `FilterSearchIndexByAuthority`.
  - Validación de `maximumResultsLimitQuantity` en `ValidateSearchRequestInput`.
  - Ponderación con `discoveryRelevanceWeightScore` y reducción `<= 150` líneas en
    `ExecuteTechnicalFuzzySearch`.
  - Default `IDENTITY_ANONYMOUS`, mensaje validado de `search.json`, reporte único y protección LGPD
    en `NormalizeSearchOrchestrationError`.
  - Barril nominal completo (`v1.3.0`), `package.json`, `project.json` (`--noEmit`),
    `tsconfig*.json` (_Source-First_ puro) y `README.md` bajo `OEDP-V18.1`.
- **`[PROYECTADO]`** Endpoint `/api/search` y conexión con `GlobalSearchWidget.tsx` (`Ola 6.1`),
  retiro de `LegacySearchAuthorityRoleAliasSchema` cuando se cierren consumidores legados
  (`Ola 5`/`6`), y pruebas espejo en `tests/src/lib/engines/search-engine/` (`Ola 6.3`).

---

## 6. Dependencias y Flujo de Datos

- **Consume:** `@floripa-dignidade/contracts`, `@floripa-dignidade/exceptions`,
  `@floripa-dignidade/telemetry`, `fuse.js` (`^7.3.0`), `zod`, `@swc/helpers`.
- **Consumido por:** Registrado en `apps/floripa-dignidade/next.config.js` (`transpilePackages`),
  listo para `/api/search` y `GlobalSearchWidget.tsx`.

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos en Ola 4.6

- **Correlación aislada en `FilterSearchIndexByAuthority`, omisión de `maximumResultsLimitQuantity`
  en `ValidateSearchRequestInput` y falta de ponderación con `discoveryRelevanceWeightScore`:**
  Resueltos.
- **Default `@deprecated` `'CITIZEN_ANONYMOUS'`, doble reporte y query cruda en error, y
  `ExecuteTechnicalFuzzySearch.ts` `> 150` líneas:** Resueltos.
- **Barril `src/index.ts`, desfase `1.1.0` $\rightarrow$ `1.3.0`, `project.json` (`--noEmit`),
  `tsconfig*.json` y `README.md`:** Nivelados bajo `OEDP-V18.1`.

### Mejoras Pendientes (Olas Posteriores)

1. **Conexión `/api/search` (`Ola 6.1`) y pruebas espejo (`Ola 6.3`):**
   - _Propuesta gradual:_ Añadir suite espejo en `tests/src/lib/engines/search-engine/` validando
     pre-filtrado RBAC, ponderación `discoveryRelevanceWeightScore` y validación `1..100` de
     `maximumResultsLimitQuantity`.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\engines\search-engine
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\shared\ui-foundry\src\lib\molecules\GlobalSearchWidget.tsx
```
