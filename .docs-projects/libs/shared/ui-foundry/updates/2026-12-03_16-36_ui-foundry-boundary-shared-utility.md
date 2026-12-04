# Actualización Incremental: Corrección de Frontera Modular Nx (`libs/shared/ui-foundry`)

**Fecha:** `2026-12-03 16-36` (`America/Sao_Paulo`)  
**Alcance:** `libs/shared/ui-foundry/src/lib/molecules/{PortalAccessModalDialog.tsx,logic/PortalAccessModalActions.ts}`

---

## Resumen de Cambios Aplicados

1. Migrada la importación de `EvaluatePasswordStrength` (en `PortalAccessModalDialog.tsx`) y de
   `ResolveRoleDashboardRoute` (en `PortalAccessModalActions.ts`) desde
   `@floripa-dignidade/identity` (`scope:modules`) hacia `@floripa-dignidade/shared-utility`
   (`scope:shared`), resolviendo las 2 infracciones `@nx/enforce-module-boundaries` en `pnpm lint`.
