# UPDATE 2026-11-24 21:16 — Plan Reloj Suizo Ola 1: Alineación de `PublicExpenditure.schema.ts` (`libs/contracts`)

- **Contexto:** Eliminación de redefinición territorial sin restricción `.min(3)` y purga de la
  marca `.brand<'SovereignTaxIdentifier'>()` en
  `libs/contracts/src/lib/financial/PublicExpenditure.schema.ts`, tras verificar cero impacto
  regresivo en `data-ingestion-engine` y `observatorio/gastos-publicos`.
- **Cambios consolidados:**
  - Reutilizado `TerritorialTechnicalIdentifierSchema` desde
    `../identity/schemas/IdentityIdentifiers.schema` (con re-exportación nominal local para
    retrocompatibilidad).
  - Migrado `ProviderTaxIdentifierSchema` a `.brand<'ProviderTaxIdentifier'>()`.
  - Incorporados `.describe()` semánticos en todos los contratos y purgadas las metáforas y
    abreviaturas (`val` -> `legalNameInputLiteral`, `Data Sovereignty`, `ADN`).
  - Actualizada `.docs-projects/libs/contracts/CONTEXT-contracts.md`.
- **Siguiente paso:** Auditar `IdentityAuthorityAudit.schema.ts` e `IdentityOperations.schema.ts`
  junto con sus consumidores en `libs/modules/identity` para resolver `UserIdentifier` y la
  duplicación de `SocialIdentityProviderSchema` sin ciclos.
