# UPDATE 2026-11-24 22:31 — Nivelación de Build: Reparación de `UserIdentitySchema` e `IUserIdentity` en `libs/contracts/src/index.ts`

- **Contexto:** `libs/contracts/src/index.ts` importaba `UserIdentitySchema` e `IUserIdentity` desde
  `./lib/identity/schemas/IdentityProfile.schema`, provocando `SyntaxError` ESM en `tsx`
  (`purge:emissions:ci`, `audit:workspace`, `weaver:build`) y `TS2305` en `15` proyectos.
- **Cambios consolidados:**
  - Re-exportados `UserIdentitySchema` y `type IUserIdentity` desde su módulo puente real
    `./lib/identity/UserIdentity.schema` en `libs/contracts/src/index.ts`.
  - Actualizada `.docs-projects/libs/contracts/CONTEXT-contracts.md` (§4.2.A, §5 y §7).
- **Siguiente paso:** Corregir en el Turno 3
  `libs/contracts/src/lib/identity/schemas/IdentityOperations.schema.ts` (`sort-imports` y
  reconciliación contractual con `libs/modules/identity`).
