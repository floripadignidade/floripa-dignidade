# `@floripa-dignidade/environment-validator`

**Versión:** `1.3.1` · **Estándar:** OEDP-V18.1 / ISO/IEC 11179 / ISO/IEC 25010 / ISO/IEC 27001  
**Etiquetas Nx:** `scope:core`, `type:logic`, `platform:isomorphic`

Biblioteca central encargada de aislar el acceso a `process.env` y validar de forma preventiva
(_Fail-Fast_) el contrato completo de variables de entorno y secretos de infraestructura antes de
habilitar el arranque o las transacciones críticas del ecosistema **Floripa Dignidade**.

---

## Arquitectura del Módulo

```mermaid
flowchart LR
  A[GatherEnvironmentMetadata] -->|Snapshot congelado + CorrelationIdentifier| B[ValidateEnvironmentContract]
  B -->|EnvironmentSchema.safeParse| C{Resultado}
  C -->|Valido| D[EmitTelemetrySignal INFO + IEnvironmentVariables]
  C -->|Invalido| E[ReportEnvironmentIntegrityViolation]
  E -->|Claves fallidas sin exponer secretos| F[EmitTelemetrySignal CRITICAL + InternalSystemException]
```

### Componentes Principales

- **`ValidateEnvironmentContract` (`src/lib/logic/ValidateEnvironmentContract.ts`):** Orquestador
  _Fail-Fast_ ejecutado bajo `TraceExecutionTime`. Resuelve la correlación distribuida mediante
  `ResolveCorrelationIdentifier`, captura el entorno con `GatherEnvironmentMetadata` y valida contra
  `EnvironmentSchema`. Mantiene el puente `@deprecated ValidateEnvironmentAduana` en
  `ValidateEnvironmentAduana.ts` para retrocompatibilidad transicional.
- **`GatherEnvironmentMetadata` (`src/lib/logic/GatherEnvironmentMetadata.ts`):** Sensor isomórfico
  pasivo que lee `process.env` (o `globalThis.process?.env ?? {}`) y retorna un snapshot sellado
  mediante `Object.freeze(...)`.
- **`ReportEnvironmentIntegrityViolation`
  (`src/lib/logic/atomic/ReportEnvironmentIntegrityViolation.ts`):** Extrae exclusivamente los
  nombres de clave inválidos (`flatten().fieldErrors`), emite señal `CRITICAL` congelada y aborta el
  arranque lanzando `InternalSystemException`.
- **`EnvironmentTokens.schema.ts`:** Define `16` tipos nominales (_Branded Types_) con `.trim()` y
  `.describe()`, cumplimiento HTTPS/TLS (`ADR 0015`), soporte para `postgresql://` / `postgres://`,
  claves Gemini (`AIza*` / `AQ.*`), Hugging Face (`hf_*`), Resend (`re_*`) y
  `EmergencySecurityTokenSchema` (con alias `@deprecated SovereignEmergencyTokenSchema`).
- **`Environment.schema.ts`:** Compone `EnvironmentSchema` (`.readonly()`) cubriendo `23` claves:
  - `12` obligatorias sin valor por defecto (`RESEND_*`, `SUPABASE_*`, `DATABASE_URL`, `S3_*`,
    `PAYLOAD_SECRET`, `WHATSAPP_*`, `NEXT_PUBLIC_SITE_URL`).
  - `2` en transición dual obligatoria al menos una: `EMERGENCY_SECURITY_TOKEN` (canónico) y
    `@deprecated SOVEREIGN_EMERGENCY_TOKEN`, normalizadas en salida a `TEmergencySecurityToken`.
  - `3` con valor por defecto (`S3_REGION='sa-east-1'`, `S3_BUCKET='media-vault'`,
    `NODE_ENV='development'`).
  - `6` opcionales (`DIRECT_DATABASE_URL`, `SUPABASE_DB_ROOT_CERT_PEM`, `NX_CLOUD_ACCESS_TOKEN`,
    `GOOGLE_GEMINI_API_KEY`, `HUGGING_FACE_API_TOKEN`, `HUGGING_FACE_MODEL_URL`) con validación
    `.refine()` que exige al menos un proveedor de IA activo.
- **`src/lib/i18n/`:** Diccionarios en `pt-BR`, `es-ES` y `en-US` validados por
  `EnvironmentLinguisticDictionarySchema`.

---

## Seguridad y Privacidad

1. **Cero exposición de secretos:** Los reportes de fallo registran únicamente nombres de variables
   y códigos estructurales Zod, nunca valores reales de credenciales.
2. **Inmutabilidad:** Los metadatos de entorno, resultados de validación y payloads telemétricos se
   sellan con `Object.freeze(...)` y contratos `.readonly()`.
3. **Doctrina Source-First:** Compilación verificada sin emisión intermedia (`noEmit: true`,
   `composite: false`) y consumo exclusivo a través de `src/index.ts`.

---

## Comandos de Verificación (`pnpm`)

```bash
pnpm exec nx run-many -t lint typecheck --projects=@floripa-dignidade/environment-validator --parallel=1
pnpm weaver:build
pnpm audit:workspace
pnpm format:check
```
