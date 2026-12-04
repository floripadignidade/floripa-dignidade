# Actualización Incremental: Cierre `VerifyCitizenPassword` y Re-exportación SSOT (`libs/modules/identity`)

**Fecha:** `2026-12-03 16-48` (`America/Sao_Paulo`)  
**Alcance:** `libs/modules/identity/{package.json,src/{index.ts,lib/logic/atomic/VerifyCitizenPassword.ts}}`

---

## Resumen de Cambios Aplicados

1. Atomizado `VerifyCitizenPassword.ts` con `isIterationsQuantityInAllowedRangeBoolean` y
   `validateInputCredentialsAction` dejando la complejidad de cada función `<= 6`.
2. Declarado `"@floripa-dignidade/shared-utility": "workspace:*"` en
   `libs/modules/identity/package.json`.
3. Re-exportados `EvaluatePasswordStrength` y `ResolveRoleDashboardRoute` desde
   `@floripa-dignidade/shared-utility` en `libs/modules/identity/src/index.ts` para mantener SSOT
   sin duplicidad funcional.
