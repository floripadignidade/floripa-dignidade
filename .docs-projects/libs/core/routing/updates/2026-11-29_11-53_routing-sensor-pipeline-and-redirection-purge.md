# UPDATE 2026-11-29 11:53 — Ola 2.6 (`libs/core/routing`): Purga de `SWARM_SENSORS_PIPELINE` y `LINGUISTIC_SOVEREIGNTY`

- **Contexto:** Primera mitad del Aparato 5 (`5A`) de la Ola 2.6 (`@floripa-dignidade/routing`).
  `RoutingSensorRegistry.ts`, `GlobalRequestOrchestrator.ts` y `ApplyLinguisticRedirection.ts`
  conservaban nomenclatura heredada (`SWARM_SENSORS_PIPELINE`, `LINGUISTIC_SOVEREIGNTY`,
  `"sensores cognitivos"`, `"soberanía del idioma"`, `OEDP-V15.0`).
- **Cambios consolidados:**
  - Reemplazado `SWARM_SENSORS_PIPELINE` por `EDGE_ROUTING_SENSORS_PIPELINE` congelado con
    `Object.freeze(...)` en `RoutingSensorRegistry.ts` y actualizado su consumidor único
    `GlobalRequestOrchestrator.ts`.
  - Actualizado `ApplyLinguisticRedirection.ts`: reemplazada cabecera `'LINGUISTIC_SOVEREIGNTY'` por
    `'BCP47_LOCALE_PREFIX_ENFORCED'`, eliminada importación comentada, añadida etiqueta `@file` y
    purgado TSDoc bajo `OEDP-V18.1`.
  - Actualizada `.docs-projects/libs/core/routing/CONTEXT-routing.md` (§2, §3, §4.1, §4.2.B, §5 y
    §7).
- **Siguiente paso (Aparato 5B):** Purgar `@deprecated SovereignAuthorityRoleLiteral` y
  `ROUTING_TRACE_TTL_MILLISECONDS`, reemplazar casteos `as` en `DetermineDeviceLocale.ts` y
  `ValidateLinguisticContract.ts`, y consolidar las exportaciones nominales en `src/index.ts`.
