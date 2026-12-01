# UPDATE 2026-11-27 22:05 — Ola 2.5 (`libs/core/communication-providers`): Cierre 5/5 — Manifiestos, Source-First y `README.md`

- **Contexto:** Quinto y último aparato serial de la Ola 2.5 sobre
  `@floripa-dignidade/resend-provider`. `package.json` mantenía `"Bunker Core"`, `project.json`
  declaraba `outputs` hacia `dist/out-tsc/` sin `--noEmit`, `tsconfig*.json` conservaba
  `"references"` / `"outDir"` / comentarios heredados (`Zenith`, `OEDP-V17.0`, `búnker`), faltaba
  `README.md` y persistía el directorio vacío `others/`.
- **Cambios consolidados:**
  - Purgada `"Bunker Core"` en `package.json` bajo prosa técnica `ISO/IEC 11179 & 25010`.
  - Actualizado `project.json` (`typecheck`: `tsc -p ... --noEmit` sin `outputs` en
    `dist/out-tsc/`).
  - Alineados `tsconfig.json` (retiro de `"references"` y `"files": []`, inclusión de
    `["src/**/*.ts", "src/**/*.json"]`) y `tsconfig.lib.json` (retiro de `"outDir"` y comentarios
    heredados) bajo _Source-First_ puro.
  - Creado `libs/core/communication-providers/resend/README.md` bajo `OEDP-V18.1` con diagrama
    `mermaid` cerrado y comandos `pnpm`, e instruido el retiro físico de `others/`.
  - Actualizada
    `.docs-projects/libs/core/communication-providers/CONTEXT-communication-providers.md` sellando
    la **Ola 2.5 al `5/5`**.
- **Siguiente paso:** Iniciar la **Ola 2.6 (`@floripa-dignidade/routing`)** auditando sus `24`
  archivos fuente junto con `apps/floripa-dignidade/src/proxy.ts` y `libs/contracts/src/index.ts`.
