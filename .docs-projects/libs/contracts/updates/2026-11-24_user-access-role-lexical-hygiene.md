# UPDATE 2026-11-24 — Plan Reloj Suizo Ola 1: Purga Léxica en `UserAccessRole.schema.ts` (`libs/contracts`)

- **Contexto:** Nivelación ISO/IEC 11179 del contrato maestro de roles RBAC tras la unificación de
  `IdentityAccessRole.schema.ts`.
- **Cambios consolidados:**
  - Eliminadas las metáforas heredadas (`Zenith`, `aduanas`, `enjambre`) en los comentarios TSDoc de
    `libs/contracts/src/lib/identity/UserAccessRole.schema.ts`, manteniendo intactos los `6` roles y
    sus alias nominales.
  - Actualizada la ficha `.docs-projects/libs/contracts/CONTEXT-contracts.md` registrando la
    resolución.
- **Siguiente paso:** Auditar la resolución de Weaver (`ReadLocaleFolderNamespaces` /
  `ExtractSiloLocaleDictionaries`) antes de corregir e nivelar
  `libs/contracts/src/lib/identity/i18n/`.
