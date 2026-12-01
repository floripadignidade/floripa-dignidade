# UPDATE 2026-11-27 16:25 — Ola 2.2 (`libs/core/exceptions`): Exposición de `TExtendedHttpErrorCategoryLiteral` en `src/index.ts`

- **Contexto:** Primer aparato serial de la Ola 2.2 (`@floripa-dignidade/exceptions`).
  `libs/core/exceptions/src/index.ts` exportaba `MapHttpErrorToException`, omitiendo el tipo público
  `TExtendedHttpErrorCategoryLiteral` que acompaña al mapa forense RFC 9110.
- **Cambios consolidados:**
  - Exportado nominalmente `type TExtendedHttpErrorCategoryLiteral` en
    `libs/core/exceptions/src/index.ts` (respetando `verbatimModuleSyntax: true`).
  - Ordenados alfabéticamente los bloques de exportación nominal de contratos y saneados los
    comentarios TSDoc (`Contratos Estructurales`, `Contratos Lingüísticos`).
  - Actualizada `.docs-projects/libs/core/exceptions/CONTEXT-exceptions.md` (§4.2.D, §5 y §7).
- **Siguiente paso:** Completar la cobertura de los `5` códigos faltantes en `src/lib/i18n/`
  (`ExceptionsI18n.schema.ts` + `{pt-BR,es-ES,en-US}.json`) y purgar `"Neural Sentinel"` (Aparato 2
  de Ola 2.2).
