# CONTEXT-design-system — Sistema de Diseño y Tokens Visuales (`libs/shared/design-system`)

## 1. Encabezado y Metadatos

- **Ruta real en el monorepo:** `libs/shared/design-system`
- **Archivo conceptual:** `.docs-projects/libs/shared/design-system/CONTEXT-design-system.md`
- **Paquete:** `@floripa-dignidade/shared-design-system` (`v1.3.1` sincronizada en `package.json`,
  `SHARED_DESIGN_SYSTEM_VERSION` y `DesignSystemSchema`, `private: true`, `type: "module"`,
  `sideEffects: false`, `exports: { ".": "./src/index.ts" }`)
- **Tags Nx:** `scope:shared`, `type:logic`, `platform:isomorphic`
- **Verificación (`pnpm`):**
  - `pnpm exec nx typecheck @floripa-dignidade/shared-design-system`
    (`tsc -p libs/shared/design-system/tsconfig.lib.json --noEmit`)
  - `pnpm exec nx lint @floripa-dignidade/shared-design-system` (`@nx/eslint:lint`)
  - `pnpm exec nx build @floripa-dignidade/shared-design-system` (`@nx/js:swc` $\rightarrow$
    `dist/libs/shared/design-system`)
  - `pnpm audit:workspace`
- **Estándares aplicables:** OEDP-V18.1 (Source-First / Clean Paths), ISO/IEC 11179, ISO/IEC 25010,
  ISO/IEC 40500 / W3C WCAG 2.2 AAA, ADR 0029 (identidad visual institucional).

---

## 2. Objetivo Ontológico y Fronteras

- **Responsabilidad única:** Proveer la Única Fuente de Verdad (SSOT) lógica de la identidad visual
  institucional de Floripa Dignidade: contratos Zod con Branded Types para colores hexadecimales,
  escalas tipográficas, sistema de espaciado, accesibilidad y la instancia global certificada
  `GlobalThemeConfiguration`.
- **Lo que SÍ hace:**
  - Valida formatos hexadecimales (`#RGB` / `#RRGGBB`) normalizados a mayúsculas mediante
    `ColorHexSchema` (`IColorHex` branded).
  - Define la taxonomía `TypographyScaleSchema` (`DISPLAY`, `HEADING_1..3`, `BODY_LARGE`,
    `BODY_DEFAULT`, `BODY_SMALL`, `CAPTION`).
  - Define `DesignSystemSchema` (inmutabilidad `.readonly()` integral incluyendo `tokens`, paleta de
    `13` roles cromáticos, grilla `4px` / max `1280px`, jerarquía `Inter` + `Lexend`, parámetros
    WCAG/touch `44px`, `schemaVersion: '1.3.1'`).
  - Consolida y congela `GLOBAL_COLOR_DEFINITION` (`13` tokens institucionales validados mediante
    `ColorHexSchema.parse`, incluyendo `#002244`, `#005C99`, `#D48806` y `#F8FAFC`) y exporta
    `GlobalThemeConfiguration` congelada en profundidad (`freezeDesignSystemSnapshotAction`).
- **Lo que NO hace:**
  - No depende de React, DOM, Tailwind, CSS ni librerías de iconos (`Zero UI Dependencies` para
    tree-shaking puro).
  - No define props de componentes React (reside en `libs/shared/ui-contracts`) ni renderiza
    componentes (reside en `libs/shared/ui-foundry`).
  - No implementa aún instancias activas para modo `DARK` o alto contraste en runtime (solo declara
    las banderas/enum en el esquema).

---

## 3. Convenciones e Invariantes Obligatorios

1. **Cero dependencias de UI:** Prohibido importar React, Next.js o librerías de componentes en este
   módulo (únicamente `zod` y `@swc/helpers`).
2. **Branded Types cromáticos sin casteos:** Todo token en `GLOBAL_COLOR_DEFINITION` se valida en
   carga mediante `ColorHexSchema.parse(...)` y se congela con `Object.freeze(...)`.
3. **Semántica documentada (`.describe()`) e inmutabilidad profunda (`.readonly()`):** Cada grupo de
   `DesignSystemSchema` (incluido `tokens`) termina en `.readonly()` y `.describe()`, y todas las
   subramas de `GlobalThemeConfiguration` se congelan con `Object.freeze`.
4. **Accesibilidad base:** Área táctil mínima por defecto de `44px`, `baseLineHeightNumeric >= 1.5`
   (`1.6` en `GlobalThemeConfiguration`), banderas de movimiento reducido y alto contraste.
5. **Barril Nominal y Source-First:** `src/index.ts` exporta nominalmente valores y tipos (cero
   `export *`); `tsconfig.json` y `tsconfig.lib.json` fijan `composite: false`, `noEmit: true`,
   `declaration: false`, `verbatimModuleSyntax: true`, cero `"references"` en `tsconfig.json`, cero
   `"outDir"` residual en `tsconfig.lib.json`, y `project.json` ejecuta `tsc --noEmit` + `lint` con
   `cache: true`.

---

## 4. Arquitectura Interna y Mapa de Aparatos

### 4.1. Árbol Lógico (`8` archivos)

```text
libs/shared/design-system/
├── package.json | project.json | README.md | tsconfig.json | tsconfig.lib.json
└── src/
    ├── index.ts                                  # Master Barrel nominal + GlobalThemeConfiguration (deep freeze)
    └── lib/
        ├── schemas/
        │   └── DesignSystem.schema.ts            # ColorHexSchema, TypographyScaleSchema, DesignSystemSchema (v1.3.1, .readonly)
        └── tokens/
            └── ColorPalette.tokens.ts            # GLOBAL_COLOR_DEFINITION (13 colores validados con .parse y Object.freeze)
```

### 4.2. Ficha Funcional por Aparato

#### A. `src/lib/schemas/DesignSystem.schema.ts` (`139` líneas)

- **Propósito:** Definir la validación Zod de tokens visuales, tipografía y accesibilidad bajo
  `OEDP-V18.1`.
- **Contratos:**
  - `ColorHexSchema` / `IColorHex`: `#RGB` o `#RRGGBB` trimado, transformado a mayúsculas y marcado
    `.brand<'ColorHex'>()`.
  - `TypographyScaleSchema`: `8` niveles tipográficos nominales (`DISPLAY` a `CAPTION`).
  - `DesignSystemSchema` (`.readonly()` integral): `schemaVersion` (`default('1.3.1')`), `themeMode`
    (`LIGHT | DARK | SYSTEM`), `tokens` (`.readonly()`: `colorPalette` con `13` slots `.readonly()`,
    `spacingSystem` `.readonly()`, `typographyHierarchy` `.readonly()`) y `accessibilityStandard`
    (`.readonly()`).

#### B. `src/lib/tokens/ColorPalette.tokens.ts` (`48` líneas)

- **Propósito:** Catalogar y congelar (`Object.freeze`) los `13` tokens cromáticos institucionales
  validados mediante `ColorHexSchema.parse(...)` sin casteos `as`: `navyDeepBlue` (`#003366`),
  `navyDeepBlueDarker` (`#002244`), `oceanBayBlue` (`#005C99`), `bridgeLightBlue` (`#4A90E2`),
  `actionAmberOrange` (`#F5A623`), `actionAmberHover` (`#D48806`), `pureWhite` (`#FFFFFF`),
  `canvasSlatePage` (`#F8FAFC`), `slateDarkGray` (`#1E293B`), `slateMutedGray` (`#64748B`),
  `statusErrorRed` (`#E11D48`), `statusSuccessGreen` (`#10B981`), `statusWarningAmber` (`#FBBF24`).

#### C. `src/index.ts` (`95` líneas)

- **Propósito:** Construir y congelar en profundidad `GlobalThemeConfiguration` (`Inter`, `Lexend`,
  `baseLineHeightNumeric: 1.6`, `baseUnitQuantity: 4`, `containerMaxWidthQuantity: 1280`,
  `minimumTouchAreaSizeQuantity: 44`) consumiendo íntegramente `GLOBAL_COLOR_DEFINITION` y exponer
  nominalmente `SHARED_DESIGN_SYSTEM_VERSION = '1.3.1'`, esquemas, tipos y tokens sin `export *`.

#### D. Manifiestos, TS/Nx y `README.md`

- Nivelados a `v1.3.1`, _Source-First_ puro (`lint` + `typecheck --noEmit` + `cache: true`, cero
  `"references"`, cero `"outDir"`, cero metáforas heredadas) y `README.md` bajo `OEDP-V18.1`.

---

## 5. Estado de Avance Real

- **`[IMPLEMENTADO]`** **Ola 3.1 (`4/4`) completada:**
  - `DesignSystem.schema.ts` (`schemaVersion: '1.3.1'`, `.readonly()` en `tokens` y purga léxica).
  - `ColorPalette.tokens.ts` (`13` tokens validados con `ColorHexSchema.parse` + `Object.freeze`).
  - `src/index.ts` (exportaciones nominales explícitas + congelamiento profundo de
    `GlobalThemeConfiguration`).
  - `package.json` (`1.3.1`), `project.json` (`lint` + `cache: true` + `--noEmit`), `tsconfig*.json`
    (_Source-First_ puro) y `README.md` (`OEDP-V18.1`).
- **`[PROYECTADO]`** Mapa físico de tamaños/pesos por nivel de `TypographyScaleSchema`, instancia
  `DARK` / alto contraste en runtime, sincronía con `apps/floripa-dignidade/tailwind.config.js` en
  `Ola 6.1` (evaluando formato ESM/JSON compatible con Node 20 sin romper _Source-First_) y pruebas
  unitarias en `tests/`.

---

## 6. Dependencias y Flujo de Datos

- **Consume:** `zod`, `@swc/helpers` (cero dependencias de otros workspaces del monorepo).
- **Consumido por:** `libs/shared/ui-contracts`, `libs/shared/ui-foundry` y aplicaciones
  (`apps/floripa-dignidade`, `apps/content-manager-system`).

---

## 7. Desalineamientos Detectados y Propuestas de Mejora Gradual

### Resueltos en Ola 3.1 (`4/4` Aparatos — Cierre Completado)

- **Versión por defecto `'1.3.1'`, `.readonly()` en `tokens` y purga léxica en
  `DesignSystem.schema.ts`** (Aparato 1).
- **Consolidación de los `13` tokens (`#002244`, `#005C99`, `#D48806`, `#F8FAFC`), eliminación de
  casteos `as IColorHex` vía `ColorHexSchema.parse(...)` y sellado `Object.freeze` en
  `ColorPalette.tokens.ts`** (Aparato 2).
- **Eliminación de constantes duplicadas, congelamiento profundo de `GlobalThemeConfiguration` y
  exportaciones nominales explícitas (cero `export *`) en `src/index.ts`** (Aparato 3).
- **Sincronización `package.json` (`1.3.1`), target `lint` + `cache: true` + `--noEmit` en
  `project.json`, `tsconfig*.json` (_Source-First_ puro) y `README.md` (`OEDP-V18.1`)** (Aparato 4).

### Mejoras Pendientes (Ciclo de Apps / Tema Oscuro)

1. **Sincronía con `apps/floripa-dignidade/tailwind.config.js` (`Ola 6.1`):**
   - _Hallazgo:_ `tailwind.config.js` (`.js` ESM en Node 20) define sus escalas inline porque Node
     20 no importa `.ts` directamente sin compilación intermedia.
   - _Propuesta gradual:_ Al intervenir `apps/floripa-dignidade` en `Ola 6.1`, evaluar migrar a
     `tailwind.config.ts` (si Next/Tailwind `jiti` lo soporta limpio) o exportar un JSON mínimo de
     tokens si aporta valor sin sobreingeniería.
2. **Paleta `DARK` y validación de pares WCAG (`Futuro`):**
   - _Propuesta gradual:_ Definir instancia `DarkThemeConfiguration` cuando se habilite selector de
     tema en cliente (`ui-foundry` / `state-store`).

---

## 8. Guía de Snapshots Granulares (`FD-GRANULAR-SNAPSHOT-PROTOCOL-02`)

Para auditar o modificar este paquete desde `_granular-snapshoots/targets-list.txt`
(`pnpm run granular`):

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\shared\design-system
```
