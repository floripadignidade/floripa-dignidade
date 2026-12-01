# UPDATE 2026-11-27 14:05 — Ola 2.1 (`libs/core/telemetry`): Paridad Web Worker en `IdentifyComputationRuntime.ts`

- **Contexto:** Séptimo aparato serial de la Ola 2.1 (`@floripa-dignidade/telemetry`).
  `IdentifyComputationRuntime.ts` verificaba `typeof window === 'undefined'` de forma aislada,
  clasificando contextos Web Worker como `'SERVER'`.
- **Cambios consolidados:**
  - Delegada la detección en `DetermineServerRuntime()` dentro de
    `libs/core/telemetry/src/lib/logic/drivers/internal/IdentifyComputationRuntime.ts` (unificando
    soporte para `window` y `WorkerGlobalScope`).
  - Nivelada la cabecera TSDoc a `OEDP-V18.1` e ISO/IEC 11179.
  - Actualizada `.docs-projects/libs/core/telemetry/CONTEXT-telemetry.md` (§4.1, §4.2.C, §5 y §7).
- **Siguiente paso:** Alinear versión (`1.5.1` $\rightarrow$ `1.6.2`) y purgar `"Bunker Core"` en
  `libs/core/telemetry/package.json` (Aparato 8), seguido del saneamiento de `tsconfig.json` y los
  símbolos `*Sovereign*`.
