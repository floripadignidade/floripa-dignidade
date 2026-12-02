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
  - `pnpm exec nx build @floripa-dignidade/health-analysis-engine` (`@nx/js:swc` ->
    `dist/libs/engines/health-analysis`)
  - `pnpm audit:workspace` · `pnpm weaver:build`
- **Estándares aplicables:** OEDP-V18.1 (Source-First / Clean Paths), ADR 0015 (Cloud-Primary HTTPS
  TLS), ADR 0030 (`FOLDER_PER_LOCALE` con Única Fuente de Verdad en `@floripa-dignidade/contracts`),
  ISO/IEC 11179, ISO/IEC 25010 (Confiabilidad, Tolerancia a Fallos y Mantenibilidad), ISO/IEC 27001.

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Orquestar sesiones de inferencia cognitiva multi-proveedor (**Groq
  Cloud**, **OpenRouter**, **Google Gemini API v1beta** y **Hugging Face Router**) con conmutación
  automática ordenada según credenciales activas en entorno, control granular de tokens/cuotas,
  salida JSON estructurada, validación Zod inmutable y trazabilidad SRE unificada.
- **Lo que SÍ hace:**
  - Valida solicitudes (`InferenceRequestSchema` con soporte opcional para
    `preferredModelIdentifier`, `systemInstructionPromptLiteral`, `responseMimeTypeLiteral` y
    `localeIdentifier`) y los `7` identificadores de `AIProviderSchema` (`GROQ`, `OPENROUTER`,
    `GOOGLE_GEMINI`, `HUGGING_FACE`, `OPENAI`, `ANTHROPIC`, `LOCAL_SLM`).
  - Resuelve dinámicamente la cadena de proveedores activos en entorno según la prioridad
    `COGNITIVE_PHYSICAL_PROVIDER_PRIORITY` (`GROQ -> OPENROUTER -> GOOGLE_GEMINI -> HUGGING_FACE`)
    mediante `ResolveCognitiveProviderRouting` (`IsCognitiveProviderConfigured`,
    `ResolveDefaultCognitiveProvider`, `ResolveActiveCognitiveProvidersChain`,
    `ResolveSecondaryFailoverProvider`).
  - Ejecuta failover elástico (`ExecuteInferenceWithFailover` + `ExecuteFailoverHelpers`) cuando el
    proveedor primario falla, devuelve `confidenceScore === 0`, `isFaultyBoolean: true` o
    `UNCONFIGURED_CREDENTIALS`.
  - Provee el adaptador compatible con OpenAI Chat Completions (`OpenAICompatibleInferenceDriver` +
    átomos) para **Groq Cloud** (`https://api.groq.com/openai/v1/chat/completions`,
    `openai/gpt-oss-120b`, `max_completion_tokens`), **OpenRouter**
    (`https://openrouter.ai/api/v1/chat/completions`, `openrouter/free`, `max_tokens`, cabeceras
    `HTTP-Referer` y `X-OpenRouter-Title`) y **Hugging Face Router**
    (`https://router.huggingface.co/v1/chat/completions`, `Qwen/Qwen2.5-7B-Instruct`), con
    extracción de consumo (`usage`), cuotas (`x-ratelimit-*`, `retry-after`) y triaje explícito de
    `402`/`429`/`503`.
  - Mantiene los drivers dedicados de **Google Gemini** (`v1beta`, `gemini-3.8-flash`) y **Hugging
    Face Task API / Router** con extracción de `metadata.structuredJsonOutput`, sanitización de
    secretos y reporte forense único (`WeakSet`).
  - Consolida los `3` silos `FOLDER_PER_LOCALE` (`geminiDriver`, `huggingFaceDriver`,
    `huggingFaceTriage`) mediante `CreateBaseLanguageDictionaryResolver`.
- **Lo que NO hace:**
  - No lee `process.env` directamente (consume `GatherEnvironmentMetadata()` de
    `@floripa-dignidade/environment-validator`).
  - No incluye plantillas en `src/lib/prompts/` ni en `src/lib/contexts/` (carpetas vacías) ni
    cuenta todavía con suite unitaria propia directa en `tests/`.

---

## 3. Convenciones e Invariantes Obligatorios

1. **Prioridad y Failover Dinámico:** `BrainOrchestrator` y `AnalyzeSystemHealthInference` resuelven
   el proveedor por defecto con `ResolveDefaultCognitiveProvider()` y ejecutan conmutación
   secuencial sobre los proveedores configurados cuando `isFailoverEnabledBoolean !== false`.
2. **Control de Tokens y Cuotas por Proveedor:** Groq recibe `max_completion_tokens`; OpenRouter y
   Hugging Face Router reciben `max_tokens`; las respuestas extraen `usage` (`promptTokensQuantity`,
   `completionTokensQuantity`, `totalTokensQuantity`) y cabeceras `x-ratelimit-*` / `retry-after`.
3. **Reporte Forense Único y Sanitización de Secretos (ISO/IEC 27001):** `ValidateCognitiveAdn` y
   `NormalizeBrainOrchestrationError` sanitizan tokens (`gsk_*`, `sk-or-*`, `Bearer`, `AIza*`,
   `AQ.*`, `hf_*`, `re_*`, `sb_secret_*`) antes de emitir telemetría y evitan duplicar
   `ReportForensicException`.
4. **Propagación de Correlación y Opciones:** `X-Floripa-Correlation-ID`, `localeIdentifier`,
   `systemInstructionPromptLiteral` y `responseMimeTypeLiteral` fluyen íntegros; en failover se
   omite el modelo específico del proveedor anterior para evitar HTTP `404` cruzados.
5. **Source-First Puro (`OEDP-V18.1`):** Todos los archivos respetan `composite: false`,
   `noEmit: true`, `declaration: false`, `verbatimModuleSyntax: true`, cero `"references"` y cero
   `outDir`.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`63` archivos)

```text
libs/engines/health-analysis/
├── package.json | project.json | README.md | tsconfig.json | tsconfig.lib.json
└── src/
    ├── index.ts                                                # Barril maestro nominal (v1.6.0)
    └── lib/
        ├── contexts/ | prompts/                                # [VACÍAS] Reservadas para futuras extensiones
        ├── schemas/
        │   ├── Inference.schema.ts                             # AIProviderSchema (7) + InferenceResponseSchema
        │   └── InferenceRequest.schema.ts                      # InferenceRequestSchema + opciones JSON/modelo/idioma
        ├── i18n/
        │   ├── CreateBaseLanguageDictionaryResolver.ts         # Factoría DRY trilingüe
        │   ├── schemas/{GeminiDriver, HuggingFaceDriver, HuggingFaceTriage}.i18n.schema.ts
        │   └── {pt-BR, es-ES, en-US}/{geminiDriver, huggingFaceDriver, huggingFaceTriage}.json
        ├── logic/
        │   ├── BrainOrchestrator.ts                            # Orquestador estricto + failover + default dinámico
        │   ├── AnalyzeSystemHealthInference.ts                 # Orquestador abierto + failover + reporte único
        │   ├── IntelligenceProviderFactory.ts                  # Registro drivers + IInferenceExecutionOptions
        │   └── atomic/
        │       ├── EmitBrainReasoningTelemetry.ts
        │       ├── ExecuteFailoverHelpers.ts
        │       ├── ExecuteInferenceWithFailover.ts
        │       ├── MergeInferenceExecutionOptions.ts
        │       ├── NormalizeBrainOrchestrationError.ts
        │       ├── ResolveCognitiveProviderRouting.ts          # Prioridad GROQ -> OPENROUTER -> GEMINI -> HF
        │       └── ValidateCognitiveAdn.ts
        └── providers/
            ├── GoogleGeminiInferenceDriver.ts
            ├── HuggingFaceInferenceDriver.ts
            ├── OpenAICompatibleInferenceDriver.ts              # Driver DRY Groq / OpenRouter / HF Router
            ├── schemas/
            │   ├── GoogleGeminiInferenceDriver.schema.ts
            │   ├── HuggingFaceInferenceDriver.schema.ts
            │   ├── OpenAICompatibleInferenceDriver.schema.ts
            │   ├── TriageHuggingFaceResponse.schema.ts
            │   └── TriageOpenAICompatibleResponse.schema.ts
            └── atoms/
                ├── BuildGeminiInferenceRequestPayload.ts
                ├── BuildHuggingFaceFallbackResponse.ts
                ├── BuildHuggingFaceInferenceRequestPayload.ts
                ├── BuildHuggingFaceSuccessInferenceResponse.ts
                ├── BuildOpenAICompatibleRequestPayload.ts
                ├── ClassifyGeminiHttpErrorStatus.ts
                ├── ClassifyHuggingFaceHttpErrorStatus.ts
                ├── ClassifyOpenAICompatibleHttpError.ts
                ├── ExtractHuggingFaceErrorDiagnostic.ts
                ├── ExtractHuggingFaceInferenceContent.ts
                ├── ExtractOpenAICompatibleRateLimits.ts
                ├── NormalizeGeminiNetworkError.ts
                ├── NormalizeHuggingFaceNetworkError.ts
                ├── NormalizeOpenAICompatibleNetworkError.ts
                ├── OpenAICompatibleProviderDescriptors.ts
                ├── ResolveGeminiDriverConfiguration.ts
                ├── ResolveGeminiDriverDictionary.ts
                ├── ResolveHuggingFaceDriverConfiguration.ts
                ├── ResolveHuggingFaceDriverDictionary.ts
                ├── ResolveHuggingFaceTriageDictionary.ts
                ├── ResolveOpenAICompatibleConfiguration.ts
                ├── TriageGeminiDriverResponse.ts
                ├── TriageHuggingFaceResponse.ts
                └── TriageOpenAICompatibleResponse.ts
```

### 4.2. Ficha Funcional por Aparato Clave

- **`src/index.ts` (`61` líneas):** Exporta `MODULE_HEALTH_ANALYSIS_ENGINE_VERSION = '1.6.0'`,
  `AIProviderSchema`, `InferenceResponseSchema`, `InferenceRequestSchema`,
  `OpenAICompatibleDriverOptionsSchema`, `OpenAICompatibleProviderSchema`, `BrainOrchestrator`,
  `CognitiveReasoningOrchestrator`, `AnalyzeSystemHealthInference`, `ExecuteInferenceWithFailover`,
  `COGNITIVE_PHYSICAL_PROVIDER_PRIORITY`, `DetermineIntelligenceDriver`,
  `IsCognitiveProviderConfigured`, `ResolveActiveCognitiveProvidersChain`,
  `ResolveDefaultCognitiveProvider`, `ResolveSecondaryFailoverProvider`, `ValidateCognitiveAdn` y
  `ExecuteOpenAICompatibleInference`.
- **`OpenAICompatibleInferenceDriver.ts` + átomos (`providers/atoms/*`):** Unifica el transporte
  Chat Completions para Groq, OpenRouter y Hugging Face Router con parametrización de límite de
  tokens, extracción de cabeceras de cuota y clasificación explícita de errores HTTP
  (`402`/`429`/`503` vs `401`/`403`/`5xx`).
- **`ResolveCognitiveProviderRouting.ts` + `IntelligenceProviderFactory.ts` +
  `ExecuteInferenceWithFailover.ts`:** Enrutan dinámicamente según credenciales activas en
  `GatherEnvironmentMetadata()` y ejecutan conmutación secuencial sin propagar modelos
  incompatibles.

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** **Ola 4.4 + Capa 2 Multi-Proveedor (`2026-12-02`) completadas:**
  - Soporte nativo y atomizado (`<= 150` líneas) para **Groq Cloud** (`GROQ`), **OpenRouter**
    (`OPENROUTER`), **Google Gemini** (`GOOGLE_GEMINI`) y **Hugging Face Router** (`HUGGING_FACE`).
  - Prioridad dinámica `ResolveDefaultCognitiveProvider()`, cadena activa
    `ResolveActiveCognitiveProvidersChain()`, failover en `ExecuteInferenceWithFailover` y
    extracción de consumo/cuotas `x-ratelimit-*`.
  - `src/index.ts` y `README.md` sincronizados en `v1.6.0` bajo `OEDP-V18.1`.
- **`[PARCIAL]`** La descripción de `libs/engines/health-analysis/package.json` aún menciona
  únicamente Google Gemini y Hugging Face Router.
- **`[PROYECTADO]`** Retirar las carpetas vacías `contexts/`/`prompts/` si no se utilizan y añadir
  pruebas unitarias espejo directas en `tests/src/lib/engines/health-analysis/`.

---

## 6. Dependencias y Flujo de Datos

- **Consume (`package.json`):** `@floripa-dignidade/contracts`,
  `@floripa-dignidade/environment-validator`, `@floripa-dignidade/exceptions`,
  `@floripa-dignidade/telemetry`, `@swc/helpers`, `zod`.
- **Consumido por:** `libs/modules/reputation-engine` (`AnalyzeEvaluationVeracity.ts`).

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos en Ola 4.4 y Capa 2 (`2026-12-02`)

- **Bloqueo de nivel gratuito en Gemini/HF:** Resuelto mediante la integración DRY de Groq Cloud y
  OpenRouter con conmutación dinámica según credenciales válidas presentes en entorno.
- **Failover silencioso, propagación de correlación, formato JSON estructurado y `README.md`:**
  Resueltos al `100%`.

### Mejoras Pendientes (No Bloqueantes / Post-Deploy)

1. **Alineación de texto en `package.json`, carpetas vacías y pruebas espejo directas:** Actualizar
   `description` en `libs/engines/health-analysis/package.json` para citar los `4` proveedores,
   depurar `contexts/`/`prompts/` y agregar suite unitaria directa en
   `tests/src/lib/engines/health-analysis/`.

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\engines\health-analysis
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\modules\reputation-engine\src\lib\logic\atomic\AnalyzeEvaluationVeracity.ts
```
