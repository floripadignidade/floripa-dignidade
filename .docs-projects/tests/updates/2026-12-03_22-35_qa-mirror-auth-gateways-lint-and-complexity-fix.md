# Actualización Incremental: Cierre Lint `@nx/enforce-module-boundaries` y Complejidad en Suites `auth` (`tests`)

**Fecha:** `2026-12-03 22-35` (`America/Sao_Paulo`)  
**Alcance:** `tests/src/apps/floripa-dignidade/api/auth/{CredentialsGateways,OAuthGateways,SessionGateways}.spec.ts`

---

## Resumen de Cambios Aplicados

1. **`CredentialsGateways.spec.ts`, `OAuthGateways.spec.ts`, `SessionGateways.spec.ts`:**
   - Restauradas directivas `// eslint-disable-next-line @nx/enforce-module-boundaries` en los
     imports de 6 niveles hacia `apps/floripa-dignidade/src/app/api/auth/**`, manteniendo el patrón
     de `ExtractTelemetryIngestBatch.spec.ts` sin modificar `eslint.config.mjs`.
2. **`CredentialsGateways.spec.ts`:**
   - Atomizado el mock de `globalThis.fetch` en `extractRequestMetadataAction`,
     `resolveIdentityGetResponseAction`, `handleIdentitiesLedgerRequestAction`,
     `resolveCredentialGetResponseAction`, `applyCredentialPatchResponseAction`,
     `handleAuthCredentialsRequestAction` y `createInMemorySupabaseFetchMockAction` (complejidad
     `21` $\rightarrow$ `<= 5` por función).

     ---
