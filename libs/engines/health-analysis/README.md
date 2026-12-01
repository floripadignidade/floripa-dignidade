# `@floripa-dignidade/health-analysis-engine` (`v1.6.0`)

**Estándar:** `OEDP-V18.1` (`Source-First` / `Clean Paths` / `ADR 0015` / `ADR 0030`)  
**Clasificación Nx:** `scope:engines` · `type:logic` · `platform:isomorphic`  
**Normas Aplicadas:** ISO/IEC 11179, ISO/IEC 25010, ISO/IEC 27001, BCP 47 (RFC 5646)

---

## 1. Propósito y Alcance

Motor agnóstico de análisis cognitivo multi-proveedor del ecosistema **Floripa Dignidade**. Coordina
solicitudes de diagnóstico sistémico y evaluación semántica hacia **Google Gemini (`v1beta`,
`gemini-3.8-flash`)** y **Hugging Face Router (`router.huggingface.co/v1/chat/completions`,
`Qwen/Qwen2.5-7B-Instruct` y Task API)**, aplicando validación Zod de entrada/salida, formato
estructurado opcional (`application/json`), conmutación automática (_failover_) ante degradación o
ausencia de credenciales y trazabilidad SRE completa.

## 2. Arquitectura y Flujo de Ejecución

```mermaid
flowchart LR
  Caller["Orquestador / Módulo (BrainOrchestrator | AnalyzeSystemHealthInference)"] --> Factory["DetermineIntelligenceDriver"]
  Caller --> Failover["ExecuteInferenceWithFailover"]
  Failover --> Primary["Driver Primario (Gemini | Hugging Face Router)"]
  Primary --> Validator["ValidateCognitiveAdn (InferenceResponseSchema)"]
  Validator -->|"Nominal (confidenceScore > 0)"| Telemetry["EmitBrainReasoningTelemetry"]
  Validator -->|"Degradado (0 / isFaultyBoolean / UNCONFIGURED)"| Secondary["Driver Secundario Complementario"]
  Secondary --> Validator
```

## 3. Superficie Pública (`src/index.ts`)

- **Orquestadores:** `BrainOrchestrator` (`CognitiveReasoningOrchestrator`),
  `AnalyzeSystemHealthInference`, `ExecuteInferenceWithFailover`.
- **Contratos y Opciones:** `AIProviderSchema`, `InferenceResponseSchema`, `InferenceRequestSchema`,
  `IInferenceResponse`, `IInferenceRequest`, `TAIProvider`,
  `IExecuteInferenceWithFailoverParameters`, `IInferenceExecutionOptions`, `TInferenceDriverAction`.
- **Validación:** `ValidateCognitiveAdn`.

## 4. Internacionalización (`src/lib/i18n/`)

Incluye `3` silos `FOLDER_PER_LOCALE` (`pt-BR`, `es-ES`, `en-US`) para `geminiDriver`,
`huggingFaceDriver` y `huggingFaceTriage`, unificados mediante la factoría compartida
`CreateBaseLanguageDictionaryResolver`.

## 5. Verificación Terminal (`pnpm`)

```bash
pnpm exec nx run-many -t lint typecheck build --projects=@floripa-dignidade/health-analysis-engine --parallel=1
pnpm weaver:build
pnpm format:check
```
