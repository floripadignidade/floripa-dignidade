# Actualización Incremental: Cierre de Fase 8.1.2 — Matriz del Observatorio y Dashboards por Rol (`apps/floripa-dignidade`)

**Fecha:** `2026-12-02 20:16` (`America/Sao_Paulo`)  
**Alcance:** `apps/floripa-dignidade/src/app/[locale]/{observatorio,_shared,perfil,gestion,administracion,auditoria}`

---

## Resumen de Cambios Aplicados

1. **Matriz Diferenciada en el Observatorio (`observatorio/gastos-publicos/`):**
   - Ampliados `ObservatoryI18n.schema.ts` y `{pt-BR,es-ES,en-US}/observatory.json` con la sección
     `restrictedAccess`.
   - Añadido control `isExportAllowedBoolean` y `restrictedExportHintLiteral` en
     `ObservatoryHeader.schema.ts`, `ObservatoryHeader.tsx` (con `useMemo` sobre `.parse()`) y
     `ObservatoryInteractiveHeader.tsx`.
   - Creado `ObservatoryRestrictedBreakdownCard.tsx` y actualizado
     `observatorio/gastos-publicos/page.tsx` para exponer indicadores agregados públicos
     (`ObservatoryMetricsGrid`) a visitantes anónimos sin serializar filas detalladas ni habilitar
     descarga CSV mientras no exista sesión verificada (`IDENTITY_REGISTERED` o superior).
2. **Guard de Acceso por Rol y Dashboards Especializados:**
   - Creados `ValidatePortalRoleAccess.ts`, `RoleDashboards.i18n.schema.ts` + diccionarios
     trilingües, `RoleDashboardsFallbackDictionaries.ts`, `LoadRoleDashboardsDictionary.ts`,
     `BuildRoleDashboardMetadata.ts` (`noindex`), `PortalLogoutButton.tsx`, `RoleDashboardShell.tsx`
     (sin `<main>` anidado) y las 4 páginas protegidas (`/perfil`, `/gestion`, `/administracion`,
     `/auditoria`).
