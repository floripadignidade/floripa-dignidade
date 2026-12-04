# CONTEXT-environment-validator — Validador Perimetral de Entorno e Infraestructura (`libs/core/environment-validator`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `libs/core/environment-validator`
- **Archivo conceptual:**
  `.docs-projects/libs/core/environment-validator/CONTEXT-environment-validator.md`
- **Paquete:** `@floripa-dignidade/environment-validator` (`v1.3.1` sincronizada en `package.json` y
  `src/index.ts`, `private: true`, `type: "module"`, `sideEffects: false`,
  `exports: { ".": "./src/index.ts" }`)
- **Tags Nx:** `scope:core`, `type:logic`, `platform:isomorphic`
- **Verificación (`pnpm`):**
  - `pnpm exec nx typecheck @floripa-dignidade/environment-validator`
  - `pnpm exec nx lint @floripa-dignidade/environment-validator`
  - `pnpm audit:workspace` · `pnpm weaver:build`
- **Estándares aplicables:** OEDP-V18.1 (Source-First / Clean Paths), ADR 0015 (Cloud-Primary), ADR
  0018, ADR 0030 (i18n), ISO/IEC 11179, ISO/IEC 25010, ISO/IEC 27001.

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Actuar como validador perimetral **Fail-Fast** para secretos y
  variables de configuración de infraestructura cloud, aislando el acceso a `process.env` y
  certificando el contrato completo antes del arranque o ejecución de operaciones críticas.
- **Lo que SÍ hace:**
  - Captura de forma isomórfica y pasiva las variables de entorno en tiempo de ejecución
    (`GatherEnvironmentMetadata`), sellando el diccionario con `Object.freeze` y unificando
    correlación distribuida (`ResolveCorrelationIdentifier`).
  - Valida formato, prefijos, longitudes mínimas y protocolos de **`33` claves de entorno** mediante
    **`20` esquemas Zod con Branded Types** (incluyendo credenciales opcionales OAuth 2.0 / OIDC
    para `Google`, `Apple`, `Facebook` y `gov.br`), regla `.refine()` de proveedor cognitivo activo
    y transición dual `EMERGENCY_SECURITY_TOKEN` / `@deprecated SOVEREIGN_EMERGENCY_TOKEN`.
  - Aborta el arranque lanzando `InternalSystemException` si falta o está corrupta alguna variable
    obligatoria, sin exponer valores secretos en telemetría.
- **Lo que NO hace:**
  - No lee archivos `.env` de disco ni bloquea el arranque cuando las claves OAuth opcionales aún no
    están configuradas.

---

## 3. Convenciones e Invariantes Obligatorios

1. **Aislamiento exclusivo de `process.env`.**
2. **Privacidad y seguridad de secretos (ISO/IEC 27001).**
3. **Resiliencia cognitiva multi-proveedor (Groq, OpenRouter, Gemini o Hugging Face).**
4. **Protocolos y prefijos estrictos (ADR 0015) y credenciales OAuth/OIDC opcionales.**
5. **Transición segura de `EMERGENCY_SECURITY_TOKEN`.**
6. **Source-First y Clean Paths.**

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`16` archivos)

```text
libs/core/environment-validator/
├── package.json | project.json | README.md | tsconfig.json | tsconfig.lib.json
└── src/
    ├── index.ts                                                     # Master Barrel (v1.3.1, exporta tokens OAuth/OIDC)
    └── lib/
        ├── i18n/{EnvironmentLinguisticDictionary.schema.ts, {pt-BR,es-ES,en-US}.json}
        ├── schemas/
        │   ├── EnvironmentTokens.schema.ts                          # 20 Branded Types (incl. OAuthClient/Secret/OIDC)
        │   └── Environment.schema.ts                                # 33 claves (.refine() IA/emergencia + OAuth opcionales)
        └── logic/
            ├── atomic/ReportEnvironmentIntegrityViolation.ts
            ├── GatherEnvironmentMetadata.ts
            ├── ValidateEnvironmentContract.ts
            └── ValidateEnvironmentAduana.ts                         # Puente @deprecated
```

### 4.2. Ficha Funcional Actualizada (`2026-12-02`)

- **`EnvironmentTokens.schema.ts`:** Incorpora `OAuthClientIdentifierSchema`,
  `OAuthClientSecretSchema`, `OidcIssuerUniformResourceLocatorSchema` y
  `OAuthRedirectUniformResourceLocatorSchema`.
- **`Environment.schema.ts` & `src/index.ts`:** Declara y re-exporta `GOOGLE_OAUTH_CLIENT_*`,
  `APPLE_OAUTH_CLIENT_*`, `FACEBOOK_OAUTH_APP_*`, `GOV_BR_CLIENT_*`, `GOV_BR_OIDC_ISSUER_URL` y
  `GOV_BR_REDIRECT_URI` como opcionales.

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** Ola 2.3 completada + contratos opcionales OAuth 2.0 / OIDC (`2026-12-02`).

---

## 6. Dependencias y Flujo de Datos

- **Consume:** `@floripa-dignidade/exceptions`, `@floripa-dignidade/telemetry`, `zod`,
  `@swc/helpers`.
- **Consumido por:** `apps/floripa-dignidade`, `apps/content-manager-system`,
  `libs/modules/identity`, `libs/engines/*`, `libs/tools/*`, `scripts/*`.

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

1. **Migración futura de `i18n/` a `FOLDER_PER_LOCALE` y sub-esquemas por contexto.**

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\core\environment-validator
```
