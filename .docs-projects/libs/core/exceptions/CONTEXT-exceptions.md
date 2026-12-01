# CONTEXT-exceptions — Motor Central de Excepciones (`libs/core/exceptions`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `libs/core/exceptions`
- **Archivo conceptual:** `.docs-projects/libs/core/exceptions/CONTEXT-exceptions.md`
- **Paquete:** `@floripa-dignidade/exceptions` (`v1.3.2` sincronizada en `package.json` y
  `src/index.ts`, `private: true`, `type: "module"`, `sideEffects: false`,
  `exports: { ".": "./src/index.ts" }`)
- **Tags Nx:** `scope:core`, `type:logic`, `platform:isomorphic`
- **Verificación (`pnpm`):**
  - `pnpm exec nx typecheck @floripa-dignidade/exceptions`
  - `pnpm exec nx lint @floripa-dignidade/exceptions`
  - `pnpm audit:workspace` · `pnpm weaver:build`
  - Prueba unitaria asociada: `tests/src/lib/core/exceptions/GlobalBaseException.spec.ts`
- **Estándares aplicables:** OEDP-V18.1 (Source-First / Clean Paths), ADR 0014 (Atomicidad), ADR
  0030 (i18n), ISO/IEC 11179, ISO/IEC 25010, RFC 9110.

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Definir la taxonomía oficial de errores del ecosistema, garantizar la
  captura forense inmutable en el punto de fallo y traducir códigos HTTP (RFC 9110) a excepciones
  tipadas de dominio.
- **Lo que SÍ hace:**
  - Define los contratos Zod `ErrorCodeSchema` (`10` códigos con Branded Type),
    `RuntimeSnapshotSchema` y `ExceptionContractSchema`.
  - Provee la clase abstracta `GlobalBaseException` y sus subclases `ValidationException` (`400`) e
    `InternalSystemException` (`500`).
  - Traduce códigos HTTP `4xx`/`5xx` mediante `MapHttpErrorToException` con complejidad ciclomática
    acotada (`4`) y expone `TExtendedHttpErrorCategoryLiteral`.
  - Mantiene el diccionario i18n completo (`pt-BR`, `es-ES`, `en-US`) con cobertura `10/10` sobre
    todos los códigos de `ErrorCodeSchema`.
- **Lo que NO hace:**
  - No transmite telemetría ni persiste logs en red/disco (responsabilidad de
    `@floripa-dignidade/telemetry`).
  - No depende de otros paquetes `@floripa-dignidade/*` ni de APIs exclusivas de DOM o Node.js
    (`Error.captureStackTrace` se invoca bajo guardia segura para Edge Runtimes).

---

## 3. Convenciones e Invariantes Obligatorios

1. **Inmutabilidad forense (`GlobalBaseException`):** `runtimeContextSnapshot` se sella con
   `Object.freeze(...)` inyectando obligatoriamente `exceptionIdentifierLiteral`,
   `operationalErrorCodeLiteral`, `httpStatusCodeNumeric` y `occurrenceTimestampISO` (ISO 8601).
2. **Isomorfismo puro (`lib: ["ES2022"]`):** Cero APIs de navegador (`DOM`) y cero importaciones de
   otros workspaces; apto para Node.js, Edge Runtime, Workers y cliente.
3. **Nomenclatura ISO/IEC 11179 en contrato público:** Propiedades nominales
   (`operationalErrorCodeLiteral`, `httpStatusCodeNumeric`, `occurrenceTimestampISO`,
   `runtimeContextSnapshot`) y cero abreviaturas.
4. **Complejidad ciclomática acotada:** `MapHttpErrorToException` usa la tabla indexada
   `Object.freeze(...)` (`HTTP_ERROR_STATUS_TO_CATEGORY_MAPPING`) evitando `switch` extensos.
5. **Source-First y Clean Paths:** `tsconfig.json` y `tsconfig.lib.json` fijan `composite: false`,
   `noEmit: true`, `declaration: false`, `verbatimModuleSyntax: true`, `"references": []` e
   `"include": ["src/**/*.ts", "src/**/*.json"]`; el consumo externo entra exclusivamente por
   `src/index.ts`.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico

```text
libs/core/exceptions/
├── package.json | project.json | README.md | tsconfig.json | tsconfig.lib.json
└── src/
    ├── index.ts                                   # Master Barrel (v1.3.2 + TExtendedHttpErrorCategoryLiteral)
    └── lib/
        ├── schemas/
        │   └── Exception.schema.ts                # ErrorCodeSchema (10), RuntimeSnapshotSchema, ExceptionContractSchema
        ├── codes/
        │   ├── GlobalBaseException.ts             # Clase base abstracta (Object.freeze + stack V8 seguro)
        │   ├── ValidationException.ts             # Subclase HTTP 400 ('VALIDATION_FAILED')
        │   └── InternalSystemException.ts         # Subclase HTTP 500 ('INTERNAL_SYSTEM_FAILURE')
        ├── mappers/
        │   └── MapHttpErrorToException.ts         # Traductor RFC 9110 -> ValidationException | InternalSystemException
        └── i18n/
            ├── ExceptionsI18n.schema.ts           # Contrato Zod para localizedErrorMessagesMapping (10/10 claves)
            └── {pt-BR,es-ES,en-US}.json           # Diccionarios con paridad 10/10 libre de metáforas
```

### 4.2. Ficha Funcional por Aparato

#### A. Contratos Estructurales (`src/lib/schemas/Exception.schema.ts`, `80` líneas)

- **`ErrorCodeSchema` (Branded `'ErrorCode'`):** Enumera `10` códigos operativos:
  `VALIDATION_FAILED`, `UNAUTHORIZED_ACCESS`, `INTERNAL_SYSTEM_FAILURE`, `RESOURCE_NOT_FOUND`,
  `EXTERNAL_SERVICE_TIMEOUT`, `INFRASTRUCTURE_BOOTSTRAP_FAULT`, `CRYPTOGRAPHIC_SIGNATURE_MISMATCH`,
  `PAYLOAD_TOO_LARGE`, `RATE_LIMIT_EXCEEDED`, `CONFLICT_DUPLICATE_RESOURCE`.
- **`RuntimeSnapshotSchema`:** `z.record(z.string(), z.unknown()).readonly()`.
- **`ExceptionContractSchema`:** Exige `operationalErrorCodeLiteral`, `httpStatusCodeNumeric`
  (`int`, `400..599`), `occurrenceTimestampISO` (`datetime()`) y `runtimeContextSnapshot`.

#### B. Jerarquía de Clases (`src/lib/codes/`)

- **`GlobalBaseException.ts` (`95` líneas):** Extiende `Error`, asigna
  `this.name = this.constructor.name`, genera `occurrenceTimestampISO`, congela
  `runtimeContextSnapshot` combinando el contexto recibido con los metadatos obligatorios y ejecuta
  `Error.captureStackTrace` solo si es función en el runtime actual.
- **`ValidationException.ts` (`51` líneas):** Fija
  `operationalErrorCodeLiteral = 'VALIDATION_FAILED' as ErrorCode` y `httpStatusCodeNumeric = 400`.
- **`InternalSystemException.ts` (`50` líneas):** Fija
  `operationalErrorCodeLiteral = 'INTERNAL_SYSTEM_FAILURE' as ErrorCode` y
  `httpStatusCodeNumeric = 500`.

#### C. Traductor HTTP (`src/lib/mappers/MapHttpErrorToException.ts`, `117` líneas)

- **Propósito:** Convertir respuestas de red `4xx`/`5xx` en instancias de `GlobalBaseException`.
- **Flujo:** Normaliza status no entero a `500` y mensaje vacío a
  `'FALLO_DE_PROTOCOLO_HTTP_DESCONOCIDO'` $\rightarrow$ clasifica vía tabla inmutable en `7` valores
  de `TExtendedHttpErrorCategoryLiteral` (`SECURITY_AUTHORIZATION_FAULT` `401/403`,
  `RESOURCE_NOT_FOUND_FAULT` `404/410`, `NETWORK_TIMEOUT_FAULT` `408/504`, `RESOURCE_CONFLICT_FAULT`
  `409`, `RATE_LIMIT_EXCEEDED_FAULT` `429`, `CLIENT_SIDE_VALIDATION_FAULT` otros `4xx`,
  `INFRASTRUCTURE_SERVER_COLLAPSE` `5xx`) $\rightarrow$ congela contexto enriquecido
  (`originalHttpStatusCodeNumeric`, `errorCategoryLiteral`, `errorFamilyLiteral`) $\rightarrow$
  retorna `ValidationException` (`400..499`) o `InternalSystemException` (resto).

#### D. Silo Lingüístico y Barril (`src/lib/i18n/`, `src/index.ts`)

- **`ExceptionsI18n.schema.ts` (`80` líneas) + `{pt-BR,es-ES,en-US}.json`:** Cubren `10/10` códigos
  de `ErrorCodeSchema` bajo `localizedErrorMessagesMapping` en prosa técnica limpia sin metáforas
  informales.
- **`src/index.ts` (`59` líneas):** Exporta `CORE_EXCEPTIONS_VERSION = '1.3.2'`, `ErrorCodeSchema`,
  `RuntimeSnapshotSchema`, `ExceptionContractSchema` (+ tipos),
  `ExceptionsLinguisticDictionarySchema` (+ tipo), las `3` clases de excepción,
  `MapHttpErrorToException` y `type TExtendedHttpErrorCategoryLiteral`.

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** **Ola 2.2 (`5/5`) completada:** taxonomía Zod de `10` códigos,
  `GlobalBaseException` inmutable, `ValidationException`, `InternalSystemException`,
  `MapHttpErrorToException` con `TExtendedHttpErrorCategoryLiteral` exportado en `src/index.ts`,
  cobertura y paridad `10/10` en `i18n/` libre de `"Neural Sentinel"`, `package.json` (`1.3.2`),
  `tsconfig.json` / `tsconfig.lib.json` _Source-First_ (`../../../dist`, `"src/**/*.json"`, cero
  `"references"`) y `README.md` nivelado a `OEDP-V18.1`.
- **`[PROYECTADO]`** Subclases HTTP especializadas (`401/403`, `404`, `409`, `429`, `504`), limpieza
  de TSDoc heredados en `Exception.schema.ts` / `codes/` y migración de `i18n/` a
  `FOLDER_PER_LOCALE` (`ADR 0030`) coordinada con consumidores de `dictionaries/*.json`.

---

## 6. Dependencias y Flujo de Datos

- **Consume:** Únicamente `zod` (más `@swc/helpers` listado en `package.json`).
- **Consumido por:** `libs/core/telemetry`, `libs/core/environment-validator`, `libs/engines/*`,
  `libs/modules/*`, `libs/shared/*`, `libs/tools` (`AuditExceptionsBuildArtifacts`), APIs y Gateways
  de `apps/floripa-dignidade`.

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos en Ola 2.2 (`5/5` Aparatos — Cierre Completado)

- **Tipo `TExtendedHttpErrorCategoryLiteral` sin re-exportar en `src/index.ts`.**
- **Cobertura i18n `5/10` y metáfora `"Neural Sentinel"` en `src/lib/i18n/`.**
- **Desfase de versión (`1.2.1` vs `'1.3.2'`) y `"Bunker Core"` en `package.json`.**
- **Configuración `tsconfig.json` y `tsconfig.lib.json` (`"references"` eliminado, `"../../../dist"`
  e `"src/**/\*.json"`).\*\*
- **Documentación `README.md` desactualizada (`OEDP-V18.1` e ISO/IEC 11179).**

### Mejoras Pendientes de Mantenimiento Menor (No Bloqueantes)

1. **Subclases HTTP especializadas en `MapHttpErrorToException` y TSDoc en
   `Exception.schema.ts`/`codes/`:**
   - _Hallazgo:_ `MapHttpErrorToException` clasifica `401/403`, `404/410`, `409` y `429`, pero
     instancia siempre `ValidationException` (`httpStatusCodeNumeric = 400`); además
     `Exception.schema.ts` y `codes/` conservan metáforas en comentarios TSDoc.
   - _Propuesta gradual:_ Evaluar subclases especializadas sin romper `instanceof` existentes y
     depurar comentarios TSDoc en mantenimiento.
2. **Migración lingüística `ADR 0030`:**
   - _Hallazgo:_ `src/lib/i18n/` mantiene archivos planos `{pt-BR,es-ES,en-US}.json`.
   - _Propuesta gradual:_ Migrar hacia `i18n/<bcp47>/exceptions.json` de forma coordinada con el
     Portal.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

Para auditar o modificar este paquete desde `_granular-snapshoots/targets-list.txt`
(`pnpm run granular`):

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\core\exceptions
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\tests\src\lib\core\exceptions\GlobalBaseException.spec.ts
```
