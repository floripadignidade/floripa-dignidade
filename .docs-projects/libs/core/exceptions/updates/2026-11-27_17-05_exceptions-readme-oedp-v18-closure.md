# UPDATE 2026-11-27 17:05 — Ola 2.2 (`libs/core/exceptions`): Cierre 5/5 — Reescritura de `README.md` bajo `OEDP-V18.1`

- **Contexto:** Quinto y último aparato serial de la Ola 2.2 sobre `@floripa-dignidade/exceptions`.
  `libs/core/exceptions/README.md` conservaba formato de prompt antiguo (`PROMPT DE CONSTRUCCIÓN`),
  metáforas (`búnker`, `Soberanía`, `Neural Sentinel`, `ADN Estructural`) y nombres de propiedades
  obsoletos (`errorCode`, `statusCode`, `contextMetadata`).
- **Cambios consolidados:**
  - Reescrito íntegramente `libs/core/exceptions/README.md` con la arquitectura real vigente
    (`v1.3.2`, `10` códigos de `ErrorCodeSchema`, `GlobalBaseException` / `ValidationException` /
    `InternalSystemException`, `MapHttpErrorToException`, `TExtendedHttpErrorCategoryLiteral`,
    `i18n/` `10/10` y comandos `pnpm`).
  - Actualizada `.docs-projects/libs/core/exceptions/CONTEXT-exceptions.md` cerrando la Ola 2.2 al
    `5/5`.
- **Siguiente paso:** Iniciar la **Ola 2.3 — Paquete 3: `@floripa-dignidade/environment-validator`**
  auditando sus `15` archivos fuente y `CONTEXT-environment-validator.md`.
