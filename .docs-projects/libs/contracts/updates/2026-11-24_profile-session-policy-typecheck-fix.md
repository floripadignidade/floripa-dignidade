# UPDATE 2026-11-24 — Plan Reloj Suizo Ola 1: Corrección `TS2322` en `ProfileSessionPolicy.schema.ts`

- **Contexto:** Al validar
  `pnpm exec nx run-many -t lint typecheck --projects=@floripa-dignidade/contracts`, se detectó
  `TS2322` en `ProfileSessionPolicy.schema.ts(103,14)` por inferencia `Partial<Record<...>>` de
  `z.record(IdentityAccessRoleSchema, ...)`.
- **Cambios consolidados:**
  - Reemplazado `z.record(IdentityAccessRoleSchema, ...)` en `ProfileSessionPolicyRegistrySchema`
    por `z.object({ ... }).strict().readonly()` indexado por los `6` roles de
    `IDENTITY_ACCESS_ROLES_COLLECTION`, garantizando cobertura completa en runtime y asignación
    estricta a `Readonly<Record<TIdentityAccessRole, IProfileSessionPolicyEntry>>`.
  - Actualizada la ficha `.docs-projects/libs/contracts/CONTEXT-contracts.md` registrando la
    resolución.
- **Siguiente paso:** Verificar `lint` + `typecheck` verde de `@floripa-dignidade/contracts` y
  continuar con la unificación de `IdentityAccessRole.schema.ts`.
