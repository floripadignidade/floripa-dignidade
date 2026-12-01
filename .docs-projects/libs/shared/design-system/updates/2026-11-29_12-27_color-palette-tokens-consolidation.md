# UPDATE 2026-11-29 12:27 — Ola 3.1 (`libs/shared/design-system`): Consolidación de `ColorPalette.tokens.ts` (`Aparato 2`)

- **Contexto:** Segundo aparato serial de la Ola 3.1 (`@floripa-dignidade/shared-design-system`).
  `ColorPalette.tokens.ts` catalogaba solo `9` colores mediante casteo `as IColorHex`, omitiendo
  `navyDeepBlueDarker` (`#002244`), `oceanBayBlue` (`#005C99`), `actionAmberHover` (`#D48806`) y
  `canvasSlatePage` (`#F8FAFC`) y conservando `OEDP-V17.0`.
- **Cambios consolidados:**
  - Consolidados los `13` tokens cromáticos oficiales de `ADR 0029` en `GLOBAL_COLOR_DEFINITION`.
  - Sustituidos todos los casteos `as IColorHex` por validación runtime `ColorHexSchema.parse(...)`
    y sellado con `Object.freeze(...)`.
  - Actualizada cabecera TSDoc (`@file`, `OEDP-V18.1`, `WCAG 2.2 AAA`) y
    `.docs-projects/libs/shared/design-system/CONTEXT-design-system.md` (§2, §3, §4.1, §4.2.B, §5 y
    §7).
- **Siguiente paso:** Actualizar `libs/shared/design-system/src/index.ts` para consumir
  `GLOBAL_COLOR_DEFINITION.{actionAmberHover, canvasSlatePage}` y reemplazar `export *` por
  exportaciones nominales explícitas (Aparato 3 de Ola 3.1).
