# UPDATE 2026-11-27 22:10 — Ola 2.6 (`libs/core/routing`): Límite de Segmento y Preservación de Query String en `CalculateRouteRedirection.ts`

- **Contexto:** Primer aparato serial de la Ola 2.6 (`@floripa-dignidade/routing`).
  `CalculateRouteRedirection.ts` evaluaba `startsWith('/' + locale)` sin límite de segmento (falsos
  positivos como `/pt-BRtest`), añadía barra final en raíz (`/${locale}/`) y descartaba
  `search`/`hash` al construir `new URL('/' + locale + pathname, baseRequestUrlLiteral)`.
- **Cambios consolidados:**
  - Introducido `SUPPORTED_LOCALE_SEGMENT_PATTERNS_COLLECTION` con límite estricto de segmento
    `^\/<locale>(?:\/|$)` en `CalculateRouteRedirection.ts`.
  - Normalizada la ruta raíz en `buildLocalizedPathnameAction` (`/${detectedLocale}` sin trailing
    slash).
  - Preservados origen, `search` (query string) y `hash` clonando `new URL(baseRequestUrlLiteral)` y
    asignando `.pathname`.
  - Sellados los retornos con `Object.freeze`, añadida etiqueta `@file` y purgado `"soberano"` del
    TSDoc bajo `OEDP-V18.1`.
  - Actualizada `.docs-projects/libs/core/routing/CONTEXT-routing.md` (§2, §3, §4.1, §4.2.B, §5 y
    §7).
- **Siguiente paso:** Refactorizar `ValidateRouteAuthority.ts` (límite de segmento `(?:\/|$)`,
  retiro de `'INFRASTRUCTURE_SOVEREIGN_AUDITOR'`, evaluación jerárquica ordinal RBAC alineada con
  `UserAccessRole.schema.ts` / `EvaluateIdentityAuthorityHierarchy.ts`,
  `ResolveCorrelationIdentifier` y eliminación de casteos `as`) como Aparato 2 de la Ola 2.6.
