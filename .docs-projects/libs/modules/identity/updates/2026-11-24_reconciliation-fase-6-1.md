# UPDATE 2026-11-24 — Reconciliación Fase 6.1 (`libs/modules/identity`)

- **Contexto:** Auditoría y reparación de `.docs-projects/libs/modules/identity/CONTEXT-identity.md`
  contra los `23` archivos reales del workspace y `database/00_migration_master_schema.sql` (Fase
  6.1 de `TODO-DOCS.md`).
- **Cambios consolidados:**
  - Reparado el formato Markdown roto en las secciones `4.2` a `8` y estandarizada la ficha bajo las
    `8` secciones canónicas con conteo exacto de líneas y estados (`[IMPLEMENTADO]`, `[PARCIAL]`,
    `[PROYECTADO]`).
  - Rectificada la falsa alarma previa de `2026-11-20`: confirmado que
    `public.citizen_identities_ledger` **sí existe** en `database/00_migration_master_schema.sql`
    con paridad exacta de columnas respecto a `TransmitIdentityAuthorityLedgerPatch.ts`.
  - Documentados hallazgos verificados línea a línea: omisión de `@floripa-dignidade/contracts` y
    `@floripa-dignidade/shared-utility` en `package.json`, acoplamiento `node:crypto` en
    `ValidateInfrastructureAdministrativeAuthority` bajo tag `platform:isomorphic`, bug de TTL
    restante en `VerifyPortalSessionToken.ts`, bug LGPD `'CITIZEN_NAME'` sobre UUID en
    `SynchronizeIdentityAuthority.ts`, ruptura de correlación en
    `EvaluateIdentityAuthorityHierarchy` / `AnonymizeIdentityName`, código muerto
    `MapAuthorityToLedgerRecord.ts`, `6` archivos `> 150` líneas y deuda en
    `README.md`/versiones/`tsconfig.json`/`project.json`.
  - Actualizada la Sección `8` al protocolo `FD-GRANULAR-SNAPSHOT-PROTOCOL-02`.
