# UPDATE 2026-11-24 20:18 — Plan Reloj Suizo Ola 1: Alineación RBAC en `identity/i18n/` (`libs/contracts`)

- **Contexto:** Corrección de la clave de rol desfasada `INFRASTRUCTURE_CORE_AUDITOR` y saneamiento
  TSDoc dentro de `libs/contracts/src/lib/identity/i18n/`, validando previamente el comportamiento
  de `ReadLocaleFolderNamespaces.ts` y `ExtractSiloLocaleDictionaries.ts` en Weaver.
- **Cambios consolidados:**
  - Actualizados `IdentityLinguistic.schema.ts` y `{pt-BR,es-ES,en-US}.json` hacia la clave canónica
    `INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR` (paridad `1:1` con `UserAccessRole.schema.ts` y
    `database/00_` / `03_`).
  - Purgadas las metáforas heredadas (`Aduana de ADN`, `almas lingüísticas`, `Health Monitor`) en
    `IdentityLinguistic.schema.ts`.
  - Actualizada `.docs-projects/libs/contracts/CONTEXT-contracts.md` moviendo el desajuste RBAC a
    resueltos en Ola 1.
- **Siguiente paso:** Auditar `PublicExpenditure.schema.ts` junto con sus consumidores reales
  (`data-ingestion-engine` y Observatorio) antes de unificar `TerritorialTechnicalIdentifierSchema`
  y evaluar migración de `SovereignTaxIdentifier`.
