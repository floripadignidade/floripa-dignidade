# UPDATE 2026-11-27 21:17 — Ola 2.4 (`libs/core/analytics`): Cierre 5/5 — Manifiestos, Source-First y `README.md`

- **Contexto:** Quinto y último aparato serial de la Ola 2.4 sobre `@floripa-dignidade/analytics`.
  `package.json` conservaba `"Bunker Core"`, `project.json` declaraba `outputs` hacia
  `dist/out-tsc/` sin `--noEmit`, `tsconfig*.json` conservaba `"references"` / `"outDir"` /
  comentarios heredados y `README.md` mantenía formato de prompt con `type:data` y `"búnker"`.
- **Cambios consolidados:**
  - Purgada `"Bunker Core"` en `package.json` bajo prosa técnica ISO/IEC 11179 & 25010.
  - Actualizado `project.json` (`typecheck`: `tsc -p ... --noEmit` sin `outputs` en
    `dist/out-tsc/`).
  - Alineados `tsconfig.json` (retiro de `"references"` y `"files": []`, inclusión de
    `["src/**/*.ts", "src/**/*.json"]`) y `tsconfig.lib.json` (retiro de `"outDir"` y comentarios
    heredados) bajo _Source-First_ puro.
  - Reescrito `libs/core/analytics/README.md` bajo `OEDP-V18.1` (`type:logic`, diagrama `mermaid`
    cerrado y flujo LGPD real).
  - Actualizada `.docs-projects/libs/core/analytics/CONTEXT-analytics.md` sellando la **Ola 2.4 al
    `5/5`**.
- **Siguiente paso:** Iniciar la **Ola 2.5 (`@floripa-dignidade/resend-provider`)** auditando los
  `8` archivos fuente de `libs/core/communication-providers/resend` junto con su consumidor activo
  en `libs/modules/newsletter`.
