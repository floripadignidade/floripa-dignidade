# UPDATE 2026-11-29 12:16 — Ola 3.1 (`libs/shared/design-system`): Inmutabilidad `tokens`, Versión `1.3.1` y Purga Léxica en `DesignSystem.schema.ts`

- **Contexto:** Primer aparato serial de la Ola 3.1 (`@floripa-dignidade/shared-design-system`).
  `DesignSystem.schema.ts` fijaba `schemaVersion.default('1.3.0')` frente a `'1.3.1'`, omitía
  `.readonly()` en el nodo `tokens` y conservaba terminología heredada (`Sovereign Data`,
  `LEY ZENITH`, `Neural Sentinel`, `Bóveda`, `ADN`).
- **Cambios consolidados:**
  - Actualizado `schemaVersion` a `.default('1.3.1')`.
  - Añadidos `.readonly()` y `.describe(...)` en `tokens`, `accessibilityStandard` y raíz de
    `DesignSystemSchema`.
  - Purgada toda terminología heredada, añadida etiqueta `@file` y normalizado parámetro en
    `RawColorHexSchema`.
  - Actualizada `.docs-projects/libs/shared/design-system/CONTEXT-design-system.md` (§2, §3, §4.1,
    §4.2.A, §5 y §7).
- **Siguiente paso:** Consolidar los tokens institucionales (`#002244`, `#005C99`, `#D48806`,
  `#F8FAFC`) en `ColorPalette.tokens.ts` reemplazando casteos `as IColorHex` por
  `ColorHexSchema.parse(...)` (Aparato 2 de Ola 3.1).
