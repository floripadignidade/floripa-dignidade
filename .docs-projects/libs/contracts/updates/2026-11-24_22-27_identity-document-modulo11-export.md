# UPDATE 2026-11-24 22:27 — Nivelación de Build: Exportación de `validateModulo11CheckDigitAction` en `IdentityDocument.schema.ts`

- **Contexto:** Al ejecutar `nx run-many -t typecheck`, `libs/contracts/src/index.ts(47,3)` reportó
  `error TS2459` porque `validateModulo11CheckDigitAction` estaba declarado localmente en
  `IdentityDocument.schema.ts` sin `export`.
- **Cambios consolidados:**
  - Exportado `validateModulo11CheckDigitAction` en
    `libs/contracts/src/lib/identity/schemas/IdentityDocument.schema.ts`.
  - Actualizada `.docs-projects/libs/contracts/CONTEXT-contracts.md` (§4.2.A, §5 y §7).
- **Siguiente paso:** Corregir en el próximo turno las rutas de exportación de `UserIdentitySchema`
  e `IUserIdentity` en `libs/contracts/src/index.ts`, luego nivelar `IdentityOperations.schema.ts`
  tras verificar su radio completo en `libs/modules/identity`.
