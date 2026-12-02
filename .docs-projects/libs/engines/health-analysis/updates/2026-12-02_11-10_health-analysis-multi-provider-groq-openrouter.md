# UPDATE 2026-12-02 11:10 — Capa 2 (`libs/engines/health-analysis`): Soporte Multi-Proveedor DRY (Groq Cloud & OpenRouter) y Control Granular de Tokens

- **Contexto:** Ante las restricciones de nivel gratuito sin facturación detectadas en vivo sobre
  Google Gemini (`HTTP 403`) y Hugging Face Router (`HTTP 402`), se habilitó soporte nativo para
  **Groq Cloud** (`https://api.groq.com/openai/v1/chat/completions`, `openai/gpt-oss-120b`) y
  **OpenRouter** (`https://openrouter.ai/api/v1/chat/completions`, `openrouter/free`) siguiendo las
  especificaciones oficiales de sus APIs.
- **Cambios consolidados:**
  - `Inference.schema.ts`: Incorporados `'GROQ'` y `'OPENROUTER'` en `AIProviderSchema`.
  - Adaptador DRY OpenAI Chat Completions (`OpenAICompatibleInferenceDriver.{schema,ts}`,
    `ResolveOpenAICompatibleConfiguration.ts`, `BuildOpenAICompatibleRequestPayload.ts`,
    `TriageOpenAICompatibleResponse.ts`): Soporte diferenciado `max_completion_tokens` (Groq) vs
    `max_tokens` (OpenRouter/HF), cabeceras OpenRouter (`HTTP-Referer`, `X-OpenRouter-Title`),
    extracción granular de consumo (`usage`) y cuotas oficiales (`x-ratelimit-*`, `retry-after`), y
    manejo explícito de `HTTP 402`/`429`.
  - `IntelligenceProviderFactory.ts` & `ExecuteInferenceWithFailover.ts`: Resolución dinámica de
    cadena ordenada de proveedores activos en entorno (`ResolveActiveCognitiveProvidersChain`,
    `ResolveDefaultCognitiveProvider`) y failover elástico secuencial.
  - `BrainOrchestrator.ts`, `AnalyzeSystemHealthInference.ts`, `src/index.ts` (`v1.6.0`),
    `README.md` y `CONTEXT-health-analysis.md`: Sincronizados y nivelados bajo `OEDP-V18.1`.
- **Siguiente paso:** Verificar `lint` + `typecheck` de Capa 1 + Capa 2 y cargar el snapshot de la
  **Capa 3 (`libs/tools/src/lib/infrastructure-auditor`,
  `scripts/src/audit-cloud-infrastructure-secrets.ts`, `.env.example`)**.
