# CONTEXT-reputation-engine — Motor de Reputación y Veracidad Cognitiva (`libs/modules/reputation-engine`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `libs/modules/reputation-engine`
- **Archivo conceptual:**
  `.docs-projects/libs/modules/reputation-engine/CONTEXT-reputation-engine.md`
- **Paquete:** `@floripa-dignidade/reputation-engine` (`v1.2.0` sincronizada en `package.json` y
  `MODULE_REPUTATION_ENGINE_VERSION`, `private: true`, `type: "module"`, `sideEffects: false`,
  `exports: { ".": { "types": "./src/index.ts", "import": "./src/index.ts", "default": "./src/index.ts" } }`)
- **Tags Nx:** `scope:modules`, `type:logic`, `platform:isomorphic`
- **Verificación (`pnpm`):**
  - `pnpm exec nx run-many -t lint typecheck build --projects=@floripa-dignidade/reputation-engine --parallel=1`
  - `pnpm test:unit` (suite espejo en
    `tests/src/lib/modules/reputation-engine/ReputationEngineModule.spec.ts`)
  - `pnpm audit:workspace` · `pnpm weaver:build`
- **Estándares aplicables:** OEDP-V18.1 (Source-First / Clean Paths), FD-DOM-01, FD-DOM-03, ISO
  20488, ISO/IEC 11179, ISO/IEC 25010, ADR 0030 (`i18n/` trilingüe), LGPD (Lei 13.709/2018).

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Validar estructuralmente pulsos cuantitativos y cualitativos de
  evaluación ciudadana (`PublicEvaluationPulseSchema`), ejecutar la auditoría cognitiva de veracidad
  cuando existe testimonio cualitativo mediante `@floripa-dignidade/health-analysis-engine`
  (`BrainOrchestrator`), aplicar contingencia automática hacia revisión manual (`FLAG_FOR_REVIEW`)
  ante respuestas inconsistentes y sellar el resultado de la sumisión.
- **Lo que SÍ hace:**
  - Define contratos nominales (Branded UUIDs: `EvaluationTransactionIdentifier`,
    `EvaluatedEntityIdentifier`, `EvaluatorIdentityIdentifier`), `4` categorías de entidad,
    puntuación `0..1` y comentario cualitativo opcional (`10..1000` caracteres).
  - Valida pulsos entrantes con mensajes localizados (`ResolveReputationDictionary`) sin volcar
    cargas crudas en telemetría (`ValidatePublicEvaluationContract`, LGPD).
  - Ejecuta auditoría cognitiva con formato JSON (`responseMimeTypeLiteral: 'application/json'`)
    extrayendo `metadata.structuredJsonOutput` o `observation`
    (`ExtractStructuredVeracityOutputAction`) y aplicando respaldo determinista `FLAG_FOR_REVIEW`
    (`ValidateCognitiveVeracityAdn`).
  - Sella el resultado (`SealSubmissionResult` -> `PublicEvaluationSubmissionResultSchema`) y emite
    resultado localizado (`ReportReputationSubmissionOutcome`).
- **Lo que NO hace:**
  - No persiste en Supabase todavía (`citizen_reputation_ledgers` proyectada en
    `database/04_*.sql`).
  - No realiza agregación bayesiana (responsabilidad de
    `@floripa-dignidade/impact-analytics-engine`).

---

## 3. Convenciones e Invariantes Obligatorios

1. **Validación en Frontera y Contingencia Humana:** Ante falla cognitiva o respuesta
   `isFaultyBoolean`, la validación cognitiva retorna `FLAG_FOR_REVIEW` (`0.5` confianza,
   `LOGICAL_INCONSISTENCY`).
2. **Privacidad LGPD:** `ValidatePublicEvaluationContract` registra únicamente errores estructurales
   (`flatten()`) y tipo primitivo, jamás contenido textual ciudadano.
3. **Preservación de Excepciones:** Todo fallo propagado como `GlobalBaseException` mantiene su
   instancia original sin re-envoltura ni doble `ReportForensicException`.
4. **Source-First Puro y Barril Nominal:** `src/index.ts` exporta nominalmente todos los esquemas y
   orquestadores (`v1.2.0`, cero `export *`), `project.json` ejecuta `--noEmit` y `tsconfig*.json`
   carece de `"references"` y `"outDir"`.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`23` archivos)

```text
libs/modules/reputation-engine/
├── package.json | project.json | README.md | tsconfig.json | tsconfig.lib.json
└── src/
    ├── index.ts                                                # Barril maestro nominal (v1.2.0)
    └── lib/
        ├── schemas/
        │   ├── PublicEvaluationPulse.schema.ts
        │   └── VeracityAnalysis.schema.ts
        ├── i18n/
        │   ├── ReputationEngineI18n.schema.ts
        │   ├── ResolveReputationDictionary.ts
        │   └── {en-US, es-ES, pt-BR}.json
        └── logic/
            ├── ProcessPublicEvaluationSubmission.ts            # Orquestador maestro
            └── atomic/
                ├── schemas/
                │   ├── AnalyzeEvaluationVeracity.schema.ts
                │   └── ProcessPublicEvaluationSubmission.schema.ts
                ├── AnalyzeEvaluationVeracity.ts
                ├── BuildVeracityAuditPayload.ts
                ├── ExecuteVeracityAuditStep.ts
                ├── ReportReputationSubmissionOutcome.ts
                ├── SealSubmissionResult.ts
                ├── ValidateCognitiveVeracityAdn.ts
                └── ValidatePublicEvaluationContract.ts
```

### 4.2. Ficha Funcional por Aparato

- **`src/index.ts` (`66` líneas):** Exporta `MODULE_REPUTATION_ENGINE_VERSION = '1.2.0'`, contratos
  de `PublicEvaluationPulse.schema.ts`, `VeracityAnalysis.schema.ts`,
  `PublicEvaluationSubmissionResultSchema`, `AnalyzeEvaluationVeracityParametersSchema`,
  `ReputationEngineI18nSchema`, `ResolveReputationDictionary`, `ProcessPublicEvaluationSubmission` y
  `AnalyzeEvaluationVeracity`.
- **`ProcessPublicEvaluationSubmission.ts` + `ExecuteVeracityAuditStep.ts` +
  `SealSubmissionResult.ts`:** Valida el pulso entrante, omite la invocación cognitiva cuando no
  existe comentario cualitativo, ejecuta el paso de veracidad si corresponde, sella un resultado
  inmutable (`Object.freeze`) y preserva `GlobalBaseException` sin reporte duplicado.
- **`AnalyzeEvaluationVeracity.ts` + `BuildVeracityAuditPayload.ts` +
  `ValidateCognitiveVeracityAdn.ts`:** Solicita `responseMimeTypeLiteral: 'application/json'` a
  `BrainOrchestrator`, extrae JSON desde `metadata.structuredJsonOutput` o bloques Markdown dentro
  de `observation` y degrada deterministamente hacia `FLAG_FOR_REVIEW` ante fallos cognitivos.

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** **Ola 5.4 (`@floripa-dignidade/reputation-engine`) completada:**
  - Corregido el fallo de extracción JSON en `AnalyzeEvaluationVeracity.ts`
    (`metadata.structuredJsonOutput` / `observation` en lugar de `metadata['veracityAuditOutput']`).
  - Sustituido el validador legado por `ValidatePublicEvaluationContract.ts`, habilitada la
    opcionalidad de `qualitativeCommentaryLiteral`, preservada `GlobalBaseException` sin reporte
    doble e integrada la resolución localizada vía `ResolveReputationDictionary.ts`.
  - Barril nominal `v1.2.0` (`PublicEvaluationSubmissionResultSchema` exportado), `README.md` bajo
    `OEDP-V18.1` y suite espejo
    `tests/src/lib/modules/reputation-engine/ReputationEngineModule.spec.ts` (`6` casos).
- **`[PROYECTADO]`** Persistencia en `citizen_reputation_ledgers` (`database/04_*.sql`) y enlace
  activo con `/[locale]/denuncia` y `@floripa-dignidade/impact-analytics-engine`.

---

## 6. Dependencias y Flujo de Datos

- **Consume (`package.json`):** `@floripa-dignidade/exceptions`,
  `@floripa-dignidade/health-analysis-engine`, `@floripa-dignidade/telemetry`, `@swc/helpers`,
  `zod`.
- **Verificado por:** `tests/src/lib/modules/reputation-engine/ReputationEngineModule.spec.ts`.

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos en Ola 5.4

- **Lectura inexistente de `metadata['veracityAuditOutput']`, doble reporte forense, rama muerta en
  `ExecuteVeracityAuditStep`, exportación faltante de `PublicEvaluationSubmissionResultSchema` y
  ausencia de suite espejo:** Todos resueltos al `100%`.

### Mejoras Pendientes (Evolutivo Post-Deploy)

1. **Persistencia SQL y migración `i18n/` a `FOLDER_PER_LOCALE`:** Provisionar
   `citizen_reputation_ledgers` en `database/04_*.sql` y migrar `src/lib/i18n/*.json` hacia carpetas
   por idioma (`ADR 0030`).

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\modules\reputation-engine
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\tests\src\lib\modules\reputation-engine\ReputationEngineModule.spec.ts
```
