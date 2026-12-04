# Actualización Incremental: Cierre Higiene P2 en `libs/tools` (Fase 8.6)

**Fecha:** `2026-12-03 14-30` (`America/Sao_Paulo`)  
**Alcance:** `libs/tools/{package.json,src/{index.ts,lib/infrastructure-auditor/{AuditCloudInfrastructureSecrets.ts,probes/AuditPostgresDatabaseProbe.ts}}}`

---

## Resumen de Cambios Aplicados

1. Sincronizada `"version": "1.3.7"` en `libs/tools/package.json` y retirado el alias legado
   `@deprecated TOOLS_BUNKER_VERSION` en `libs/tools/src/index.ts`.
2. Propagado `environmentMetadataSnapshot['SUPABASE_DB_ROOT_CERT_PEM']` al 4.º parámetro de
   `ExecutePostgresSocketHandshake` en `AuditPostgresDatabaseProbe.ts`.
3. Reemplazado `process.cwd()` por `ResolveWorkspaceRootDirectory()` en
   `AuditCloudInfrastructureSecrets.ts`, junto con purga de casteos `as` y comentarios heredados.

`````

---

### Archivo 19 (Nuevo): `.docs-projects/libs/shared/ui-foundry/updates/2026-12-03_14-30_portal-access-modal-wiring-fix.md`

````markdown
# Actualización Incremental: Alineación Real de `PortalAccessModalActions.ts` y `PortalAccessModalDialog.tsx`

**Fecha:** `2026-12-03 14-30` (`America/Sao_Paulo`)
**Alcance:** `libs/shared/ui-foundry/src/lib/molecules/{PortalAccessModalDialog.tsx,logic/PortalAccessModalActions.ts}`

---

## Resumen de Cambios Aplicados

1. Restaurado `PortalAccessModalActions.ts` como módulo cliente puro (`SubmitPortalCredentialsAction`)
   conectado a `/api/auth/login` y `/api/auth/register` con `ResolveRoleDashboardRoute`.
2. Actualizado `PortalAccessModalDialog.tsx` con selector `LOGIN`/`REGISTER`, botones OAuth hacia
   `/api/auth/oauth/${provider}/start`, `role="alert"` accesible y reemplazo de `switch` por tablas
   `Object.freeze` (complejidad `<= 5`).
`````
