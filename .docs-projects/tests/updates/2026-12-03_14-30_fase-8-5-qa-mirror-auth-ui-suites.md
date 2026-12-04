# Actualización Incremental: Cobertura Espejo de Autenticación y UI (`tests`)

**Fecha:** `2026-12-03 14-30` (`America/Sao_Paulo`)  
**Alcance:** `tests/{package.json,jest.config.ts,src/{apps/floripa-dignidade/api/auth,lib/modules/identity,lib/shared/ui-foundry}/*}`

---

## Resumen de Cambios Aplicados

1. **Suites de Integración de Autenticación (`apps/floripa-dignidade/api/auth/`):**
   - `SessionGateways.spec.ts`: emisión anónima/desafío, verificación, sliding renewal y logout.
   - `CredentialsGateways.spec.ts`: registro PBKDF2, `409` duplicado, login, bloqueo `429` tras 5
     fallos y reinicio tras éxito.
   - `OAuthGateways.spec.ts`: PKCE `S256`, estado temporal y callback `gov.br` (`Ouro -> 1.0`) /
     Apple `form_post`.
2. **Suites Unitarias y UI (`identity` & `ui-foundry`):**
   - `PasswordStrength.spec.ts`, `PortalAccessModal.spec.ts` y `AccessibleCharts.spec.ts`.
3. **Configuración de Cobertura y Manifiesto:**
   - Añadidos `@floripa-dignidade/shared-ui-contracts` y `@floripa-dignidade/shared-ui-foundry` en
     `tests/package.json` e integrados los nuevos módulos en `collectCoverageFrom` de
     `tests/jest.config.ts`.

```

```
