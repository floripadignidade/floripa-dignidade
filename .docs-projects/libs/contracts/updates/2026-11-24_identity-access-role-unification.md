# UPDATE 2026-11-24 — Plan Reloj Suizo Ola 1: Unificación de `IdentityAccessRole.schema.ts` (`libs/contracts`)

- **Contexto:** Eliminación de definición duplicada del catálogo RBAC y esquema
  `IdentityAccessRoleSchema` respecto al SSOT `UserAccessRole.schema.ts`.
- **Cambios consolidados:**
  - Convertido `libs/contracts/src/lib/identity/IdentityAccessRole.schema.ts` en puente nominal de
    re-exportación hacia `./UserAccessRole.schema`, preservando compatibilidad con
    `IdentityProfile.schema.ts`.
  - Actualizada la ficha `.docs-projects/libs/contracts/CONTEXT-contracts.md` moviendo el hallazgo a
    la lista de resueltos en Ola 1.
- **Siguiente paso:** Purgar léxico heredado en `UserAccessRole.schema.ts` y corregir la clave
  `INFRASTRUCTURE_CORE_AUDITOR` en `src/lib/identity/i18n/`.
