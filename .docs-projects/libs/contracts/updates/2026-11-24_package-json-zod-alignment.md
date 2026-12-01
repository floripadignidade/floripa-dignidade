# UPDATE 2026-11-24 — Plan Reloj Suizo Ola 1: Alineación `package.json` (`libs/contracts`)

- **Contexto:** Primera intervención física de la Ola 1 sobre `@floripa-dignidade/contracts` tras
  auditoría integral de los `31` archivos del workspace.
- **Cambios consolidados:**
  - Declarada explícitamente la dependencia `"zod": "^3.25.76"` en `libs/contracts/package.json`
    (eliminando dependencia implícita por _hoisting_ raíz).
  - Incorporados `"sideEffects": false`, `"description"` en prosa técnica ISO y bloque `"nx"`
    alineado con `libs/contracts/project.json`.
  - Actualizada la ficha `.docs-projects/libs/contracts/CONTEXT-contracts.md` documentando la
    resolución de la brecha y registrando la prevención de ciclo interno entre
    `IdentityAuthorityAudit.schema.ts` e `IdentityOperations.schema.ts`.
- **Siguiente paso:** Unificar `IdentityAccessRole.schema.ts` como puente hacia
  `UserAccessRole.schema.ts` y purgar metáforas en sus comentarios.
