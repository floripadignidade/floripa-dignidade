# UPDATE 2026-11-29 12:02 — Ola 2.6 (`libs/core/routing`): Purga de Aliases `@deprecated` y Casteos `as` (`Aparato 5B`)

- **Contexto:** Segunda mitad del Aparato 5 (`5B`) de la Ola 2.6 (`@floripa-dignidade/routing`).
  `RouteAuthorityManifesto.ts` y `RoutingGlobalConfiguration.ts` mantenían aliases `@deprecated` sin
  consumidores; `DetermineDeviceLocale.ts` y `ValidateLinguisticContract.ts` empleaban casteos
  `as ModuleIdentifier` / `as OperationCode` y `GenerateCorrelationIdentifier()` sin
  `ResolveCorrelationIdentifier`.
- **Cambios consolidados:**
  - Retirados `@deprecated SovereignAuthorityRoleLiteral` (`RouteAuthorityManifesto.ts`, purgado
    `"Aduana Zod"`) y `@deprecated ROUTING_TRACE_TTL_MILLISECONDS`
    (`RoutingGlobalConfiguration.ts`).
  - Reemplazados todos los casteos `as` por `.parse(...)` en constantes de módulo, adoptado
    `ResolveCorrelationIdentifier` y sellado `contextMetadataSnapshot` con `Object.freeze` en
    `DetermineDeviceLocale.ts` y `ValidateLinguisticContract.ts`.
  - Actualizado `libs/core/routing/src/index.ts` retirando las exportaciones `@deprecated`
    eliminadas y preservando `CORE_ROUTING_VERSION = '1.1.2'`.
  - Actualizada `.docs-projects/libs/core/routing/CONTEXT-routing.md` (§3, §4.1, §4.2, §5 y §7) al
    avance `5/6`.
- **Siguiente paso (Aparato 6/6 — Cierre Ola 2):** Sellar `.readonly()` en `RoutingContextSchema`,
  validar contexto en `InitializeRoutingContext.ts`, purgar TSDoc en `AnalyzeRequestMetadata.ts` y
  `MiddlewareHandler.schema.ts`, alinear `package.json`, `project.json`, `tsconfig*.json`
  (_Source-First_ puro) y reescribir `README.md` bajo `OEDP-V18.1`.
