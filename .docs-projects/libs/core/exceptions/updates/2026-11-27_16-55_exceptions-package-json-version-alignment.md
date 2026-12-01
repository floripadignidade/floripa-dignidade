# UPDATE 2026-11-27 16:55 — Ola 2.2 (`libs/core/exceptions`): Alineación de Versión y Purga Léxica en `package.json`

- **Contexto:** Tercer aparato serial de la Ola 2.2 (`@floripa-dignidade/exceptions`).
  `libs/core/exceptions/package.json` mantenía `"version": "1.2.1"` frente a
  `CORE_EXCEPTIONS_VERSION = '1.3.2'` en `src/index.ts` y la metáfora `"Bunker Core"` en
  `"description"`.
- **Cambios consolidados:**
  - Actualizada `"version"` a `"1.3.2"` en `libs/core/exceptions/package.json`.
  - Purgado `"Bunker Core"` de `"description"`, reemplazado por prosa técnica ISO/IEC 11179 & 25010.
  - Actualizada `.docs-projects/libs/core/exceptions/CONTEXT-exceptions.md` (§1, §5 y §7).
- **Siguiente paso:** Nivelar `tsconfig.json` y `tsconfig.lib.json` (retirar `"references"`,
  corregir `../../../../dist` $\rightarrow$ `../../../dist`, incluir `"src/**/*.json"` y purgar
  comentarios heredados) como Aparato 4 de la Ola 2.2.
