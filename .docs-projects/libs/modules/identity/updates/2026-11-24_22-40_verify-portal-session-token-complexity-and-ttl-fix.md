# UPDATE 2026-11-24 22:40 — Nivelación de Build: Reducción de Complejidad y Corrección de TTL en `VerifyPortalSessionToken.ts`

- **Contexto:** `pnpm exec nx lint @floripa-dignidade/identity` falló en
  `VerifyPortalSessionToken.ts(73,3)` por exceder el límite de complejidad ciclomática (`12 > 10`),
  además de mantener el cálculo estático `expiresAt - issuedAt` en lugar del tiempo restante real.
- **Cambios consolidados:**
  - Atomizado `parseAndVerifyClaimsAction` y `VerifyPortalSessionToken` en
    `extractTokenSegmentsAction`, `verifyHmacSignatureAction`, `parseJsonSafelyAction`,
    `decodeAndValidateClaimsAction`, `resolveSigningSecretAction` y
    `buildVerifiedSessionSnapshotAction` (complejidad `<= 5` en cada unidad).
  - Corregido `sessionMaxAgeInSecondsQuantity` para restar `currentEpochSecondsNumeric` (unificado
    con la verificación de expiración).
  - Actualizada `.docs-projects/libs/modules/identity/CONTEXT-identity.md` (§2, §4.1, §4.2.B, §5 y
    §7).
- **Siguiente paso:** Intervenir `libs/core/telemetry/src/lib/logic/drivers/LogTransportDriver.ts`
  (Turno 5) para erradicar `TS2304: Cannot find name 'window'` en proyectos `platform:node` y
  eliminar el side-effect top-level.
