# UPDATE 2026-11-24 — Reconciliación Fase 6.1 (`libs/modules/messaging-engine`)

- **Contexto:** Auditoría y reconciliación de
  `.docs-projects/libs/modules/messaging-engine/CONTEXT-messaging-engine.md` contra los `57`
  archivos reales del módulo y `database/02_ecosystem_operational_ledgers.sql` (Fase 6.1 de
  `TODO-DOCS.md`).
- **Cambios consolidados:**
  - Reparado el formato Markdown roto en las secciones `4.2` a `8` y estandarizada la ficha bajo las
    `8` secciones canónicas con estados `[IMPLEMENTADO]`, `[PARCIAL]` y `[PROYECTADO]`.
  - Rectificada la falsa alarma masiva SQL de `2026-11-20`: verificado que las `5` tablas `*_ledger`
    **sí existen** en `database/02_ecosystem_operational_ledgers.sql` (pendiente únicamente la Edge
    Function `deliver-push-signal`).
  - Documentadas las correcciones de HITO 17 ya aplicadas (`BuildInboxQueryFilters`
    `dispatched_at.desc`, `UpdateUserPresence` y `ManageGroupMembership` con
    `ValidateEnvironmentContract`) y todos los hallazgos vivos: ruptura cliente/servidor en
    `usePresenceTransmissionConnector.ts`, RBAC obsoleto en `ValidateGroupCreationAuthority.ts`,
    ausencia de `?on_conflict=` en `PersistMembershipTransition.ts`, `7` fetchers sin timeout,
    doble/triple `ReportForensicException`, `3` pares duplicados, `15` archivos `> 150` líneas,
    `shared-ui-foundry` sin uso y `react` omitido en `package.json`, asimetrías Zod vs SQL y deuda
    `@deprecated` (`ValidateEnvironmentAduana` en `10` archivos, `CreateSovereignDatabaseHeaders` en
    `9`).
  - Actualizada la Sección `8` al protocolo vigente `FD-GRANULAR-SNAPSHOT-PROTOCOL-02`.
