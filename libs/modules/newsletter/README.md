# `@floripa-dignidade/newsletter`

Módulo institucional de captación ciudadana y verificación **Double Opt-In** para el boletín
informativo del ecosistema **Floripa Dignidade** (`OEDP-V18.1` / `ADR 0030` / `LGPD`).

## Arquitectura y Flujo de Datos

```mermaid
flowchart LR
  Subscribe[ProcessNewsletterSubscriptionRequest] --> Validate[NewsletterSubscriptionRequestSchema + LGPD]
  Validate --> Save[SavePendingSubscriptionToSupabase]
  Save --> Insert[InsertPendingSubscriberRecord]
  Insert -- 409 --> Conflict[ResolveExistingSubscriberConflict]
  Conflict -- PENDING / UNSUBSCRIBED --> Dispatch[DispatchNewsletterVerification]
  Insert -- CREATED --> Dispatch
  Dispatch --> Template[GenerateDoubleOptInEmailHtml Link + Token]
  Template --> Resend[SendTransactionalEmail]
  Confirm[ActivateCloudSubscription] --> Patch[ExecuteCloudActivationRequest PATCH ACTIVE]


Capacidades Principales
Enlace Clicable Double Opt-In: GenerateDoubleOptInEmailHtml incluye un botón de acción
accesible (WCAG AAA) apuntando a /api/newsletter/confirm?token=...&locale=... junto al código de
respaldo.
Idempotencia Ante Reintentos (409 Conflict): ResolveExistingSubscriberConflict rota el
token si el suscriptor sigue PENDING_VERIFICATION o UNSUBSCRIBED, y omite reenvío sin filtrar
estado si ya es ACTIVE.
Diccionarios Estáticos Resilientes: LoadNewsletterLinguisticDictionary valida en tiempo de
carga los diccionarios pt-BR, es-ES y en-US sin importaciones dinámicas frágiles para
Turbopack/Edge.
Comandos de Verificación (pnpm)
Bash
pnpm exec nx run-many -t lint typecheck build --projects=@floripa-dignidade/newsletter --parallel=1
pnpm test:unit
pnpm weaver:build
```
