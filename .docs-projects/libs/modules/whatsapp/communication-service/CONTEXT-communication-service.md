# CONTEXT-communication-service — Gateway Criptográfico y Triaje WhatsApp Cloud API (`libs/modules/whatsapp/communication-service`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `libs/modules/whatsapp/communication-service`
- **Archivo conceptual:**
  `.docs-projects/libs/modules/whatsapp/communication-service/CONTEXT-communication-service.md`
- **Paquete:** `@floripa-dignidade/whatsapp-communication-service` (`v1.3.0` sincronizada en
  `package.json` y `MODULE_WHATSAPP_SERVICE_VERSION`, `private: true`, `type: "module"`,
  `sideEffects: false`,
  `exports: { ".": { "types": "./src/index.ts", "import": "./src/index.ts", "default": "./src/index.ts" } }`)
- **Tags Nx:** `scope:modules`, `type:logic`, `platform:isomorphic`
- **Verificación (`pnpm`):**
  - `pnpm exec nx run-many -t lint typecheck build --projects=@floripa-dignidade/whatsapp-communication-service --parallel=1`
  - `pnpm test:unit` (suite espejo en
    `tests/src/lib/modules/whatsapp/WhatsAppCommunicationServiceModule.spec.ts`)
  - `pnpm audit:workspace` · `pnpm weaver:build`
- **Estándares aplicables:** OEDP-V18.1 (Source-First / Clean Paths / Web Crypto Isomórfico), ADR
  0030 (`FOLDER_PER_LOCALE`), ISO/IEC 27001 (HMAC-SHA256 en tiempo constante), ISO/IEC 11179,
  ISO/IEC 25010, LGPD (Lei 13.709/2018).

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Autenticar criptográficamente webhooks entrantes de Meta
  (`X-Hub-Signature-256` mediante Web Crypto API) y ejecutar la validación estructural,
  clasificación funcional en subsistemas destino, enmascaramiento telefónico E.164 (LGPD) y
  trazabilidad SRE de mensajes (`messages[]`) y estados (`statuses[]`).
- **Lo que SÍ hace:**
  - Verifica firmas `X-Hub-Signature-256` vía `globalThis.crypto.subtle.verify` sin `as string`
    (`ValidateMetaSignature` + `ValidateMetaSignatureTelemetry`).
  - Valida mensajes (`WhatsAppWebhook.schema.ts` + `WhatsAppMessageContentSchemas.schema.ts`) con
    cobertura completa incluyendo `contacts`, `order` y `system`.
  - Enmascara teléfonos E.164 mediante `MaskSensitivePhoneIdentifier` (`+554****66`) en mensajes y
    actualizaciones de entrega (LGPD).
  - Reporta y contabiliza estados inválidos dentro de `Promise.allSettled`
    (`ProcessWhatsAppChangeValue` $\rightarrow$ `UpdateMessageTraceStatus` $\rightarrow$
    `NormalizeWhatsAppDeliveryStatus`) propagando `correlationIdentifier`.
  - Consume diccionarios `FOLDER_PER_LOCALE` (`ResolveWhatsAppDictionary`) y elimina el stub
    residual `whatsapp-communication-service.ts`.
- **Lo que NO hace:**
  - No realiza envíos salientes hacia Meta Cloud API ni descarga multimedia hacia `media-vault`.
  - No modifica `apps/floripa-dignidade/src/app/api/whatsapp/webhook/` en esta ola (**Ola 6.1**).

---

## 3. Convenciones e Invariantes Obligatorios

1. **Enmascaramiento Telefónico LGPD:** Todo E.164 en telemetría usa `MaskSensitivePhoneIdentifier`.
2. **Aislamiento y Visibilidad de Fallos (`Promise.allSettled`):** Ningún estado inválido se
   descarta en silencio; todo rechazo suma en `failedItemsQuantity` y emite `WARNING`.
3. **Verificación Criptográfica Isomórfica:** Cero `node:crypto`, cero `Buffer` y cero casteos `as`.
4. **Source-First Puro (`OEDP-V18.1`):** Archivos `<= 150` líneas, barril nominal `v1.3.0` sin
   `export *`, `--noEmit` en `project.json` y `tsconfig*.json` limpio.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`27` archivos tras retiro de stub y adición de 3 átomos)

```text
libs/modules/whatsapp/communication-service/
├── package.json | project.json | README.md | tsconfig.json | tsconfig.lib.json
└── src/
    ├── index.ts                                                # Master Barrel nominal (v1.3.0)
    └── lib/
        ├── schemas/{WhatsAppMessageContentSchemas, WhatsAppWebhook}.schema.ts
        ├── i18n/{WhatsAppCommunicationI18n.schema.ts, ResolveWhatsAppDictionary.ts, {pt-BR, es-ES, en-US}/whatsapp.json}
        └── logic/
            ├── orchestrators/{ProcessIncomingWhatsAppEvent, ProcessWhatsAppChangeValue}.ts
            └── atomic/
                ├── schemas/{ValidateMetaSignature, WhatsAppMessageClassification, WhatsAppStatusUpdate}.schema.ts
                └── {ClassifyWhatsAppMessagePayload, HandleIndividualWhatsAppMessage, MaskSensitivePhoneIdentifier, NormalizeWhatsAppDeliveryStatus, ParseMetaSignatureHeader, UpdateMessageTraceStatus, ValidateMetaSignature, ValidateMetaSignatureTelemetry, VerifyHmacSha256Signature}.ts
```

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** **Ola 5.7 (`@floripa-dignidade/whatsapp-communication-service`) completada:**
  - Migración a `MaskSensitivePhoneIdentifier` y retiro de `@floripa-dignidade/shared-utility` en
    `package.json`.
  - Eliminación del descarte silencioso en `ProcessWhatsAppChangeValue.ts` y propagación de
    `correlationIdentifier` a `NormalizeWhatsAppDeliveryStatus.ts`.
  - Subesquemas `contacts`, `order` y `system` en `WhatsAppMessageContentSchemas.schema.ts`,
    `.readonly()` completo en `WhatsAppStatusUpdate.schema.ts`, resolución i18n vía
    `ResolveWhatsAppDictionary.ts`, eliminación de `as string` en `ValidateMetaSignature.ts` y
    atomización `<= 150` líneas en todo el módulo.
  - Retiro del stub `whatsapp-communication-service.ts`, sincronía `v1.3.0`, `README.md` y suite
    espejo `tests/src/lib/modules/whatsapp/WhatsAppCommunicationServiceModule.spec.ts`.
- **`[PROYECTADO]`** `timingSafeEqual` en `ValidateWhatsAppHandshake.ts` + propagación de
  correlación en `apps/floripa-dignidade/src/app/api/whatsapp/webhook/` (**Ola 6.1**) y descarga
  multimedia hacia `PersistMultimediaEvidence`.

---

## 6. Dependencias y Flujo de Datos

- **Consume:** `@floripa-dignidade/contracts`, `@floripa-dignidade/environment-validator`,
  `@floripa-dignidade/exceptions`, `@floripa-dignidade/telemetry`, `zod`, `@swc/helpers`.
- **Consumido por:**
  `apps/floripa-dignidade/src/app/api/whatsapp/webhook/logic/ProcessWhatsAppWebhookPostRequest.ts` y
  `tests/src/lib/modules/whatsapp/WhatsAppCommunicationServiceModule.spec.ts`.

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos en Ola 5.7

- **Masking `'BRAZILIAN_DOCUMENT'` en teléfonos E.164, descarte silencioso en
  `ProcessWhatsAppChangeValue`, correlación aislada en `NormalizeWhatsAppDeliveryStatus`,
  subesquemas faltantes, stub residual, `i18n/` desconectado, `> 150` líneas, `as string`,
  `EXECUTE_WEBHOOK_SWARM_ORCHESTRATION`, versión `1.2.2`/`1.3.0` y falta de pruebas espejo:**
  Resueltos al `100%`.

### Mejoras Pendientes (Ola 6.1)

1. **Webhook en `apps/floripa-dignidade` (`ValidateWhatsAppHandshake.ts` y `route.ts`):** Reemplazar
   `===` por `timingSafeEqual` y propagar `correlationIdentifier` en **Ola 6.1**.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\modules\whatsapp\communication-service
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\tests\src\lib\modules\whatsapp\WhatsAppCommunicationServiceModule.spec.ts
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\apps\floripa-dignidade\src\app\api\whatsapp\webhook
```
