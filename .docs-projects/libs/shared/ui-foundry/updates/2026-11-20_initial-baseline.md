# UPDATE 2026-11-20 — Línea Base Inicial (`libs/shared/ui-foundry`)

- **Contexto:** Auditoría conceptual completa de `@floripa-dignidade/shared-ui-foundry` (`42`
  archivos).
- **Componentes públicos registrados:** `GlobalActionButton`, `GlobalBrandLogo`,
  `GlobalSearchWidget`, `GlobalMainNavigationHeader`, `NewsletterSubscriptionForm`.
- **Hallazgos críticos y deuda técnica:**
  1. `MobileNavigationDrawer` no recibe `closeMobileMenuAction`, no cierra con backdrop/Escape y
     anida un landmark `<main>` dentro de `<nav>`.
  2. `GlobalSearchWidget` es solo UI visual (sin fetch a `/api/search`) y los CTA de donación no
     tienen acción/enlace conectado.
  3. Etiquetas `aria-label` y `'EXPLORANDO...'` hardcoded fuera de i18n.
  4. `@floripa-dignidade/shared-state-store` declarado en `package.json` sin uso; desfase de versión
     (`1.1.2` vs `1.2.0` en `src/index.ts`).
- **Siguiente paso:** Verificar en `apps/floripa-dignidade` cómo se montan
  `GlobalMainNavigationHeader`, `NewsletterSubscriptionForm` y sus endpoints
  `/api/newsletter/subscribe` y `/api/search`.
