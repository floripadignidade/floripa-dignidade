# UPDATE 2026-11-27 16:50 — Ola 2.2 (`libs/core/exceptions`): Cobertura `10/10` en `i18n/` y Purga Léxica

- **Contexto:** Segundo aparato serial de la Ola 2.2 (`@floripa-dignidade/exceptions`).
  `ExceptionsI18n.schema.ts` y los diccionarios `{pt-BR,es-ES,en-US}.json` cubrían únicamente `5` de
  los `10` códigos definidos en `ErrorCodeSchema` y contenían `"Neural Sentinel"` en
  `INTERNAL_SYSTEM_FAILURE`.
- **Cambios consolidados:**
  - Ampliados `ExceptionsI18n.schema.ts` y `{pt-BR,es-ES,en-US}.json` con paridad exacta `10/10`
    incorporando `INFRASTRUCTURE_BOOTSTRAP_FAULT`, `CRYPTOGRAPHIC_SIGNATURE_MISMATCH`,
    `PAYLOAD_TOO_LARGE`, `RATE_LIMIT_EXCEEDED` y `CONFLICT_DUPLICATE_RESOURCE`.
  - Eliminada la metáfora `"Neural Sentinel"` en los `3` diccionarios y saneados los comentarios
    TSDoc de `ExceptionsI18n.schema.ts` bajo `OEDP-V18.1` / ISO/IEC 11179.
  - Actualizada `.docs-projects/libs/core/exceptions/CONTEXT-exceptions.md` (§2, §4.1, §4.2.D, §5 y
    §7).
- **Siguiente paso:** Alinear la versión (`1.2.1` $\rightarrow$ `1.3.2`) y purgar `"Bunker Core"` en
  `libs/core/exceptions/package.json` (Aparato 3 de Ola 2.2).
