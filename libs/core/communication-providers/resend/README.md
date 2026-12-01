# `@floripa-dignidade/resend-provider`

**Versión:** `1.1.0` · **Estándar:** OEDP-V18.1 / ISO/IEC 11179 / ISO/IEC 25010 / ISO/IEC 27001 /
LGPD  
**Etiquetas Nx:** `scope:core`, `type:data`, `platform:node`

Adaptador de infraestructura de bajo nivel en Node.js encargado de ejecutar transmisiones de correos
electrónicos transaccionales y sondas de disponibilidad SRE contra el proveedor **Resend**
(`resend ^4.0.0`), validando credenciales y cargas útiles mediante Zod `.safeParse(...)`, acotando
llamadas con timeouts explícitos y protegiendo la privacidad ciudadana (LGPD) en telemetría.

---

## Arquitectura del Módulo

```mermaid
flowchart LR
  A[SendTransactionalEmail] -->|ResendConfigurationSchema.safeParse| B{Config Valida}
  B -->|No| C[CRITICAL + ValidationException]
  B -->|Si| D[TransactionalEmailPayloadSchema.safeParse]
  D -->|No| E[ValidationException]
  D -->|Si| F[MaskEmailAddress + Timeout 10s]
  F -->|Resend.emails.send| G[EmitTelemetrySignal INFO o CRITICAL]

  H[AuditResendHealthProbe] -->|ResendConfigurationSchema.safeParse| I{Config Valida}
  I -->|No| J[CRITICAL + false]
  I -->|Si| K[Resend.domains.list Timeout 8s]
  K -->|Datos o restricted_api_key| L[INFO + true]
  K -->|Fallo o Timeout| M[CRITICAL + false]
```

### Componentes Principales

- **`SendTransactionalEmail` (`src/lib/logic/atomic/SendTransactionalEmail.ts`):** Valida
  configuración y carga útil mediante `.safeParse(...)`, enmascara la dirección de destino antes de
  emitir trazas, ejecuta `Resend.emails.send` bajo timeout SRE de `10_000 ms` etiquetando
  `correlation_identifier` y `tracking_category`, y propaga `ValidationException` o
  `InternalSystemException`.
- **`AuditResendHealthProbe` (`src/lib/logic/atomic/AuditResendHealthProbe.ts`):** Valida la
  configuración sin excepciones no capturadas (retornando `false` ante fallo), consulta
  `Resend.domains.list` bajo timeout SRE de `8_000 ms` y reconoce claves de solo envío
  (`restricted_api_key`) como operacionales (`true`).
- **Contratos (`src/lib/schemas/ResendEmail.schema.ts`):** Exportan `ResendConfigurationSchema`
  (soporta correo puro y formato RFC `"Nombre <correo>"`) y `TransactionalEmailPayloadSchema`
  (asunto `5..200` caracteres).
- **Barril Nominal (`src/index.ts`):** Exporta nominalmente `CORE_RESEND_PROVIDER_VERSION`, los
  esquemas/tipos y ambos átomos operativos.

---

## Privacidad y Seguridad (LGPD)

- El módulo nunca accede directamente a `process.env`; recibe `IResendConfiguration` validada desde
  su invocador.
- Ante errores de configuración, las señales `CRITICAL` registran únicamente los nombres de campos
  comprometidos sin exponer `securityApiKeySecret`.
- Toda dirección de correo electrónico destinataria se ofusca (`j***o@dominio.com`) antes de emitir
  señales hacia `@floripa-dignidade/telemetry`.

---

## Comandos de Verificación (`pnpm`)

```bash
pnpm exec nx run-many -t lint typecheck --projects=@floripa-dignidade/resend-provider,@floripa-dignidade/newsletter --parallel=1
pnpm audit:workspace
pnpm format:check
```
