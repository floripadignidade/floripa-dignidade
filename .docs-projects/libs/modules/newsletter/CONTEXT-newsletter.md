# CONTEXT-newsletter — Módulo de Captación Ciudadana Double Opt-In (`libs/modules/newsletter`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `libs/modules/newsletter`
- **Archivo conceptual:** `.docs-projects/libs/modules/newsletter/CONTEXT-newsletter.md`
- **Paquete:** `@floripa-dignidade/newsletter` (`v1.2.0` sincronizada en `package.json` y
  `MODULE_NEWSLETTER_VERSION`, `private: true`, `type: "module"`, `sideEffects: false`,
  `exports: { ".": { "types": "./src/index.ts", "import": "./src/index.ts", "default": "./src/index.ts" } }`)
- **Tags Nx:** `scope:modules`, `type:logic`, `platform:node`
- **Verificación (`pnpm`):**
  - `pnpm exec nx run-many -t lint typecheck build --projects=@floripa-dignidade/newsletter --parallel=1`
  - `pnpm test:unit` (suite espejo en `tests/src/lib/modules/newsletter/NewsletterModule.spec.ts`)
  - `pnpm audit:workspace` · `pnpm weaver:build`
- **Estándares aplicables:** OEDP-V18.1 (Source-First / Clean Paths), FD-DOM-03
  (`03_inteligencia_territorial_y_registro_ciudadano.md`), ADR 0030 (i18n + SSOT
  `@floripa-dignidade/contracts`), LGPD (Lei 13.709/2018), ISO/IEC 11179, ISO/IEC 25010, ISO/IEC
  27001, W3C WCAG 2.2 AAA.

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Orquestar el ciclo completo de captación y confirmación ciudadana
  Double Opt-In para el boletín informativo: validar consentimiento LGPD, persistir de forma
  idempotente en `public.newsletter_subscribers`, cargar diccionarios estáticos validados, despachar
  correo HTML con enlace clicable vía `@floripa-dignidade/resend-provider` y activar la suscripción
  al validar el token UUID.
- **Lo que SÍ hace:**
  - Valida solicitudes (`NewsletterSubscriptionRequestSchema`) exigiendo
    `hasGivenPrivacyConsentBoolean === true`, canal y locale BCP 47 del registro SSOT.
  - Persiste `PENDING_VERIFICATION` con manejo idempotente de `409 Conflict`
    (`InsertPendingSubscriberRecord` + `ResolveExistingSubscriberConflict`: rota token para
    `PENDING_VERIFICATION` / `UNSUBSCRIBED` y omite reenvío sin filtrar estado para `ACTIVE`).
  - Carga diccionarios estáticos validados (`pt-BR`, `es-ES`, `en-US`) sin importaciones dinámicas
    opacas ni casteos `as` (`LoadNewsletterLinguisticDictionary`,
    `ReadonlyMap<TSupportedLocale, ...>`).
  - Construye correo HTML accesible (WCAG AAA, escape HTML) con enlace clicable hacia
    `${NEXT_PUBLIC_SITE_URL}/api/newsletter/confirm?token=...&locale=...`
    (`GenerateDoubleOptInEmailHtml` + `DispatchNewsletterVerification`).
  - Activa suscripciones (`ActivateCloudSubscription` $\rightarrow$ `ExecuteCloudActivationRequest`
    con `encodeURIComponent` y `X-Floripa-Correlation-ID` $\rightarrow$
    `ParseSubscriberActivationResult`).
- **Lo que NO hace:**
  - No soporta aún `WHATSAPP_MESSAGE` ni `SHORT_MESSAGE_SERVICE`.
  - No modifica en esta ola los gateways HTTP de `apps/floripa-dignidade` (programados en **Ola
    6.1**).

---

## 3. Convenciones e Invariantes Obligatorios

1. **Idempotencia y Anti-Enumeración (`409`):** Reintentos sobre correos `PENDING_VERIFICATION` o
   `UNSUBSCRIBED` rotan el token limpiamente; correos `ACTIVE` completan sin spam ni fuga de estado.
2. **Privacidad LGPD:** Toda telemetría usa `MaskCitizenIdentity(..., 'ELECTRONIC_MAIL')`.
3. **Remitente RFC y URL Segura:** `DispatchVerificationParametersSchema` valida tanto correo puro
   como `"Nombre <correo@dominio>"` y `siteBaseUrlLiteral` HTTP/HTTPS.
4. **Source-First Puro (`OEDP-V18.1`):** Etiqueta `platform:node` acorde con `resend-provider` y
   secretos de servidor, archivos `<= 150` líneas, barril nominal sin `export *`, `--noEmit` y
   `tsconfig*.json` limpio.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`28` archivos)

```text
libs/modules/newsletter/
├── package.json | project.json | README.md | tsconfig.json | tsconfig.lib.json
└── src/
    ├── index.ts                                                # Master Barrel nominal (MODULE_NEWSLETTER_VERSION = '1.2.0')
    └── lib/
        ├── schemas/{NewsletterSubscription, NewsletterSubscriptionRequest}.schema.ts
        ├── i18n/{NewsletterI18n.schema.ts, {pt-BR, es-ES, en-US}.json}
        └── logic/atomic/
            ├── schemas/{DispatchNewsletterVerification, SavePendingSubscription}.schema.ts
            ├── {ProcessNewsletterSubscriptionRequest, SavePendingSubscriptionToSupabase, InsertPendingSubscriberRecord, ResolveExistingSubscriberConflict}.ts
            ├── {LoadNewsletterLinguisticDictionary, DispatchNewsletterVerification, GenerateDoubleOptInEmailHtml}.ts
            ├── {ActivateCloudSubscription, BuildCloudPatchHeaders, ExecuteCloudActivationRequest, ParseSubscriberActivationResult, EmitActivationOutcomeTelemetry, NormalizeCloudActivationError}.ts
            └── ConfirmNewsletterSubscription.ts                # [@deprecated] compatibilidad
```

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** **Ola 5.6 (`@floripa-dignidade/newsletter`) completada:**
  - Enlace clicable `/api/newsletter/confirm?token=...&locale=...` con escape HTML y
    `ctaButtonLiteral` en `GenerateDoubleOptInEmailHtml.ts` + `DispatchNewsletterVerification.ts` +
    `i18n/`.
  - Idempotencia `409 Conflict` (`ResolveExistingSubscriberConflict.ts` +
    `InsertPendingSubscriberRecord.ts`).
  - Soporte de remitentes RFC (`"Nombre <correo>"`), carga estática Turbopack-safe con
    `ReadonlyMap`, `BuildCloudPatchHeaders` sin `ISovereignHeadersResult`,
    `ExecuteCloudActivationRequest` con `encodeURIComponent` y `X-Floripa-Correlation-ID`, purga de
    `'verificación soberana'` y sincronía `v1.2.0`.
  - Etiqueta `platform:node`, reducción `<= 150` líneas en todos los aparatos, `README.md`,
    _Source-First_ puro y suite espejo `tests/src/lib/modules/newsletter/NewsletterModule.spec.ts`.
- **`[PROYECTADO]`** Propagación de `correlationIdentifier` y supresión de doble reporte en
  `apps/floripa-dignidade/src/app/api/newsletter/{subscribe,confirm}/route.ts` (**Ola 6.1**) y
  migración de `i18n/` a `FOLDER_PER_LOCALE`.

---

## 6. Dependencias y Flujo de Datos

- **Consume:** `@floripa-dignidade/contracts`, `@floripa-dignidade/environment-validator`,
  `@floripa-dignidade/exceptions`, `@floripa-dignidade/resend-provider`,
  `@floripa-dignidade/shared-utility`, `@floripa-dignidade/telemetry`, `zod`, `@swc/helpers`.
- **Consumido por:** `apps/floripa-dignidade/src/app/api/newsletter/{subscribe,confirm}/route.ts` y
  `tests/src/lib/modules/newsletter/NewsletterModule.spec.ts`.

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos en Ola 5.6

- **Falta de enlace clicable en correo, `409 Conflict` no idempotente, remitente RFC, import
  dinámico de JSON, `TS7053` con `TSupportedLocale`, `ISovereignHeadersResult`,
  `'verificación soberana'`, `> 150` líneas, `platform:isomorphic`, `export *`, versión
  `1.1.1`/`1.2.0` y falta de pruebas espejo:** Todos resueltos al `100%`.

### Mejoras Pendientes (Ola 6.1)

1. **Propagación de `correlationIdentifier` y reporte único en APIs de `apps/floripa-dignidade`:**
   Actualizar `subscribe/route.ts` y `confirm/route.ts` junto con `Handle*GatewayError` en **Ola
   6.1**.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\modules\newsletter
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\tests\src\lib\modules\newsletter\NewsletterModule.spec.ts
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\floripa-dignidade\src\app\api\newsletter
```
