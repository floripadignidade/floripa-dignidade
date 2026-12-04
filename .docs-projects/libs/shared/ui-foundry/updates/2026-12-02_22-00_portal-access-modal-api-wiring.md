# Actualización Incremental: Cableado Real de `PortalAccessModalDialog` (`libs/shared/ui-foundry`)

**Fecha:** `2026-12-02 22:00` (`America/Sao_Paulo`)  
**Alcance:** `libs/shared/ui-foundry/src/lib/molecules/{PortalAccessModalDialog.tsx,logic/PortalAccessModalActions.ts}`

---

## Resumen de Cambios Aplicados

1. **Cliente de Credenciales (`PortalAccessModalActions.ts`):** Despacho seguro hacia
   `/api/auth/login` y `/api/auth/register` con `AbortSignal.timeout(10_000)` y resolución de
   destino por rol (`ResolveRoleDashboardRoute`).
2. **Modal Accesible (`PortalAccessModalDialog.tsx`):** Actualizada ruta OAuth hacia
   `/api/auth/oauth/${provider}/start`, añadido conmutador `LOGIN` / `REGISTER`, validación previa
   de fortaleza en registro, alerta accesible `role="alert"` y estado de carga.
