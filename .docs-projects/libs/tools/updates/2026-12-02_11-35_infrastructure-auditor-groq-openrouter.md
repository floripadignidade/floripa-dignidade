# UPDATE 2026-12-02 11:35 — Capa 3 (`libs/tools`): Sondas Cloud Groq & OpenRouter y Restauración de `AuditHuggingFaceCognitiveProbe.ts`

- **Contexto:** Extensión del auditor de infraestructura cloud (`pnpm audit:infrastructure`) para
  validar en vivo credenciales gratuitas de **Groq Cloud** y **OpenRouter**, junto con la corrección
  de sobrescritura detectada en `AuditHuggingFaceCognitiveProbe.ts`.
- **Cambios consolidados:**
  - `CloudInfrastructureAuditReport.schema.ts`: Añadidos `'GROQ_COGNITIVE_INFERENCE'` y
    `'OPENROUTER_COGNITIVE_INFERENCE'` en `InfrastructureProviderIdentifierSchema`.
  - Sonda DRY OpenAI-Compatible (`AuditOpenAICompatibleCognitiveProbe.ts`,
    `ResolveOpenAICompatibleProbeConfiguration.ts`, `TriageOpenAICompatibleProbeResponse.ts`):
    Verificación oficial de claves (`GroqApiKeySecretSchema`, `OpenRouterApiKeySecretSchema`),
    peticiones mínimas (`max_completion_tokens: 1` / `max_tokens: 1`), cabeceras OpenRouter y
    captura de cuotas `x-ratelimit-*` / `retry-after` / `HTTP 402`.
  - `AuditHuggingFaceCognitiveProbe.ts`: Restaurada la implementación propia exportando
    `AuditHuggingFaceCognitiveProbe` (`ResolveHuggingFaceProbeConfiguration` +
    `TriageHuggingFaceProbeResponse`).
  - `AssembleCognitiveProbesQueue.ts`, `CalculateInfrastructureAuditMetrics.ts`, `src/index.ts`
    (`TOOLS_MODULE_VERSION = '1.3.7'`) y `CONTEXT-tools.md`: Actualizados y sincronizados.
- **Siguiente paso:** Ejecutar `lint`, `typecheck` y `pnpm audit:infrastructure` tras guardar el
  runner CLI en `scripts/` y `.env.example`.
