# CONTEXT-tests — Suite Espejo de Aseguramiento de Calidad (`tests`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `tests`
- **Archivo conceptual:** `.docs-projects/tests/CONTEXT-tests.md`
- **Paquete:** `@floripa-dignidade/qa-mirror` (`v1.1.0`, `private: true`, `type: "module"`,
  `sideEffects: false`)
- **Tags Nx:** `scope:qa`, `type:tool`, `platform:isomorphic`
- **Motor QA:** Jest `^30.0.2`, `@swc/jest ~0.2.38`, `jest-environment-jsdom ^30.0.2`,
  `@testing-library/react 16.3.0`, `@testing-library/dom 10.4.0`, `@testing-library/jest-dom 6.6.3`,
  `@types/jest ^30.0.0`.
- **Verificación (`pnpm`):**
  - `pnpm exec nx test @floripa-dignidade/qa-mirror`
  - `pnpm exec nx typecheck @floripa-dignidade/qa-mirror`
    (`tsc -p tests/tsconfig.spec.json --noEmit`)
  - `pnpm exec nx lint @floripa-dignidade/qa-mirror` (`@nx/eslint:lint`)
- **Estándares aplicables:** OEDP-V18.1 (Source-First & Mirror Testing), ISO/IEC 11179, ISO/IEC
  25010, ISO/IEC 27001.

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Proveer la suite centralizada de aseguramiento de calidad mediante
  pruebas unitarias y de integración (_Mirror Testing_) físicamente aislada de `libs/` y `apps/`.
- **Lo que SÍ hace:**
  - Deriva dinámicamente `moduleNameMapper` desde `tsconfig.base.json` (`tests/jest.config.ts`) y
    precarga polyfills Web Crypto / `TextEncoder` / `AbortSignal.timeout` / `Response` / `Request` /
    `Headers` (`tests/src/test-setup.ts`).
  - Ejecuta **`19` suites espejo** `100%` offline con stubs deterministas (`13` base + `6` nuevas
    suites de Fase `8.5` de autenticación y UI).
- **Lo que NO hace:**
  - No ejecuta pruebas E2E contra navegador real (Playwright/Cypress) ni llamadas de red reales
    contra Supabase, Resend, Meta WhatsApp o proveedores OAuth externos.

---

## 3. Convenciones e Invariantes Obligatorios

1. **Zero Contamination:** Toda especificación reside bajo `tests/src/`.
2. **Importaciones de Gateways Next.js desde `tests/src/apps/`:** Al importar Route Handlers de
   `apps/floripa-dignidade` con 6 niveles relativos
   (`../../../../../../apps/floripa-dignidade/...`), se declara
   `// eslint-disable-next-line @nx/enforce-module-boundaries` sobre cada línea importada (patrón
   unificado con `ExtractTelemetryIngestBatch.spec.ts`), manteniendo complejidad ciclomática `<= 5`
   por función auxiliar.
3. **Aislamiento SWC en Jest (`tests/jest.config.ts`).**
4. **Determinismo Sin Red Real.**

---

## 4. Arquitectura Interna y Mapa de Aparatos

- `tests/src/test-setup.ts`: Polyfills globales Web Crypto, TextEncoder, AbortSignal.timeout,
  Response.
- `tests/src/apps/floripa-dignidade/api/auth/`: `CredentialsGateways.spec.ts` (mock Supabase
  atomizado en helpers puros), `OAuthGateways.spec.ts`, `SessionGateways.spec.ts`.
- `tests/src/apps/floripa-dignidade/api/telemetry/`: `ExtractTelemetryIngestBatch.spec.ts`.
- `tests/src/lib/`: Suites de core, engines, modules y ui-foundry (`AccessibleCharts.spec.ts`,
  `PortalAccessModal.spec.ts`).

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** Fase `8.5` + cierre final de lint y complejidad (`2026-12-03`): `19` suites
  espejo conformantes con complejidad `<= 5` en helpers de `CredentialsGateways.spec.ts` y
  directivas `@nx/enforce-module-boundaries` alineadas para las 4 suites de integración `api/`.

---

## 6. Dependencias y Flujo de Datos

- **Consume:** Workspaces declarados en `package.json` (`devDependencies`), librerías de testing y
  polyfills.

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos (`2026-12-03`)

- Corregidos 6 niveles relativos en suites de autenticación, ambigüedad en
  `AccessibleCharts.spec.ts`, asincronía con timers en `PortalAccessModal.spec.ts`, supresiones
  `@nx/enforce-module-boundaries` sobre los imports de `apps/floripa-dignidade/src/app/api/auth/**`
  y atomización del mock `fetch` en `CredentialsGateways.spec.ts` (complejidad `21` $\rightarrow$
  `<= 5`).

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\tests
```
