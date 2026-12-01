# UPDATE 2026-11-20 — Línea Base Inicial (`libs/shared/state-store`)

- **Contexto:** Auditoría conceptual completa de `@floripa-dignidade/shared-state-store` (`38`
  archivos).
- **Arquitectura registrada:** `useGlobalStateStore` (Zustand v5 `persist` v3), 8 esquemas de
  dominio, 5 slices activos (`ui`, `reputation`, `syncSentry`, `presence`, `governance`), adaptador
  `ResolveSafeClientStorage` SSR-safe con migración de clave legada, `StateHydrationAuditor`,
  `PersistenceGuardian`, `usePresenceSentry` e i18n trilingüe.
- **Hallazgos principales:**
  1. Dominios `preferences` y `session` (borrador de denuncia ADR 0025) están definidos en
     `GlobalStateSchema` pero aún sin slice ni persistencia en el store.
  2. `DelegateSovereigntyAction`, `ToggleFavoriteGroupAction` y `UpdateActorAuthorityWeightAction`
     carecen de guardas Zod/rango antes de mutar estado persistible.
  3. Desfase menor de versión (`1.1.0` en `package.json` vs `1.0.0` en `src/index.ts`) y asimetría
     menor de clave en `EmitNetworkConnectivitySignal`.
- **Siguiente paso:** Verificar el consumo del store y sensores en `libs/shared/ui-foundry` y
  `apps/floripa-dignidade`.
