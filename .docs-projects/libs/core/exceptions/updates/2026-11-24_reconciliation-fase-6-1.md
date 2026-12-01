# UPDATE 2026-11-24 — Reconciliación Fase 6.1 (`libs/core/exceptions`)

- **Contexto:** Auditoría y alineación de
  `.docs-projects/libs/core/exceptions/CONTEXT-exceptions.md` frente a los `15` archivos reales del
  paquete (Fase 6.1 de `TODO-DOCS.md`).
- **Cambios consolidados:**
  - Estandarizada la ficha bajo las `8` secciones canónicas (`1. Encabezado y Metadatos`,
    `4.1. Árbol Lógico`, `5. Estado de Avance Real`, etc.).
  - Documentados nuevos hallazgos verificados en código: omisión de
    `TExtendedHttpErrorCategoryLiteral` en `src/index.ts`, formato plano + metáfora
    `"Neural Sentinel"` en `src/lib/i18n/`, deuda léxica en `README.md`/TSDoc, `"references"`
    residual en `tsconfig.json` y ruta `../../../../dist` en `tsconfig.lib.json`.
  - Corregida la referencia a `CONTEXT-exceptions.md` y actualizada la Sección `8` al protocolo
    `FD-GRANULAR-SNAPSHOT-PROTOCOL-02`.
