# `@floripa-dignidade/shared-design-system`

**Versión:** `1.3.1` · **Estándar:** OEDP-V18.1 / ISO/IEC 11179 / ISO/IEC 25010 / W3C WCAG 2.2 AAA /
ADR 0029  
**Etiquetas Nx:** `scope:shared`, `type:logic`, `platform:isomorphic`

Única Fuente de Verdad (SSOT) lógica para la identidad visual institucional de Floripa Dignidade.
Define contratos Zod inmutables, Branded Types cromáticos (`IColorHex`), catálogo de tokens
oficiales (`GLOBAL_COLOR_DEFINITION`) e instancia global congelada en profundidad
(`GlobalThemeConfiguration`) sin dependencias de UI ni DOM para garantizar tree-shaking puro.

---

## Arquitectura del Módulo

```mermaid
flowchart LR
  A[DesignSystem.schema.ts] -->|ColorHexSchema.parse| B[ColorPalette.tokens.ts]
  B -->|GLOBAL_COLOR_DEFINITION 13 tokens| C[src/index.ts]
  A -->|DesignSystemSchema.parse| C
  C -->|freezeDesignSystemSnapshotAction| D[GlobalThemeConfiguration]
```

### Componentes Principales

- **`DesignSystem.schema.ts` (`src/lib/schemas/DesignSystem.schema.ts`):** Define `ColorHexSchema`
  (normalizado en mayúsculas con marca nominal `'ColorHex'`), `TypographyScaleSchema` (`8` niveles
  de escala tipográfica) y `DesignSystemSchema` (`.readonly()` integral sobre `tokens`,
  `colorPalette`, `spacingSystem`, `typographyHierarchy` y `accessibilityStandard`).
- **`ColorPalette.tokens.ts` (`src/lib/tokens/ColorPalette.tokens.ts`):** Exporta
  `GLOBAL_COLOR_DEFINITION` sellado con `Object.freeze(...)` conteniendo los `13` tokens
  institucionales validados por `ColorHexSchema.parse(...)` (incluyendo `#003366`, `#002244`,
  `#005C99`, `#4A90E2`, `#F5A623`, `#D48806`, `#FFFFFF`, `#F8FAFC`, `#1E293B`, `#64748B`, `#E11D48`,
  `#10B981`, `#FBBF24`).
- **`src/index.ts`:** Construye y congela en profundidad `GlobalThemeConfiguration` (`Inter`,
  `Lexend`, `baseLineHeightNumeric: 1.6`, `minimumTouchAreaSizeQuantity: 44`) y expone nominalmente
  `SHARED_DESIGN_SYSTEM_VERSION = '1.3.1'`, esquemas, tipos y tokens (cero `export *`).

---

## Comandos de Verificación (`pnpm`)

```bash
pnpm exec nx run-many -t lint typecheck --projects=@floripa-dignidade/shared-design-system --parallel=1
pnpm audit:workspace
pnpm format:check
```
