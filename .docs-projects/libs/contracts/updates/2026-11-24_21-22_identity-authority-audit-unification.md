# UPDATE 2026-11-24 21:22 — Plan Reloj Suizo Ola 1: Unificación de `IdentityAuthorityAudit.schema.ts` (`libs/contracts`)

- **Contexto:** Eliminación de `.brand<'UserIdentifier'>()` y consolidación acíclica de
  `SocialIdentityProviderSchema` en
  `libs/contracts/src/lib/identity/schemas/IdentityAuthorityAudit.schema.ts`, previa verificación de
  consumidores en `libs/modules/identity`.
- **Cambios consolidados:**
  - Sustituido `z.string().uuid().brand<'UserIdentifier'>()` por `IdentityIdentifierSchema`
    (`./IdentityIdentifiers.schema`), unificando el tipo nominal entre `CalculateIdentityAuthority`
    y `SynchronizeIdentityAuthority`.
  - Definido y exportado `SocialIdentityProviderSchema` (y `type SocialIdentityProvider`) en
    `IdentityAuthorityAudit.schema.ts` para evitar ciclo de importación con
    `IdentityOperations.schema.ts`.
  - Actualizada `.docs-projects/libs/contracts/CONTEXT-contracts.md`.
- **Siguiente paso:** Re-exportar `SocialIdentityProviderSchema` desde
  `IdentityOperations.schema.ts` y cerrar `src/index.ts`, `tsconfig.json` y `README.md` de
  `libs/contracts`.
