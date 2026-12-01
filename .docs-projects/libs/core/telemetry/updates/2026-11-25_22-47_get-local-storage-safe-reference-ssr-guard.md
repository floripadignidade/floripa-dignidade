# UPDATE 2026-11-25 22:47 — Ola 2.1 (`libs/core/telemetry`): Guardia SSR/Worker y Contención `SecurityError` en `GetLocalStorageSafeReference.ts`

- **Contexto:** Segundo aparato serial de la Ola 2.1 (`@floripa-dignidade/telemetry`).
  `GetLocalStorageSafeReference.ts` consultaba `globalThis.localStorage` sin verificar previamente
  `!DetermineServerRuntime()`, exponiendo entornos Node.js 22+ a `ExperimentalWarning` y navegadores
  restringidos a `SecurityError`.
- **Cambios consolidados:**
  - Incorporada guardia temprana `if (DetermineServerRuntime()) return null;` en
    `libs/core/telemetry/src/lib/logic/drivers/internal/GetLocalStorageSafeReference.ts`.
  - Añadido bloque `try/catch`, verificación `'localStorage' in globalThis` y predicado de tipo
    `isValidStorageBridgeAction` (eliminando el casteo `as IStorageHardwareBridge`).
  - Purgada la terminología heredada (`OEDP-V17.0`, `SANEADO Zenith`, `búnker`) en la documentación
    TSDoc.
  - Actualizada `.docs-projects/libs/core/telemetry/CONTEXT-telemetry.md` (§4.2.C, §5 y §7).
- **Siguiente paso:** Conectar `PruneTelemetryCacheStrategy.ts` dentro de
  `PersistTelemetrySignalsToLocalStorage.ts` para reemplazar el truncamiento ciego `.slice(-100)`.
