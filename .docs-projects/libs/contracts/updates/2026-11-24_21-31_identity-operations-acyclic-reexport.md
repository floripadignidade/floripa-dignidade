# UPDATE 2026-11-24 21:31 — Plan Reloj Suizo Ola 1: Re-exportación Acíclica en `IdentityOperations.schema.ts` (`libs/contracts`)

- **Contexto:** Eliminación de la definición inline duplicada de `SocialIdentityProviderSchema` en
  `libs/contracts/src/lib/identity/schemas/IdentityOperations.schema.ts`.
- **Cambios consolidados:**
  - Reemplazado el enum inline duplicado por la importación y re-exportación nominal de
    `SocialIdentityProviderSchema` (y `type SocialIdentityProvider`) desde
    `./IdentityAuthorityAudit.schema`, erradicando duplicidad y preservando al 100% las firmas
    públicas de `src/index.ts`.
  - Actualizada la ficha `.docs-projects/libs/contracts/CONTEXT-contracts.md`.
- **Siguiente paso:** Reubicar las exportaciones de sesión en `src/index.ts`, alinear
  `tsconfig.json` (incluyendo `./src/**/*.json`), sanear `README.md` y culminar la Ola 1 de
  `@floripa-dignidade/contracts`.
