# UPDATE 2026-11-27 22:15 — Ola 2.6 (`libs/core/routing`): Límite de Segmento, Retiro de Rol Legado y Jerarquía RBAC Ordinal en `ValidateRouteAuthority.ts`

- **Contexto:** Segundo aparato serial de la Ola 2.6 (`@floripa-dignidade/routing`).
  `ValidateRouteAuthority.ts` emparejaba prefijos con `.startsWith()` sin límite de segmento,
  conservaba `'INFRASTRUCTURE_SOVEREIGN_AUDITOR'`, evaluaba igualdad exacta en lugar de jerarquía
  ordinal RBAC, generaba correlación aislada y utilizaba casteos `as`.
- **Cambios consolidados:**
  - Compilado `ROUTE_PREFIX_MATCHERS_COLLECTION` con límite estricto de segmento `^<prefijo>(?:/|$)`
    evitando falsos positivos sobre rutas públicas (`/perfil-publico`, etc.).
  - Retirado `'INFRASTRUCTURE_SOVEREIGN_AUDITOR'` e implementada evaluación ordinal RBAC
    (`ROUTING_AUTHORITY_WEIGHTS_MAPPING` `100..0` sincronizado con
    `EvaluateIdentityAuthorityHierarchy.ts`) respaldada por `IdentityAccessRoleSchema.safeParse()`
    (_Fail-Closed_).
  - Adoptado `ResolveCorrelationIdentifier(correlationIdentifierFallback)`, reemplazados casteos
    `as` por `.parse()` (`'ROUTE_AUTHORITY_VALIDATOR'`), añadida etiqueta `@file` y atomizada la
    lógica (`complexity <= 3`).
  - Actualizada `.docs-projects/libs/core/routing/CONTEXT-routing.md` (§2, §3, §4.1, §4.2.C, §5 y
    §7).
- **Siguiente paso:** Suprimir la doble emisión `CRITICAL` en `GlobalRequestOrchestrator.ts`
  (Aparato 3 de la Ola 2.6).
