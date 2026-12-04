# Actualización Incremental: Cierre de Fase 8.1.3 y 8.1.4 — Modal Unificado, Medidor de Contraseña y Proveedores Sociales

**Fecha:** `2026-12-02 20:35` (`America/Sao_Paulo`)  
**Alcance:** `libs/contracts`, `libs/modules/identity`, `libs/shared/ui-contracts`,
`libs/shared/ui-foundry`, `apps/floripa-dignidade`

---

## Resumen de Cambios Aplicados

1. **Ampliación de Proveedores de Autenticación (`libs/contracts`):**
   - `SocialIdentityProviderSchema` ampliado con `'FACEBOOK_IDENTITY'`, `'GOV_BR_OIDC'` y
     `'LOCAL_CREDENTIAL'` de forma 100% retrocompatible.
2. **Evaluador Puro de Fortaleza de Contraseñas (`libs/modules/identity`):**
   - Creado `EvaluatePasswordStrength.ts` (función pura TypeScript, complejidad `<= 5`) calculando
     puntaje `0..4`, porcentaje `0..100%` y cumplimiento de `IDENTITY_SECURITY_STANDARDS` (>= 12
     caracteres, mayúsculas, minúsculas, números y símbolos).
3. **Contratos e i18n del Modal de Acceso (`libs/shared/ui-contracts`):**
   - Creado `PortalAccessModal.schema.ts` e incorporada la clave `authModalTriggerLabel` en
     `MainNavigationHeader.schema.ts` y en los 3 diccionarios (`pt-BR`, `es-ES`, `en-US`),
     certificando paridad para `pnpm weaver:build`.
4. **Modal Accesible y Botón en Cabecera (`libs/shared/ui-foundry`):**
   - Creado `PortalAccessModalDialog.tsx` sobre `@radix-ui/react-dialog` con accesibilidad WCAG 2.2
     AAA (`Escape`, trampa de foco), acceso de un clic con Google, Apple, Facebook y gov.br,
     formulario desplegable de credenciales con medidor visual de fortaleza en tiempo real
     (`role="progressbar"`) y temporizador _debounce_ (`200 ms`).
   - Integrado el disparador de acceso en `NavigationActionsSwarm.tsx` y orquestado en
     `MainNavigationHeader.tsx`.
