# Actualización Incremental: Resolvedor de Dashboards por Rol (`libs/modules/identity`)

**Fecha:** `2026-12-02 19:45` (`America/Sao_Paulo`)  
**Alcance:** `libs/modules/identity/src/{index.ts,lib/logic/atomic/ResolveRoleDashboardRoute.ts}`

---

## Resumen de Cambios Aplicados

1. **Creado `ResolveRoleDashboardRoute.ts`:**
   - Define `ROLE_DASHBOARD_SUBPATH_BY_ROLE_MAPPING` congelado e indexado `1:1` contra los prefijos
     oficiales de `ROUTE_PROTECTION_MANIFESTO` (`/perfil`, `/gestion`, `/administracion`,
     `/auditoria`).
   - Valida el locale BCP 47 mediante `SupportedLocaleSchema`, el rol mediante
     `IdentityAccessRoleSchema` y sanea `requestedNextPathLiteral` con regex estricto
     anti-Open-Redirect y bloqueo de bucles hacia `/error` o `/unauthorized`.
2. **Actualizado `libs/modules/identity/src/index.ts`:**
   - Exportados nominalmente `ResolveRoleDashboardRoute`, `ROLE_DASHBOARD_SUBPATH_BY_ROLE_MAPPING` y
     `type IResolveRoleDashboardRouteParameters`.
