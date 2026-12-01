# CONTEXT-communication-providers — Proveedores de Comunicación Transaccional (`libs/core/communication-providers`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `libs/core/communication-providers/resend` _(carpeta vacía `others/`
  retirada en cierre 5/5)_
- **Archivo conceptual:**
  `.docs-projects/libs/core/communication-providers/CONTEXT-communication-providers.md`
- **Paquete:** `@floripa-dignidade/resend-provider` (`v1.1.0` sincronizada en `package.json` y
  `CORE_RESEND_PROVIDER_VERSION`, `private: true`, `type: "module"`, `sideEffects: false`,
  `exports: { ".": "./src/index.ts" }`)
- **Tags Nx:** `scope:core`, `type:data`, `platform:node`
- **Verificación (`pnpm`):**
  - `pnpm exec nx typecheck @floripa-dignidade/resend-provider`
    (`tsc -p libs/core/communication-providers/resend/tsconfig.lib.json --noEmit`)
  - `pnpm exec nx lint @floripa-dignidade/resend-provider` (`@nx/eslint:lint`)
  - `pnpm exec nx build @floripa-dignidade/resend-provider` (`@nx/js:swc` $\rightarrow$
    `dist/libs/core/communication-providers/resend`)
  - `pnpm audit:workspace`
- **Estándares aplicables:** OEDP-V18.1 (Source-First / Clean Paths), ISO/IEC 11179, ISO/IEC 25010
  (Confiabilidad), ISO/IEC 27001, LGPD (Lei 13.709/2018 — enmascaramiento PII de emails en
  telemetría).

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Proveer el adaptador físico de bajo nivel hacia proveedores externos de
  mensajería transaccional (actualmente **Resend** vía SDK `resend ^4.0.0`), validando credenciales
  y carga útil mediante Zod `.safeParse(...)`, acotando llamadas con timeouts SRE explícitos,
  protegiendo PII en telemetría y ejecutando sondas de disponibilidad sin falsos negativos ante
  claves restringidas.
- **Lo que SÍ hace:**
  - Valida la configuración inyectada del proveedor (`securityApiKeySecret` con prefijo `re_` y
    `min(10)`, y `defaultFromAddressLiteral` aceptando correo puro o formato RFC
    `"Nombre <correo>"`) y la carga útil (`TransactionalEmailPayloadSchema`, asunto `5..200` chars).
  - Despacha correos HTML transaccionales vía `Resend.emails.send` bajo timeout SRE de `10_000 ms`
    etiquetando `correlation_identifier` y `tracking_category`, validando configuración mediante
    `.safeParse(...)` -> `ValidationException` sin fugas de secreto.
  - Ofusca la dirección del destinatario (`maskEmailAddressLiteral`: `j***o@dominio.com`) antes de
    emitir señales a `@floripa-dignidade/telemetry` (LGPD).
  - Audita la disponibilidad y autenticación de Resend vía `Resend.domains.list` con timeout SRE de
    `8_000 ms`, validando configuración mediante `.safeParse(...)` sin lanzar excepciones no
    capturadas y reconociendo claves de solo envío (`restricted_api_key`) como estado saludable.
- **Lo que NO hace:**
  - No accede a `process.env` directamente (recibe `IResendConfiguration` desde módulos o apps).
  - No construye plantillas HTML de dominio ni gestiona suscriptores (responsabilidad de
    `libs/modules/newsletter` y `libs/modules/messaging-engine`).
  - No aloja abstracciones vacías multiproveedor (WhatsApp reside en
    `libs/modules/whatsapp/communication-service`).

---

## 3. Convenciones e Invariantes Obligatorios

1. **Aislamiento de credenciales:** Prohibido leer `process.env`; toda credencial ingresa por
   parámetro tipado (`IResendConfiguration`) validado con Zod.
2. **Privacidad LGPD en telemetría:** Ningún correo electrónico de ciudadano puede emitirse en claro
   hacia `system_telemetry_logs`; siempre se enmascara mediante `maskEmailAddressLiteral` antes de
   enviar la señal, y una falla de configuración registra únicamente nombres de campo.
3. **Tolerancia a `restricted_api_key`:** `AuditResendHealthProbe` clasifica como saludable (`true`)
   una clave válida restringida únicamente al envío de correos
   (`error.name === 'restricted_api_key'` o mensaje `'restricted to only send emails'`) y garantiza
   retorno booleano (`Promise<boolean>`) bajo timeout de `8_000 ms`.
4. **Trazabilidad SRE y Timeouts:** Tanto `SendTransactionalEmail` (`10_000 ms`) como
   `AuditResendHealthProbe` (`8_000 ms`) ejecutan dentro de `TraceExecutionTime` y emiten señales
   con `occurrenceTimestampISO`, `correlationIdentifier` (`ResolveCorrelationIdentifier`) y
   `semanticIntentTag`.
5. **Inmutabilidad, Barril Nominal y Source-First:** Esquemas Zod con `.readonly()` y `.describe()`,
   metadatos congelados con `Object.freeze`, exportaciones nominales explícitas en `src/index.ts`
   (cero `export *`), `composite: false`, `noEmit: true`, `verbatimModuleSyntax: true`, cero
   `"references"` en `tsconfig.json`, cero `"outDir"` residual en `tsconfig.lib.json` y
   `tsc --noEmit` en `project.json`.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`9` archivos vigentes)

```text
libs/core/communication-providers/resend/
├── package.json | project.json | README.md | tsconfig.json | tsconfig.lib.json
└── src/
    ├── index.ts                            # Master Barrel nominal (CORE_RESEND_PROVIDER_VERSION = '1.1.0')
    └── lib/
        ├── schemas/
        │   └── ResendEmail.schema.ts       # ResendConfigurationSchema (RFC sender) + TransactionalEmailPayloadSchema (5..200)
        └── logic/atomic/
            ├── SendTransactionalEmail.ts   # Despacho físico (safeParse + timeout 10s + masking PII + excepciones tipadas)
            └── AuditResendHealthProbe.ts   # Sonda SRE domains.list() (safeParse + timeout 8s + restricted_api_key)
```

### 4.2. Ficha Funcional por Aparato

#### A. `resend/src/index.ts` (`38` líneas)

- **Propósito:** Punto único de entrada nominal del paquete bajo `OEDP-V18.1`.
- **Exportaciones nominales:** `CORE_RESEND_PROVIDER_VERSION = '1.1.0'`,
  `ResendConfigurationSchema`, `TransactionalEmailPayloadSchema`, `type IResendConfiguration`,
  `type ITransactionalEmailPayload`, `AuditResendHealthProbe` y `SendTransactionalEmail`.

#### B. `resend/src/lib/schemas/ResendEmail.schema.ts` (`90` líneas)

- **Propósito:** Definir contratos inmutables (`.readonly()`) con `.describe()` y `.trim()` bajo
  `OEDP-V18.1`.
- **Contratos:**
  - `ResendConfigurationSchema`: `securityApiKeySecret` (`startsWith('re_')`, `min(10)`),
    `defaultFromAddressLiteral` (`validateResendSenderAddressAction`: correo puro o
    `"Nombre <correo>"`).
  - `TransactionalEmailPayloadSchema`: `targetRecipientAddressLiteral` (`email()`),
    `emailSubjectLiteral` (`min(5).max(200)`), `emailHtmlContentLiteral` (`min(10)`),
    `trackingCategoryIdentifier` (`min(1)`, `default('GENERAL_NOTIFICATION')`).

#### C. `resend/src/lib/logic/atomic/SendTransactionalEmail.ts` (`269` líneas totales; complejidad `<= 4`)

- **Propósito:** Enviar correo transaccional con validación `.safeParse()`, timeout SRE explícito,
  protección PII y trazabilidad unificada.
- **Entradas:** `providerConfigurationSnapshot: IResendConfiguration`,
  `unvalidatedEmailPayloadSnapshot: unknown`, `correlationIdentifierFallback?: string`.
- **Flujo:** Resuelve `correlationIdentifier` vía `ResolveCorrelationIdentifier` $\rightarrow$
  `validateConfigurationOrThrowAction` (`safeParse`; emite `CRITICAL` sin secretos y lanza
  `ValidationException('CONFIGURACION_PROVEEDOR_RESEND_INVALIDA')` si falla) $\rightarrow$
  `TraceExecutionTime` (`EMAIL_TRANSMISSION_OPERATION`) $\rightarrow$ valida payload (`safeParse`,
  lanza `ValidationException('CONTRATO_CARGA_UTIL_CORREO_INVALIDO')` si falla) $\rightarrow$
  enmascara email $\rightarrow$ `executeEmailSendWithTimeoutAction` (`Promise.race` `10_000 ms` con
  `clearTimeout`) $\rightarrow$ emite `INFO` (`EMAIL_DISPATCH_SUCCESS`) y retorna
  `data.id || 'SUCCESS_SIGNAL'`.
- **Errores:** Ante fallo del SDK, timeout o excepción de red, emite `CRITICAL`
  (`RESEND_API_COMMUNICATION_FAILURE`) con email enmascarado y lanza
  `InternalSystemException('FALLO_DE_TRANSMISION_EXTERNA')`.

#### D. `resend/src/lib/logic/atomic/AuditResendHealthProbe.ts` (`244` líneas totales; complejidad `<= 4`)

- **Propósito:** Verificar autenticación y disponibilidad de Resend sin falsos negativos por
  permisos mínimos ni excepciones no capturadas.
- **Entradas:** `providerConfigurationSnapshot: IResendConfiguration`,
  `correlationIdentifierFallback?: string`.
- **Flujo:** Resuelve `correlationIdentifier` vía `ResolveCorrelationIdentifier` $\rightarrow$
  valida configuración con `ResendConfigurationSchema.safeParse(...)` (si falla emite `CRITICAL`
  `INVALID_RESEND_CONFIGURATION` sin exponer secretos y retorna `false`) $\rightarrow$
  `TraceExecutionTime` (`HEALTH_CHECK_PROBE_OPERATION`) $\rightarrow$
  `executeDomainsListWithTimeoutAction` (`Promise.race` `8_000 ms` con `clearTimeout`) $\rightarrow$
  `evaluateResendProbeOutcomeAction`:
  - Datos presentes $\rightarrow$ `INFO` (`EXTERNAL_PROVIDER_HEALTH_NOMINAL`) $\rightarrow$ `true`.
  - Error `restricted_api_key` $\rightarrow$ `INFO` (`EXTERNAL_PROVIDER_RESTRICTED_KEY_NOMINAL`)
    $\rightarrow$ `true`.
  - Otro error, timeout o excepción $\rightarrow$ `CRITICAL` (`EXTERNAL_PROVIDER_HEALTH_DOWN`)
    $\rightarrow$ `false`.

#### E. Manifiestos, Configuración TS/Nx y Documentación (`package.json`, `project.json`, `tsconfig*.json`, `README.md`)

- Nivelados a `v1.1.0`, _Source-First_ puro (`--noEmit`, cero `"references"`, cero `"outDir"`, cero
  metáforas heredadas) y `README.md` bajo `OEDP-V18.1` con diagrama `mermaid`.

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** **Ola 2.5 (`5/5`) completada:**
  - `ResendEmail.schema.ts` nivelado a `OEDP-V18.1` (soporte RFC sender y asunto `5..200`).
  - `AuditResendHealthProbe.ts` (`safeParse` controlado, `ResolveCorrelationIdentifier`, `.parse()`
    sin casteos `as` y timeout `8_000 ms`).
  - `SendTransactionalEmail.ts` (`safeParse` -> `ValidationException`,
    `ResolveCorrelationIdentifier`, `.parse()` sin casteos `as` y timeout `10_000 ms`).
  - `src/index.ts` con exportaciones nominales explícitas y
    `CORE_RESEND_PROVIDER_VERSION = '1.1.0'`.
  - `package.json`, `project.json` (`--noEmit`), `tsconfig*.json` (_Source-First_ puro), `README.md`
    (`OEDP-V18.1`) y retiro de carpeta vacía `others/`.
- **`[IMPLEMENTADO]`** Consumidor activo `DispatchNewsletterVerification.ts`
  (`libs/modules/newsletter`).
- **`[PROYECTADO]`** Evaluación opcional de silo `i18n/` (`ADR 0030`) si se requiere localizar
  trazas operativas y pruebas espejo en `tests/src/lib/core/communication-providers/`.

---

## 6. Dependencias y Flujo de Datos

- **Consume:**
  - `@floripa-dignidade/exceptions` (`InternalSystemException`, `ValidationException`)
  - `@floripa-dignidade/telemetry` (`EmitTelemetrySignal`, `ModuleIdentifierSchema`,
    `OperationCodeSchema`, `ResolveCorrelationIdentifier`, `TraceExecutionTime`, tipos)
  - `resend` (`^4.0.0`), `zod`, `@swc/helpers`
- **Consumido por:** `libs/modules/newsletter` (`DispatchNewsletterVerification.ts` $\rightarrow$
  `SendTransactionalEmail`), y proyectado para `libs/modules/messaging-engine`,
  `libs/engines/health-monitor` y rutas servidor en `apps/floripa-dignidade` (`platform:node`).

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos en Ola 2.5 (`5/5` Aparatos — Cierre Completado)

- **Validación de remitente RFC, cota de asunto y purga léxica en `ResendEmail.schema.ts`** (Aparato
  1).
- **Validación `safeParse` contenida, `ResolveCorrelationIdentifier`, purga de casteos `as` y
  timeout SRE `8_000 ms` en `AuditResendHealthProbe.ts`** (Aparato 2).
- **Validación `safeParse` -> `ValidationException`, `ResolveCorrelationIdentifier`, purga de
  casteos `as`, purga de `"ADUANA DE ADN"` y timeout SRE `10_000 ms` en
  `SendTransactionalEmail.ts`** (Aparato 3).
- **Exportaciones nominales explícitas, `CORE_RESEND_PROVIDER_VERSION` y TSDoc `OEDP-V18.1` en
  `src/index.ts`** (Aparato 4).
- **Manifiestos (`package.json`, `project.json` `--noEmit`), `tsconfig*.json` (_Source-First_ puro),
  creación de `README.md` (`OEDP-V18.1`) y retiro de carpeta vacía `others/`** (Aparato 5).

### Mejoras Pendientes (Opcionales / Ciclo QA)

1. **Pruebas unitarias espejo en `tests/` (`Ola 6.3`):**
   - _Propuesta gradual:_ Añadir especificaciones `.spec.ts` para `AuditResendHealthProbe`
     (`restricted_api_key`, timeout `8_000 ms`, configuración inválida) y `SendTransactionalEmail`
     (validación RFC sender, timeout `10_000 ms`, masking PII) bajo `@floripa-dignidade/qa-mirror`.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

Para auditar o modificar este paquete junto con su consumidor activo desde
`_granular-snapshoots/targets-list.txt` (`pnpm run granular`):

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\core\communication-providers\resend
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\modules\newsletter\src\lib\logic\atomic\DispatchNewsletterVerification.ts
```
