# UPDATE 2026-11-27 17:00 — Ola 2.2 (`libs/core/exceptions`): Alineación _Source-First_ en `tsconfig.json` y `tsconfig.lib.json`

- **Contexto:** Cuarto aparato serial de la Ola 2.2 (`@floripa-dignidade/exceptions`).
  `tsconfig.json` mantenía `"references"` hacia `tsconfig.lib.json` con `"include": []`, y
  `tsconfig.lib.json` excluía `"../../../../dist"` (4 niveles) omitiendo `"src/**/*.json"` y
  conservando comentarios `ZENITH`/`búnker`.
- **Cambios consolidados:**
  - Retirados `"references"`, `"files": []` y comentarios heredados de
    `libs/core/exceptions/tsconfig.json`, declarando `"include": ["src/**/*.ts", "src/**/*.json"]`
    en cumplimiento de `AuditWorkspaceTypeScriptConfig.ts` (visibilidad ESLint Project Service +
    `extends: "../../../tsconfig.base.json"`).
  - Corregido `exclude` en `libs/core/exceptions/tsconfig.lib.json` (`"../../../../dist"`
    $\rightarrow$ `"../../../dist"` y `"../../../node_modules"`), añadido `"src/**/*.json"` en
    `"include"` y purgados comentarios heredados.
  - Actualizada `.docs-projects/libs/core/exceptions/CONTEXT-exceptions.md` (§5 y §7).
- **Siguiente paso:** Reescribir `libs/core/exceptions/README.md` bajo `OEDP-V18.1` e ISO/IEC 11179
  para cerrar el Paquete 2 (`5/5` Aparatos) antes de iniciar
  `@floripa-dignidade/environment-validator`.
