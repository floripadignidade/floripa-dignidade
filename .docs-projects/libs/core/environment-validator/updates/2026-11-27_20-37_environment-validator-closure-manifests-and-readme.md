# UPDATE 2026-11-27 20:37 — Ola 2.3 (`libs/core/environment-validator`): Cierre 6/6 — Manifiestos, Source-First y `README.md`

- **Contexto:** Sexto y último aparato serial de la Ola 2.3 sobre
  `@floripa-dignidade/environment-validator`. `package.json` mantenía `"version": "1.2.0"` y
  `"Bunker Core"`, `project.json` emitía `outputs` a `dist/out-tsc/` sin `--noEmit`, `tsconfig.json`
  conservaba `"references"` y `OEDP-V17.0 - Zenith`, y `README.md` conservaba jerga heredada
  (`The Aduana`, `Zenith`, `búnker`, `Swarm Integration`, `Neural Sentinel`).
- **Cambios consolidados:**
  - Sincronizada `"version": "1.3.1"` y purgada `"Bunker Core"` en `package.json`.
  - Actualizado `project.json` (`typecheck`: `tsc -p ... --noEmit` sin `outputs` en
    `dist/out-tsc/`).
  - Alineados `tsconfig.json` (retiro de `"references"` y `"files": []`, inclusión de
    `["src/**/*.ts", "src/**/*.json"]`) y `tsconfig.lib.json` (retiro de `"outDir"` y comentarios
    heredados) bajo _Source-First_ puro.
  - Reescrito íntegramente `libs/core/environment-validator/README.md` bajo `OEDP-V18.1` e ISO/IEC
    11179 con diagrama `mermaid` cerrado y comandos `pnpm`.
  - Actualizada `.docs-projects/libs/core/environment-validator/CONTEXT-environment-validator.md`
    sellando la **Ola 2.3 al `6/6`**.
- **Siguiente paso:** Iniciar la **Ola 2.4 (`@floripa-dignidade/analytics`)** auditando sus `15`
  archivos fuente junto con su endpoint receptor `/api/analytics/events`.
