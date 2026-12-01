# CONTEXT-health-analysis — Motor de Análisis Cognitivo e Inferencia Multi-Proveedor (`libs/engines/health-analysis`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `libs/engines/health-analysis`
- **Archivo conceptual:** `.docs-projects/libs/engines/health-analysis/CONTEXT-health-analysis.md`
- **Paquete:** `@floripa-dignidade/health-analysis-engine` (`v1.6.0` sincronizada en `package.json`
  y `MODULE_HEALTH_ANALYSIS_ENGINE_VERSION`, `private: true`, `type: "module"`,
  `sideEffects: false`,
  `exports: { ".": { "types": "./src/index.ts", "import": "./src/index.ts", "default": "./src/index.ts" } }`)
- **Tags Nx:** `scope:engines`, `type:logic`, `platform:isomorphic`
- **Verificación (`pnpm`):**
  - `pnpm exec nx typecheck @floripa-dignidade/health-analysis-engine`
    (`tsc -p libs/engines/health-analysis/tsconfig.lib.json --noEmit`)
  - `pnpm exec nx lint @floripa-dignidade/health-analysis-engine` (`@nx/eslint:lint`)
  - `pnpm exec nx build @floripa-dignidade/health-analysis-engine` (`@nx/js:swc` $\rightarrow$
    `dist/libs/engines/health-analysis`)
  - `pnpm audit:workspace` · `pnpm weaver:build`
- **Estándares aplicables:** OEDP-V18.1 (Source-First / Clean Paths), ADR 0015 (Cloud-Primary HTTPS
  TLS), ADR 0030 (`FOLDER_PER_LOCALE` con SSOT en `@floripa-dignidade/contracts`), ISO/IEC 11179,
  ISO/IEC 25010 (Confiabilidad, Tolerancia a Fallos y Mantenibilidad), ISO/IEC 27001.

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Orquestar sesiones de inferencia cognitiva multi-proveedor (**Google
  Gemini API v1beta** y **Hugging Face Router**) con conmutación automática ante degradación o
  ausencia de credenciales, soporte nativo de salida estructurada (`application/json`), validación
  Zod inmutable y trazabilidad SRE unificada.
- **Lo que SÍ hace:**
  - Valida solicitudes (`InferenceRequestSchema` con soporte opcional para
    `preferredModelIdentifier`, `systemInstructionPromptLiteral`, `responseMimeTypeLiteral` y
    `localeIdentifier`) y proveedores (`AIProviderSchema`) en `BrainOrchestrator` y
    `AnalyzeSystemHealthInference`.
  - Propaga `IInferenceExecutionOptions` y `correlationIdentifier` desde los orquestadores y
    `DetermineIntelligenceDriver` (`IntelligenceProviderFactory`) hasta ambos drivers HTTP.
  - Ejecuta failover automático (`ExecuteInferenceWithFailover`) conmutando entre `GOOGLE_GEMINI` y
    `HUGGING_FACE` cuando el proveedor primario devuelve `confidenceScore === 0`,
    `isFaultyBoolean: true`, `statusLiteral === 'UNCONFIGURED_CREDENTIALS'` o falla en validación.
  - Ejecuta inferencia contra **Google Gemini** (`v1beta`, `gemini-3.8-flash`, `x-goog-api-key`,
    `X-Floripa-Correlation-ID`, `responseMimeType`, `10_000 ms`) y **Hugging Face Router**
    (`router.huggingface.co/v1/chat/completions`, `Qwen/Qwen2.5-7B-Instruct` y Task API,
    `X-Floripa-Correlation-ID`, `12_000 ms`), extrayendo `metadata.structuredJsonOutput` sin casteos
    `as` ni bloques Markdown cuando se solicita `application/json`.
  - Audita salida mediante `ValidateCognitiveAdn` (`InferenceResponseSchema`), sanitiza credenciales
    y acota vistas diagnósticas (`512` chars) en `ValidateCognitiveAdn` y
    `NormalizeBrainOrchestrationError`, y evita reportes forenses duplicados vía `WeakSet`.
  - Consolida los `3` silos `FOLDER_PER_LOCALE` (`geminiDriver`, `huggingFaceDriver`,
    `huggingFaceTriage`) mediante la factoría DRY `CreateBaseLanguageDictionaryResolver`.
- **Lo que NO hace:**
  - No lee `process.env` directamente (consume `GatherEnvironmentMetadata()` de
    `@floripa-dignidade/environment-validator`).
  - No incluye diccionarios ni plantillas en `src/lib/prompts/` o `src/lib/contexts/` (vacías) ni
    pruebas espejo en `tests/`.

---

## 3. Convenciones e Invariantes Obligatorios

1. **Aduana Dual Entrada/Salida y Failover:** `BrainOrchestrator` exige `InferenceRequestSchema` en
   entrada; `ExecuteInferenceWithFailover` garantiza que cada respuesta de driver pase por
   `ValidateCognitiveAdn` y conmuta al proveedor secundario si el primario está degradado o sin
   credenciales (siempre que `isFailoverEnabledBoolean !== false`).
2. **Reporte Forense Único y Sanitización de Secretos (ISO/IEC 27001):** `ValidateCognitiveAdn` y
   `NormalizeBrainOrchestrationError` sanitizan patrones sensibles (`Bearer`, `AIza*`, `AQ.*`,
   `hf_*`, `re_*`, `sb_secret_*`) antes de emitir telemetría y registran excepciones en
   `REPORTED_COGNITIVE_EXCEPTIONS` (`WeakSet`) para evitar múltiples llamadas a
   `ReportForensicException`.
3. **Propagación de Correlación y Opciones:** `X-Floripa-Correlation-ID`, `localeIdentifier`,
   `systemInstructionPromptLiteral` y `responseMimeTypeLiteral` fluyen íntegros hacia el driver; en
   failover hacia el proveedor secundario se omite `preferredModelIdentifier` del proveedor primario
   para no provocar HTTP `404` cruzados.
4. **Factoría DRY Lingüística (`ADR 0030`):** Los `3` resolvedores de diccionario delegan en
   `CreateBaseLanguageDictionaryResolver`.
5. **Source-First puro (`OEDP-V18.1`):** `tsconfig.json` y `tsconfig.lib.json` fijan
   `composite: false`, `noEmit: true`, `declaration: false`, `verbatimModuleSyntax: true`,
   `"types": ["node"]`, `"lib": ["ES2022"]`, cero `"references"`, cero `outDir`, y `tsc --noEmit` en
   `project.json`.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`50` archivos)

```text
libs/engines/health-analysis/
├── package.json | project.json | README.md | tsconfig.json | tsconfig.lib.json
└── src/
    ├── index.ts                                                # Master Barrel nominal (v1.6.0, exporta ExecuteInferenceWithFailover)
    └── lib/
        ├── contexts/ | prompts/                                # [VACÍAS] Reservadas para futuras extensiones
        ├── schemas/
        │   ├── Inference.schema.ts                             # AIProviderSchema (5) + InferenceResponseSchema
        │   └── InferenceRequest.schema.ts                      # InferenceRequestSchema + opciones JSON/modelo/idioma
        ├── i18n/
        │   ├── CreateBaseLanguageDictionaryResolver.ts         # Factoría DRY trilingüe (pt/es/en -> pt-BR)
        │   ├── schemas/{GeminiDriver,HuggingFaceDriver,HuggingFaceTriage}.i18n.schema.ts
        │   └── {pt-BR,es-ES,en-US}/{geminiDriver,huggingFaceDriver,huggingFaceTriage}.json
        ├── logic/
        │   ├── BrainOrchestrator.ts                            # Orquestador estricto + failover + opciones JSON
        │   ├── AnalyzeSystemHealthInference.ts                 # Orquestador abierto <= 150 líneas + failover + reporte único
        │   ├── IntelligenceProviderFactory.ts                  # Registro drivers + IInferenceExecutionOptions + ResolveSecondaryFailoverProvider
        │   └── atomic/
        │       ├── ExecuteInferenceWithFailover.ts             # Ejecutor atómico con conmutación Gemini <-> Hugging Face
        │       ├── EmitBrainReasoningTelemetry.ts              # Señal INFO/WARNING (< 0.7)
        │       ├── NormalizeBrainOrchestrationError.ts         # Contención sanitizada sin doble reporte forense
        │       └── ValidateCognitiveAdn.ts                     # Aduana salida + sanitización + WeakSet tracking
        └── providers/
            ├── GoogleGeminiInferenceDriver.ts                  # Driver v1beta (X-Floripa-Correlation-ID + JSON)
            ├── HuggingFaceInferenceDriver.ts                   # Driver Router (X-Floripa-Correlation-ID + JSON)
            ├── schemas/{GoogleGeminiInferenceDriver,HuggingFaceInferenceDriver,TriageHuggingFaceResponse}.schema.ts
            └── atoms/...                                       # 17 átomos (payloads JSON, triaje sin casteos as, errores, i18n)
```

### 4.2. Ficha Funcional por Aparato Clave

- **`src/index.ts` (`48` líneas):** Exporta `MODULE_HEALTH_ANALYSIS_ENGINE_VERSION = '1.6.0'`,
  `BrainOrchestrator`, `CognitiveReasoningOrchestrator`, `AnalyzeSystemHealthInference`,
  `ExecuteInferenceWithFailover`, `ValidateCognitiveAdn`, esquemas e interfaces de opciones.
- **`IntelligenceProviderFactory.ts`:** Define `IInferenceExecutionOptions`,
  `TInferenceDriverAction` con propagación de opciones/correlación,
  `ResolveSecondaryFailoverProvider` y telemetría `INFO` cuando un alias elástico
  (`OPENAI`/`ANTHROPIC`/`LOCAL_SLM`) se mapea al driver físico.
- **`ExecuteInferenceWithFailover.ts` (`<= 150` líneas):** Evalúa `confidenceScore === 0`,
  `isFaultyBoolean: true`, `UNCONFIGURED_CREDENTIALS` o fallo del primario; dispara failover
  emitiendo `WARNING`/`INFO`/`ERROR` y enriqueciendo `metadata` con trazabilidad de failover.
- **`BrainOrchestrator.ts` & `AnalyzeSystemHealthInference.ts`:** Propagan opciones y formato JSON,
  integran failover y delegan errores en `NormalizeBrainOrchestrationError` sin doble reporte.
- **Drivers y Átomos HTTP (`GoogleGeminiInferenceDriver`, `HuggingFaceInferenceDriver`, `Triage*`,
  `Build*`):** Cabecera `X-Floripa-Correlation-ID`, soporte `responseMimeTypeLiteral`, extracción de
  `structuredJsonOutput` sin comillas invertidas Markdown ni casteos `as string`.

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** **Ola 4.4 (`@floripa-dignidade/health-analysis-engine`) completada:**
  - Bloque 1/2 y 2/3: `Inference*.schema.ts` extendidos (`responseMimeTypeLiteral`, modelo, sistema,
    locale), factoría DRY `CreateBaseLanguageDictionaryResolver`, extracción JSON estructurada sin
    casteos `as`, `X-Floripa-Correlation-ID` y telemetría de opciones inválidas en ambos drivers.
  - Bloque 3/3 Final: `IntelligenceProviderFactory` con propagación de opciones/correlación,
    creación de `ExecuteInferenceWithFailover`, integración en `BrainOrchestrator` y
    `AnalyzeSystemHealthInference`, sanitización de trazas y supresión de doble
    `ReportForensicException` en `ValidateCognitiveAdn` y `NormalizeBrainOrchestrationError`,
    `v1.6.0` en `src/index.ts`/`package.json`, `project.json` (`--noEmit`), `tsconfig*.json`
    (_Source-First_ puro con `"types": ["node"]`), y `README.md` bajo `OEDP-V18.1`.
- **`[PROYECTADO]`** Conectar `AnalyzeEvaluationVeracity.ts` (`reputation-engine`, Ola 5.4) con
  `responseMimeTypeLiteral: 'application/json'` y `metadata.structuredJsonOutput`, limpiar carpetas
  vacías `contexts/`/`prompts/` y agregar pruebas espejo en `tests/` (`Ola 6.3`).

---

## 6. Dependencias y Flujo de Datos

- **Consume:** `@floripa-dignidade/contracts`, `@floripa-dignidade/environment-validator`,
  `@floripa-dignidade/exceptions`, `@floripa-dignidade/telemetry`, `zod`, `@swc/helpers`.
- **Consumido por:** `libs/modules/reputation-engine` (`AnalyzeEvaluationVeracity.ts`).

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos en Ola 4.4

- **Failover silenciosamente bloqueado por `confidenceScore: 0`:** Resuelto con
  `ExecuteInferenceWithFailover.ts`.
- **Falta de propagación de `correlationIdentifier`, opciones y formato JSON:** Resuelto en
  `InferenceRequest.schema.ts`, `IntelligenceProviderFactory.ts`, `BrainOrchestrator.ts`,
  `AnalyzeSystemHealthInference.ts` y ambos drivers.
- **Doble `ReportForensicException` y fuga potencial de credenciales en trazas:** Resuelto en
  `ValidateCognitiveAdn.ts` y `NormalizeBrainOrchestrationError.ts`.
- **Duplicación de resolvedores i18n:** Unificados bajo `CreateBaseLanguageDictionaryResolver.ts`.
- **Manifiestos, `tsconfig*.json`, versión `1.6.0` y `README.md` (`Neural Sentinel`):** Nivelados
  bajo `OEDP-V18.1`.

### Mejoras Pendientes (Olas Posteriores)

1. **Consumidor `reputation-engine` (`Ola 5.4`):** Conectar `AnalyzeEvaluationVeracity.ts` a
   `responseMimeTypeLiteral: 'application/json'` y `metadata['structuredJsonOutput']`.
2. **Higiene menor y QA (`Ola 6.3` / `6.4`):** Retirar directorios vacíos `contexts/`/`prompts/` y
   agregar pruebas unitarias espejo en `tests/src/lib/engines/health-analysis/` (simulando failover
   Gemini $\leftrightarrow$ Hugging Face y parseo JSON estructurado).

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\engines\health-analysis
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\modules\reputation-engine\src\lib\logic\atomic\AnalyzeEvaluationVeracity.ts
```
