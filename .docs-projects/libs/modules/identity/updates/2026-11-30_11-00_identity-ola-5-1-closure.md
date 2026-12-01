# UPDATE 2026-11-30 11:00 — Ola 5.1 (`libs/modules/identity`): Cierre Integral

- **Contexto:** Nivelación ultra holística de `@floripa-dignidade/identity` bajo `OEDP-V18.1` junto
  con sus contratos SSOT, entorno, tabla SQL `citizen_identities_ledger` y suite espejo en `tests/`.
- **Cambios consolidados:**
  - `package.json` (`v1.3.2`, declarado `@floripa-dignidade/contracts`), `project.json`
    (`--noEmit`), `tsconfig.json` / `tsconfig.lib.json` (_Source-First_ puro) y `README.md`
    (`OEDP-V18.1`).
  - `ValidateInfrastructureAdministrativeAuthority.ts`: migrado de `node:crypto` a Web Crypto API
    (`globalThis.crypto.subtle.sign` + `verify` en tiempo constante) y `EMERGENCY_SECURITY_TOKEN`.
  - `SynchronizeIdentityAuthority.ts`: erradicado masking `'CITIZEN_NAME'` sobre UUID v4 (reemplazo
    por `maskOpaqueUuidLiteral` LGPD), propagación `X-Floripa-Correlation-ID`, `.parse()` y
    eliminación del acoplamiento innecesario hacia `@floripa-dignidade/shared-utility`.
  - `ValidateAccessIntegrity.ts`, `EvaluateIdentityAuthorityHierarchy.ts`,
    `CalculateIdentityAuthority.ts` y `AnonymizeIdentityName.ts`: correlación propagada vía
    `ResolveCorrelationIdentifier`, masking LGPD de UUID, reporte forense único y `Object.freeze`.
  - `SignPortalSessionToken.ts`, `VerifyPortalSessionToken.ts` y
    `PortalSessionTokenVerificationHelpers.ts`: atomizados `<= 150` líneas y consolidada la
    inmutabilidad en `MapIdentityAuthorityToPhysicalRecord.ts`, `AuthorityWeightGroundTruth.ts`,
    `IdentitySecurityStandards.ts` y `CalculateIdentitySeniorityBonus.ts` (habilitada purga de
    `MapAuthorityToLedgerRecord.ts`).
  - Creada suite espejo `tests/src/lib/modules/identity/IdentityModule.spec.ts` y actualizada
    `CONTEXT-identity.md`.
- **Siguiente paso:** Sincronizar `.docs/TODO-DOCS.md` (`OLA 4: 8/8` + `OLA 5.1`) e iniciar **Ola
  5.2 (`@floripa-dignidade/interaction-engine`)**.
