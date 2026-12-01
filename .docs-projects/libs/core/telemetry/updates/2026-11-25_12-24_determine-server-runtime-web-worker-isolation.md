# UPDATE 2026-11-25 12:24 — Ola 2.1 (`libs/core/telemetry`): Detección de Web Worker y Purga Léxica en `DetermineServerRuntime.ts`

- **Contexto:** Inicio de la Ola 2 (`libs/core`) sobre `@floripa-dignidade/telemetry`.
  `DetermineServerRuntime()` identificaba los Web Workers del navegador como entorno servidor porque
  `'window' in globalThis` es falso dentro de `WorkerGlobalScope`.
- **Cambios consolidados:**
  - Introducido el puente tipado `IRuntimeGlobalBridge` sobre `globalThis` en
    `libs/core/telemetry/src/lib/logic/atomic/DetermineServerRuntime.ts` para detectar tanto el hilo
    principal (`window`) como contextos Web Worker (`WorkerGlobalScope`) sin acoplar librerías
    DOM/WebWorker en consumidores `platform:node`.
  - Purgada la terminología heredada (`Zenith`, `soberano`, `OEDP-V17.0`) en la cabecera TSDoc.
  - Actualizada `.docs-projects/libs/core/telemetry/CONTEXT-telemetry.md` (§4.2.B, §5 y §7).
- **Siguiente paso:** Auditar e intervenir
  `libs/core/telemetry/src/lib/logic/drivers/internal/GetLocalStorageSafeReference.ts` para
  incorporar la guardia `!DetermineServerRuntime()` antes de consultar `localStorage`.
