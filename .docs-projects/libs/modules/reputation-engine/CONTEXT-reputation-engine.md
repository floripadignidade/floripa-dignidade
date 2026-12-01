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
    puntuación `0..1` y comentario cualitativo opcional (`10..1000` chars).
  - Valida pulsos entrantes con mensajes localizados (`ResolveReputationDictionary`) sin volcar
    payloads crudos en telemetría (`ValidatePublicEvaluationContract`, LGPD).
  - Ejecuta auditoría cognitiva con formato JSON (`responseMimeTypeLiteral: 'application/json'`)
    extrayendo `metadata.structuredJsonOutput` o `observation`
    (`ExtractStructuredVeracityOutputAction`) y aplicando fallback determinista `FLAG_FOR_REVIEW`
    (`ValidateCognitiveVeracityContract`).
  - Sella el resultado (`SealSubmissionResult` $\rightarrow$
    `PublicEvaluationSubmissionResultSchema`) y emite resultado localizado
    (`ReportReputationSubmissionOutcome`).
- **Lo que NO hace:**
  - No persiste en Supabase todavía (`citizen_reputation_ledgers` proyectada en
    `database/04_*.sql`).
  - No realiza agregación bayesiana (responsabilidad de
    `@floripa-dignidade/impact-analytics-engine`).

---

## 3. Convenciones e Invariantes Obligatorios

1. **Validación en Frontera y Contingencia Humana:** Ante falla cognitiva o respuesta
   `isFaultyBoolean`, `ValidateCognitiveVeracityContract` retorna `FLAG_FOR_REVIEW` (`0.5`
   confianza, `LOGICAL_INCONSISTENCY`).
2. **Privacidad LGPD:** `ValidatePublicEvaluationContract` registra únicamente errores estructurales
   (`flatten()`) y `typeof`, jamás contenido textual ciudadano.
3. **Preservación de Excepciones:** Todo fallo propagado como `GlobalBaseException` mantiene su
   instancia original sin re-envoltura ni doble `ReportForensicException`.
4. **Source-First Puro y Barril Nominal:** `src/index.ts` exporta nominalmente todos los esquemas y
   orquestadores (`v1.2.0`, cero `export *`), `project.json` ejecuta `--noEmit`, y `tsconfig*.json`
   carece de `"references"` y `"outDir"`.

---

## 4. Arquitectura Interna y Mapa de Aparatos

```text
libs/modules/reputation-engine/
├── package.json | project.json | README.md | tsconfig.json | tsconfig.lib.json
└── src/
    ├── index.ts                                                # Master Barrel nominal (v1.2.0)
    └── lib/
        ├── schemas/{PublicEvaluationPulse, VeracityAnalysis}.schema.ts
        ├── i18n/{ReputationEngineI18n.schema.ts, ResolveReputationDictionary.ts, {pt-BR,es-ES,en-US}.json}
        └── logic/
            ├── ProcessPublicEvaluationSubmission.ts            # Orquestador maestro <= 135 líneas
            └── atomic/
                ├── schemas/{AnalyzeEvaluationVeracity, ProcessPublicEvaluationSubmission}.schema.ts
                ├── {ValidatePublicEvaluationContract, ExecuteVeracityAuditStep, BuildVeracityAuditPayload, AnalyzeEvaluationVeracity, ValidateCognitiveVeracityAdn, SealSubmissionResult, ReportReputationSubmissionOutcome}.ts
```
