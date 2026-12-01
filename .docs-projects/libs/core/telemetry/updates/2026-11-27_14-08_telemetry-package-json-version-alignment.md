# UPDATE 2026-11-27 14:08 — Ola 2.1 (`libs/core/telemetry`): Alineación de Versión y Purga Léxica en `package.json`

- **Contexto:** Octavo aparato serial de la Ola 2.1 (`@floripa-dignidade/telemetry`).
  `libs/core/telemetry/package.json` mantenía `"version": "1.5.1"` (frente a
  `CORE_TELEMETRY_VERSION = '1.6.2'` en `src/index.ts`) y la metáfora `"Bunker Core"` en
  `"description"`.
- **Cambios consolidados:**
  - Actualizada `"version"` a `"1.6.2"` en `libs/core/telemetry/package.json`.
  - Purgado `"Bunker Core"` de `"description"`, reemplazado por prosa técnica ISO/IEC 11179 & 25010.
  - Actualizada `.docs-projects/libs/core/telemetry/CONTEXT-telemetry.md` (§1, §5 y §7).
- **Siguiente paso:** Retirar `"references"` y sanear comentarios en
  `libs/core/telemetry/tsconfig.json` (Aparato 9) previa verificación contra
  `AuditWorkspaceTypeScriptConfig.ts`.
