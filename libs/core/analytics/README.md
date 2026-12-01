# `@floripa-dignidade/analytics`

**Versión:** `1.3.1` · **Estándar:** OEDP-V18.1 / ISO/IEC 11179 / ISO/IEC 25010 / LGPD  
**Etiquetas Nx:** `scope:core`, `type:logic`, `platform:web`

Biblioteca cliente no bloqueante encargada de validar eventos de comportamiento ciudadano y métricas
Core Web Vitals (`PAGE_VIEW`, `CLICK`, `SCROLL_DEPTH`, `WEB_VITALS_LCP`, `WEB_VITALS_INP`,
`WEB_VITALS_CLS`), diferir su despacho en ventanas de inactividad del hilo principal y transmitirlos
hacia el gateway Edge `/api/analytics/events`.

---

## Arquitectura del Módulo

```mermaid
flowchart LR
  A[CaptureAnalyticsEvent] -->|AnalyticsEventSchema.safeParse| B{Valido}
  B -->|No| C[EmitAnalyticsSignal REJECTED WARNING]
  B -->|Si| D[ScheduleBackgroundIdleTask]
  D -->|requestIdleCallback o setTimeout| E[TransmitAnalyticsBeacon]
  E -->|sendBeacon Blob JSON o fetch keepalive| F[/api/analytics/events]
  E -->|true| G[EmitAnalyticsSignal DISPATCHED INFO]
  E -->|false| H[EmitAnalyticsSignal FAILED ERROR]
```

### Componentes Principales

- **`CaptureAnalyticsEvent` (`src/lib/captureAnalyticsEvent.ts`):** Orquestador público que resuelve
  correlación (`ResolveCorrelationIdentifier`), valida el payload contra `AnalyticsEventSchema`,
  agenda la ejecución fuera de la ruta crítica de renderizado y verifica el retorno `boolean` de
  `TransmitAnalyticsBeacon` antes de emitir `DISPATCHED` o `FAILED`.
- **`ScheduleBackgroundIdleTask` (`src/lib/logic/atoms/ScheduleBackgroundIdleTask.ts`):** Planifica
  tareas en `requestIdleCallback` (`timeout: 2000 ms`) con respaldo `setTimeout(..., 1)`.
- **`TransmitAnalyticsBeacon` (`src/lib/logic/atoms/TransmitAnalyticsBeacon.ts`):** Despacha hacia
  `POST /api/analytics/events` mediante `navigator.sendBeacon` (priorizando `Blob`
  `application/json` con respaldo `string`) y fallback `fetch(..., { keepalive: true })` con
  `AbortSignal.timeout(5000)`.
- **`EmitAnalyticsSignal` (`src/lib/logic/atoms/EmitAnalyticsSignal.ts`):** Emite trazas
  estructuradas conforme a `TelemetrySignalSchema` validando identificadores mediante
  `ModuleIdentifierSchema.parse` y `OperationCodeSchema.parse`.
- **Contratos (`AnalyticsEvent.schema.ts` e `AnalyticsI18n.schema.ts`):** Exportan
  `AnalyticsEventSchema` (`ZodReadonly<ZodObject>` compatible con `.unwrap()` en el gateway
  receptor, con `capturedAtMilliseconds` `.finite().nonnegative()`), `UserIdentifierSchema` y
  `AnalyticsI18nSchema` (`pt-BR`, `es-ES`, `en-US`).

---

## Privacidad y Seguridad (LGPD)

- En el cliente no se almacenan ni registran payloads completos en logs SRE ante éxito.
- En el gateway receptor (`apps/floripa-dignidade/src/app/api/analytics/events`),
  `SanitizeAnalyticsEventMetadata` aplica un digest irreversible `SHA-256` sobre `userIdentifier` y
  redacta recursivamente claves sensibles antes de persistir en `public.system_telemetry_logs`.

---

## Comandos de Verificación (`pnpm`)

```bash
pnpm exec nx run-many -t lint typecheck --projects=@floripa-dignidade/analytics,@floripa-dignidade/floripa-dignidade --parallel=1
pnpm weaver:build
pnpm audit:workspace
pnpm format:check
```
