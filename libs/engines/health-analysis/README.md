# `@floripa-dignidade/health-analysis-engine` (`v1.6.0`)

**Estándar:** `OEDP-V18.1` (`Source-First` / `Clean Paths` / `ADR 0015` / `ADR 0030`)  
**Clasificación Nx:** `scope:engines` · `type:logic` · `platform:isomorphic`  
**Normas Aplicadas:** ISO/IEC 11179, ISO/IEC 25010, ISO/IEC 27001, BCP 47 (RFC 5646)

---

## 1. Propósito y Alcance

Motor agnóstico de análisis cognitivo multi-proveedor del ecosistema **Floripa Dignidade**. Coordina
solicitudes de diagnóstico sistémico y evaluación semántica hacia proveedores gratuitos y
empresariales mediante conmutación automática (_failover_) basada en las credenciales activas del
entorno:

- **Groq Cloud (`GROQ`):** `https://api.groq.com/openai/v1/chat/completions` (`openai/gpt-oss-120b`,
  `max_completion_tokens`, extracción de cabeceras `x-ratelimit-*` y `retry-after`).
- **OpenRouter (`OPENROUTER`):** `https://openrouter.ai/api/v1/chat/completions` (`openrouter/free`,
  `max_tokens`, cabeceras `HTTP-Referer` y `X-OpenRouter-Title`).
- **Google Gemini (`GOOGLE_GEMINI`):** Generative Language API `v1beta` (`gemini-3.8-flash`).
- **Hugging Face Router (`HUGGING_FACE`):** `router.huggingface.co/v1/chat/completions`
  (`Qwen/Qwen2.5-7B-Instruct` y Task API).

## 2. Arquitectura y Flujo de Ejecución

```mermaid
flowchart LR
  Caller["BrainOrchestrator | AnalyzeSystemHealthInference"] --> Chain["ResolveActiveCognitiveProvidersChain"]
  Chain --> Failover["ExecuteInferenceWithFailover"]
  Failover --> Primary["Driver Primario (GROQ | OPENROUTER | GOOGLE_GEMINI | HUGGING_FACE)"]
  Primary --> Validator["ValidateCognitiveAdn (InferenceResponseSchema)"]
  Validator -->|"Nominal (confidenceScore > 0)"| Telemetry["EmitBrainReasoningTelemetry + Cuotas/Tokens"]
  Validator -->|"Degradado / 402 / 429 / 503"| Secondary["Siguiente Proveedor Activo en Entorno"]
  Secondary --> Validator
```

## 3. Superficie Pública (`src/index.ts`)

- **Orquestadores y Conmutación:** `BrainOrchestrator` (`CognitiveReasoningOrchestrator`),
  `AnalyzeSystemHealthInference`, `ExecuteInferenceWithFailover`, `DetermineIntelligenceDriver`,
  `COGNITIVE_PHYSICAL_PROVIDER_PRIORITY`, `IsCognitiveProviderConfigured`,
  `ResolveActiveCognitiveProvidersChain`, `ResolveDefaultCognitiveProvider`,
  `ResolveSecondaryFailoverProvider`.
- **Contratos y Métricas:** `AIProviderSchema`, `InferenceResponseSchema`, `InferenceRequestSchema`,
  `OpenAICompatibleDriverOptionsSchema`, `OpenAICompatibleProviderSchema`,
  `IOpenAICompatibleTokenUsageSnapshot`, `IOpenAICompatibleRateLimitSnapshot`.
- **Validación y Drivers:** `ValidateCognitiveAdn`, `ExecuteOpenAICompatibleInference`.

## 4. Verificación Terminal (`pnpm`)

```bash
pnpm exec nx run-many -t lint typecheck build --projects=@floripa-dignidade/health-analysis-engine --parallel=1
pnpm weaver:build
pnpm format:check
```
