# Module Identity (`@floripa-dignidade/identity`)

**Protocolo:** OEDP-V18.1 (Source-First & Clean Paths)  
**Tags Nx:** `scope:modules`, `type:logic`, `platform:isomorphic`  
**Normas:** ISO/IEC 11179, ISO/IEC 25010, ISO/IEC 27001, RFC 6265bis (`__Host-fd_portal_session`),
LGPD (Lei 13.709/2018).

---

## 1. Propósito y Fronteras

Módulo isomórfico encargado de gobernar:

1. **Sesiones `HttpOnly` del Portal (`fd1.*`):** Emisión (`SignPortalSessionToken`), verificación
   _Fail-Closed_ (`VerifyPortalSessionToken`) y política de cookies por perfil
   (`ResolveProfileSessionPolicy`) mediante Web Crypto HMAC-SHA256 sin dependencias Node exclusivas.
2. **Control de Acceso Multi-Tenant y RBAC:** Verificación organizacional
   (`ValidateAccessIntegrity`) y comparación ordinal (`EvaluateIdentityAuthorityHierarchy`) sobre
   los `6` roles SSOT de `@floripa-dignidade/contracts`.
3. **Confianza Bayesiana y Sincronización:** Cálculo en `[0.1, 1.0]` (`CalculateIdentityAuthority` +
   `MapIdentityAuthorityBonuses` + `CalculateIdentitySeniorityBonus`) y mutación PostgREST hacia
   `public.citizen_identities_ledger` (`SynchronizeIdentityAuthority` +
   `MapIdentityAuthorityToPhysicalRecord` + `TransmitIdentityAuthorityLedgerPatch`).
4. **Privacidad y Verificación Administrativa:** Anonimización nominal (`AnonymizeIdentityName`) y
   desafío administrativo isomórfico en tiempo constante
   (`ValidateInfrastructureAdministrativeAuthority` vía `globalThis.crypto.subtle`).

---

## 2. Política de Cookies y Sesiones (`ADR 0031` / `ADR 0032`)

- **Producción HTTPS:** `__Host-fd_portal_session` (`HttpOnly`, `Secure: true`, `SameSite=Lax`,
  `Path=/`, sin `Domain`).
- **Desarrollo HTTP:** `fd_portal_session`.
- **Duraciones TTL:** `31_536_000 s` (1 año, `IDENTITY_REGISTERED` / `IDENTITY_ANONYMOUS`),
  `604_800 s` (7 días, `ORGANIZATION_*`) y `7_200 s` (2 horas no persistente,
  `PLATFORM_GLOBAL_MANAGER` / `INFRASTRUCTURE_ADMINISTRATIVE_AUDITOR`).

---

## 3. Verificación (`pnpm`)

```bash
pnpm exec nx run-many -t lint typecheck build --projects=@floripa-dignidade/identity --parallel=1
pnpm test:unit
```
