# UPDATE 2026-11-24 — Reconciliación Fase 6.1 (`libs/contracts`)

- **Contexto:** Auditoría y alineación de `.docs-projects/libs/contracts/CONTEXT-contracts.md`
  frente a los `31` archivos reales de `libs/contracts/` y al estándar
  `.docs/00-gobernanza-y-calidad/03_estandar_nomenclatura_iso_atomicidad_y_contratos_zod.md` (Fase
  6.1 de `TODO-DOCS.md`).
- **Cambios consolidados:**
  - Estandarizada la ficha bajo las `8` secciones canónicas (incorporando
    `1. Encabezado y Metadatos`, `4.1. Árbol Lógico` y `5. Estado de Avance Real`).
  - Documentada la brecha de dependencia implícita (`zod` ausente en `libs/contracts/package.json`)
    y la deuda de nomenclatura (`SovereignTaxIdentifier`, `UserIdentifier`,
    `Zenith`/`Búnker`/`Aduana` en `README.md`/TSDoc).
  - Registrada la fragmentación interna de `IdentityAccessRole.schema.ts` vs
    `UserAccessRole.schema.ts` (y su consumo por `IdentityProfile.schema.ts`), el enum inline
    duplicado en `IdentityAuthorityAudit.schema.ts`, el formato plano + clave
    `INFRASTRUCTURE_CORE_AUDITOR` en `identity/i18n/`, la ubicación de `ProfileSessionPolicy` en
    `src/index.ts` y el estado vacío de `pmf/` y `social/`.
  - Actualizada la Sección 8 al protocolo vigente `FD-GRANULAR-SNAPSHOT-PROTOCOL-02`
    (`_granular-snapshoots`).
