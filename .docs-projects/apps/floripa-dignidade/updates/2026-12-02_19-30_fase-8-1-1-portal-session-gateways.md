# Actualización Incremental: Cierre de Fase 8.1.1 — Gateways de Sesión del Portal (`apps/floripa-dignidade`)

**Fecha:** `2026-12-02 19:30` (`America/Sao_Paulo`)  
**Alcance:** `apps/floripa-dignidade/src/app/api/auth/{session,logout}/**`

---

## Resumen de Cambios Aplicados

1. **Contratos y Ayudantes Atómicos (`PortalSessionGateway.schema.ts`,
   `PortalSessionCookieHelpers.ts`, `PortalSessionResponseHelpers.ts`,
   `ExecutePortalSessionIssue.ts`):**
   - Creado contrato discriminado `PortalSessionIssueRequestSchema` (`ANONYMOUS_CITIZEN` |
     `ADMINISTRATIVE_CHALLENGE`) con cuota UTF-8 `4_096` bytes e imposibilidad de auto-asignación de
     roles desde el cliente.
   - Implementados lectura y emisión/expiración RFC 6265bis (`__Host-fd_portal_session` en HTTPS y
     `fd_portal_session` en HTTP local, `HttpOnly`, `SameSite=Lax`, `Path=/`, sin `Domain`).
   - Incorporada evaluación de renovación deslizante (`ShouldRenewSlidingSessionBoolean`) para
     sesiones persistentes ciudadanas (`<= 50 %` de TTL restante), excluyendo sesiones
     administrativas cortas (`7_200 s`).
   - Normalizados errores en Edge Runtime mediante `HandlePortalSessionGatewayError` preservando
     `GlobalBaseException` sin duplicar `ReportForensicException` ni filtrar detalles internos en
     `>= 500`.
2. **Route Handlers Edge (`session/route.ts` y `logout/route.ts`):**
   - `GET /api/auth/session`: verifica token en servidor, limpia cookies inválidas/expiradas
     (`Max-Age=0`), renueva sesiones persistentes elegibles rotando `sessionIdentifier` y emite
     trazabilidad SRE completa sin PII.
   - `POST /api/auth/session`: protegido por `ValidateEdgeIngestSecurityGuard`
     (`requireOriginHeaderBoolean: true`) y `ReadBoundedJsonBody`, verificando desafío
     administrativo con `ValidateInfrastructureAdministrativeAuthority`.
   - `POST /api/auth/logout`: invalidación determinista `Max-Age=0` con protección CSRF/cuota IP y
     registro SRE.
