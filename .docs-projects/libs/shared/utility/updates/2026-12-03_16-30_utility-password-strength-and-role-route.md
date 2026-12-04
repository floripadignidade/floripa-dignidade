# Actualización Incremental: Incorporación de `EvaluatePasswordStrength` y `ResolveRoleDashboardRoute` (`libs/shared/utility`)

**Fecha:** `2026-12-03 16-30` (`America/Sao_Paulo`)  
**Alcance:** `libs/shared/utility/{package.json,src/{index.ts,logic/{EvaluatePasswordStrength,ResolveRoleDashboardRoute}.ts}}`

---

## Resumen de Cambios Aplicados

1. Declarada la dependencia `"@floripa-dignidade/contracts": "workspace:*"` en
   `libs/shared/utility/package.json` (conforme con `scope:shared -> scope:contracts`).
2. Incorporados los átomos puros isomórficos `EvaluatePasswordStrength.ts` (entropía `0..4`,
   requisitos >= 12 chars) y `ResolveRoleDashboardRoute.ts` (redirección anti-Open-Redirect por rol
   y BCP 47).
3. Exportados nominalmente desde `libs/shared/utility/src/index.ts` para desacoplar
   `@floripa-dignidade/shared-ui-foundry` respecto a `scope:modules`.
