# UPDATE 2026-11-20 — Línea Base Inicial (`libs/modules/identity`)

- **Contexto:** Auditoría conceptual completa de `@floripa-dignidade/identity` (`23` archivos).
- **Capacidades registradas:** Sesiones HMAC-SHA256 isomórficas (`SignPortalSessionToken`,
  `VerifyPortalSessionToken`, `ResolveProfileSessionPolicy`), `ValidateAccessIntegrity`
  multi-tenant, `CalculateIdentityAuthority` (`0.1..1.0`),
  `ValidateInfrastructureAdministrativeAuthority` (`timingSafeEqual`), `AnonymizeIdentityName` y
  `SynchronizeIdentityAuthority`.
- **Hallazgos críticos:**
  1. `TransmitIdentityAuthorityLedgerPatch` apunta a la tabla `citizen_identities_ledger`,
     inexistente en `database/` (tabla maestra real: `citizen_profiles`).
  2. `package.json` omite declarar `@floripa-dignidade/contracts` y
     `@floripa-dignidade/shared-utility`; `ValidateInfrastructureAdministrativeAuthority` acopla
     `node:crypto` en un barrel `platform:isomorphic`.
  3. `SynchronizeIdentityAuthority` invoca `MaskCitizenIdentity` con estrategia `CITIZEN_NAME` sobre
     un UUID, dejando el UUID íntegro en telemetría.
- **Siguiente paso:** Verificar en `apps/floripa-dignidade` el uso real de las cookies `fd1.*` y
  alinear la tabla destino en `SynchronizeIdentityAuthority`.
