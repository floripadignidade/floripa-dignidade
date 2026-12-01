# `@floripa-dignidade/whatsapp-communication-service`

Módulo isomórfico de autenticación criptográfica y triaje concurrente para webhooks de **Meta
WhatsApp Business Cloud API** (`OEDP-V18.1` / `ADR 0030` / `LGPD`).

## Arquitectura y Flujo de Datos

```mermaid
flowchart LR
  Webhook[POST /api/whatsapp/webhook] --> Verify[ValidateMetaSignature Web Crypto]
  Verify --> Event[ProcessIncomingWhatsAppEvent]
  Event --> Change[ProcessWhatsAppChangeValue Promise.allSettled]
  Change --> Msg[HandleIndividualWhatsAppMessage + MaskSensitivePhoneIdentifier]
  Msg --> Classify[ClassifyWhatsAppMessagePayload 5 subsistemas]
  Change --> Status[UpdateMessageTraceStatus + NormalizeWhatsAppDeliveryStatus]

  Capacidades Principales
Autenticación Web Crypto (ValidateMetaSignature): Verifica X-Hub-Signature-256 en tiempo
constante vía globalThis.crypto.subtle.verify sobre texto o bytes crudos, compatible con Edge y
Node.js.
Privacidad Telefónica LGPD (MaskSensitivePhoneIdentifier): Enmascara números E.164
(+554****66) antes de emitir telemetría SRE.
Resiliencia en Lotes (ProcessWhatsAppChangeValue): Procesa messages[] y statuses[] vía
Promise.allSettled, aislando y reportando estados inválidos sin abortar el lote completo.
Internacionalización FOLDER_PER_LOCALE (ADR 0030): ResolveWhatsAppDictionary valida y
resuelve diccionarios en pt-BR, es-ES y en-US.
Comandos de Verificación (pnpm)
Bash
pnpm exec nx run-many -t lint typecheck build --projects=@floripa-dignidade/whatsapp-communication-service --parallel=1
pnpm test:unit
pnpm weaver:build
```
