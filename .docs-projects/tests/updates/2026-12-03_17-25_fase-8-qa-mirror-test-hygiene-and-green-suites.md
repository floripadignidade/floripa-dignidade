# Actualización Incremental: Nivelación de Rutas, Complejidad y Aserciones (`tests`)

**Fecha:** `2026-12-03 17-25` (`America/Sao_Paulo`)  
**Alcance:** `tests/src/{test-setup.ts, apps/floripa-dignidade/api/auth/*, lib/shared/ui-foundry/*}`

---

## Resumen de Cambios Aplicados

1. **`test-setup.ts`:** Inyectados polyfills estándar `Response`, `Request` y `Headers` para
   entornos `jsdom`.
2. **`AccessibleCharts.spec.ts`:** Resuelta ambigüedad de `getByText` con `getAllByText(...)[0]`
   ante presencia legítima en `<figcaption>` y `<svg><desc>`.
3. **`PortalAccessModal.spec.ts`:** Conmutado a temporizadores reales antes del despacho asíncrono y
   mock de `fetch` con interfaz estándar para resolución limpia de promesas.
4. **`CredentialsGateways.spec.ts`, `OAuthGateways.spec.ts`, `SessionGateways.spec.ts`:** Rutas
   relativas corregidas a 6 niveles `../`, eliminadas directivas `eslint-disable` innecesarias y
   atomizada la complejidad de los tests a `<= 5`.
