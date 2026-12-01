# UPDATE 2026-11-24 22:36 — Nivelación de Build: `sort-imports` y Reconciliación Contractual en `IdentityOperations.schema.ts`

- **Contexto:** `libs/contracts/src/lib/identity/schemas/IdentityOperations.schema.ts` presentaba un
  error ESLint `sort-imports` y desfase de propiedades respecto a
  `EvaluateIdentityAuthorityHierarchy.ts`, `ValidateAccessIntegrity.ts` y
  `SynchronizeIdentityAuthority.ts` en `libs/modules/identity`.
- **Cambios consolidados:**
  - Ordenada alfabéticamente la importación
    `{ IdentityAuthorityResultSchema, type SocialIdentityProvider, SocialIdentityProviderSchema }`.
  - Reconciliado `EvaluateIdentityAuthoritySchema` hacia
    `{ activeRoleLiteral, requiredRoleLiteral }` (`IdentityAccessRoleSchema`).
  - Reconciliado `SynchronizeIdentityAuthoritySchema` hacia
    `{ identityIdentifier, organizationIdentifier, authorityResultSnapshot, correlationIdentifier }`.
  - Actualizada `.docs-projects/libs/contracts/CONTEXT-contracts.md` cerrando la deuda viva de
    nivelación en `libs/contracts`.
- **Siguiente paso:** Verificar `typecheck`/`lint` de `@floripa-dignidade/contracts` y proceder al
  Turno 4 (`libs/modules/identity/src/lib/logic/atomic/VerifyPortalSessionToken.ts`).
