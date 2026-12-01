# UPDATE 2026-11-24 22:06 — Nivelación de Build: Reparación ESM/TS en `libs/contracts/src/index.ts`

- **Contexto:** Al ejecutar `pnpm purge:emissions:ci` y `pnpm audit:workspace`, Node.js ESM (`tsx`)
  lanzó `SyntaxError` en `libs/contracts/src/index.ts:154` debido a que el barril re-exportaba
  símbolos inexistentes en `LocaleRegistryContract.schema.ts` y
  `LocalesRegistryIntegrity.schema.ts`.
- **Cambios consolidados:**
  - Eliminados `LocaleRegistryContractSchema` y `type ILocaleRegistryContract` de la re-exportación
    desde `./lib/internationalization/LocaleRegistryContract.schema`.
  - Eliminado `type ILocalesRegistryCollection` de la re-exportación desde
    `./lib/internationalization/LocalesRegistryIntegrity.schema`.
  - Actualizada `.docs-projects/libs/contracts/CONTEXT-contracts.md` registrando la corrección en §5
    y §7.
- **Siguiente paso:** Ejecutar la batería completa de verificación (`purge:emissions:ci`,
  `audit:workspace`, `weaver:build`, `typecheck`, `lint`, `build`, `test:unit`) para detectar
  cualquier otro bloqueo de compilación o build en el monorepo.
