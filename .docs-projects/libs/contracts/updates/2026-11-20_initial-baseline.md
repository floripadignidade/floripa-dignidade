# Fragmento de Contexto: Línea Base `libs/contracts`

- **Fecha:** 2026-11-20
- **Estado:** 31 archivos analizados; tipo `schema`, 100% isomórfico y puro en `zod`.
- **Paridad con `database/`:**
  - Los 6 roles RBAC coinciden exactamente con `database/00_` y `database/03_`.
  - `IdentityPhysicalRecordSchema` alinea 4 campos clave con `citizen_identities_ledger`.
- **Desalineamientos priorizados para refactor gradual:**
  1. Unificar `IdentityAccessRole.schema.ts` -> `UserAccessRole.schema.ts`.
  2. Corregir clave `INFRASTRUCTURE_CORE_AUDITOR` -> `INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR` en
     `identity/i18n/`.
  3. Unificar `TerritorialTechnicalIdentifierSchema` en `PublicExpenditure.schema.ts`.
