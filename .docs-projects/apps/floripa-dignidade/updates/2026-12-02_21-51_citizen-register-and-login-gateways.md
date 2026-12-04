# Actualización Incremental: Gateways `/api/auth/register` y `/api/auth/login` (`apps/floripa-dignidade`)

**Fecha:** `2026-12-02 21:51` (`America/Sao_Paulo`)  
**Alcance:** `apps/floripa-dignidade/src/app/api/auth/{_shared,session/logic,register,login}/**`

---

## Resumen de Cambios Aplicados

1. **Cliente PostgREST compartido (`auth/_shared/CitizenIdentityDatabaseClient.ts`):**
   - Consultas e inserciones validadas con Zod sobre `citizen_identities_ledger` y
     `citizen_auth_credentials` con reversión compensatoria y timeouts `8_000 ms`.
2. **`POST /api/auth/register`:**
   - Exige `EvaluatePasswordStrength(...).meetsSecurityStandardsBoolean === true`, unicidad de
     correo (`409 Conflict`), derivación PBKDF2-SHA256 y emisión de `__Host-fd_portal_session`
     (`IDENTITY_REGISTERED`, TTL `31_536_000 s`).
3. **`POST /api/auth/login` + `PortalSessionResponseHelpers.ts`:**
   - Verifica bloqueo temporal (`429`), valida hash en tiempo constante (`401` ante fallo con
     incremento/bloqueo tras `5` intentos por `1_800 s`), reinicia fallos tras éxito y preserva los
     códigos HTTP reales (`401`, `409`, `429`) en `HandlePortalSessionGatewayError`.

````

---

### Protocolo de Verificación Terminal (`pnpm`)

```bash
pnpm format:write
pnpm format:check
pnpm exec nx run-many -t lint typecheck --projects=@floripa-dignidade/shared-ui-contracts,@floripa-dignidade/environment-validator,@floripa-dignidade/identity,@floripa-dignidade/floripa-dignidade --parallel=1
pnpm test:unit
````

**Propuesta de Commit (Conventional Commits):**
`feat(portal): add citizen register and login gateways with oauth pkce primitives`

---

### Siguiente Paso del Bloque 1 — Ola B2 (OAuth PKCE `start`/`callback` + Cableado Modal)

Para construir los endpoints `GET /api/auth/oauth/[provider]/start`,
`GET`/`POST /api/auth/oauth/[provider]/callback` y conectar `PortalAccessModalDialog.tsx` contra
`/api/auth/login`, `/api/auth/register` y `/api/auth/oauth/[provider]/start` en el próximo turno sin
suposiciones, pega estas rutas en `_granular-snapshoots/targets-list.txt`, ejecuta
`pnpm run granular` y adjunta el reporte:

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\shared\ui-foundry\src\lib\organisms\navigation-header\logic
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\floripa-dignidade\src\app\[locale]\error\page.tsx
```
