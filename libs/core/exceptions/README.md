# `@floripa-dignidade/exceptions` — Motor Central de Excepciones y Mapeo RFC 9110

**Versión:** `1.3.2` (`OEDP-V18.1` — _Source-First_ & _Clean Paths_)  
**Capa Arquitectónica:** Capa 0 (`scope:core`, `type:logic`, `platform:isomorphic`)  
**Propósito:** Taxonomía oficial de códigos de error, captura forense inmutable de contexto en el
punto de fallo y traducción determinista de códigos HTTP (RFC 9110) a excepciones tipadas.

---

## 1. Principios de Diseño

- **Isomorfismo estricto:** Compila con `lib: ["ES2022"]` y `types: ["node"]`, sin dependencias de
  DOM ni de otros workspaces `@floripa-dignidade/*` (única dependencia externa: `zod`). Invoca
  `Error.captureStackTrace` bajo guardia segura para compatibilidad con Vercel Edge Runtime,
  Node.js, Web Workers y navegadores.
- **Inmutabilidad forense:** `GlobalBaseException` sella `runtimeContextSnapshot` mediante
  `Object.freeze(...)` preservando las claves reservadas del núcleo.
- **Trazabilidad normalizada (`ISO/IEC 11179`):** Todo contrato de excepción garantiza
  `operationalErrorCodeLiteral` (`ErrorCode` branded), `httpStatusCodeNumeric` (`400..599`),
  `occurrenceTimestampISO` (ISO 8601) y `runtimeContextSnapshot`.

---

## 2. Catálogo de Aparatos (`src/`)

- **`src/index.ts`:** Barril público (`CORE_EXCEPTIONS_VERSION = '1.3.2'`), esquemas Zod, clases de
  excepción, `MapHttpErrorToException` y `type TExtendedHttpErrorCategoryLiteral`.
- **`src/lib/schemas/Exception.schema.ts`:**
  - `ErrorCodeSchema` (Branded `'ErrorCode'`, `10` códigos): `VALIDATION_FAILED`,
    `UNAUTHORIZED_ACCESS`, `INTERNAL_SYSTEM_FAILURE`, `RESOURCE_NOT_FOUND`,
    `EXTERNAL_SERVICE_TIMEOUT`, `INFRASTRUCTURE_BOOTSTRAP_FAULT`,
    `CRYPTOGRAPHIC_SIGNATURE_MISMATCH`, `PAYLOAD_TOO_LARGE`, `RATE_LIMIT_EXCEEDED`,
    `CONFLICT_DUPLICATE_RESOURCE`.
  - `RuntimeSnapshotSchema` y `ExceptionContractSchema` (`.readonly()`).
- **`src/lib/codes/`:**
  - `GlobalBaseException`: clase base abstracta con sello `Object.freeze`.
  - `ValidationException`: falla de contrato o cliente (`HTTP 400`, `VALIDATION_FAILED`).
  - `InternalSystemException`: falla crítica de infraestructura o servidor (`HTTP 500`,
    `INTERNAL_SYSTEM_FAILURE`).
- **`src/lib/mappers/MapHttpErrorToException.ts`:** Traductor RFC 9110 (`complexity <= 4`) que
  clasifica estados HTTP `4xx`/`5xx` en `7` categorías (`TExtendedHttpErrorCategoryLiteral`) y
  enriquece `runtimeContextSnapshot` con `originalHttpStatusCodeNumeric`, `errorCategoryLiteral` y
  `errorFamilyLiteral`.
- **`src/lib/i18n/`:** `ExceptionsI18n.schema.ts` y diccionarios trilingües (`pt-BR.json`,
  `es-ES.json`, `en-US.json`) con cobertura `10/10` sobre `ErrorCodeSchema`.

---

## 3. Verificación (`pnpm`)

```bash
pnpm exec nx run-many -t lint typecheck --projects=@floripa-dignidade/exceptions,@floripa-dignidade/qa-mirror --parallel=1
pnpm exec nx test @floripa-dignidade/qa-mirror --testPathPatterns=GlobalBaseException.spec.ts
pnpm weaver:build
```

---

## 4. Mejoras Futuras e Implementación Gradual

1. **Subclases HTTP especializadas:** Evaluar subclases dedicadas sobre `GlobalBaseException` para
   `401/403`, `404`, `409`, `429` y `504` sin romper compatibilidad `instanceof` en consumidores
   actuales de `ValidationException` / `InternalSystemException`.
2. **Migración lingüística `ADR 0030`:** Convertir `src/lib/i18n/` desde archivos planos hacia
   `i18n/<bcp47>/exceptions.json` de forma coordinada con el Portal.
3. **Higiene TSDoc heredada:** Depurar comentarios internos heredados en `Exception.schema.ts` y
   `src/lib/codes/*.ts` en futuras iteraciones de mantenimiento.
