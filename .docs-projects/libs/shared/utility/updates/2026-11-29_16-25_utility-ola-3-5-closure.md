# UPDATE 2026-11-29 16:25 — Ola 3.5 (`libs/shared/utility`): Cierre Integral `3/3` (Cierre de Ola 3 `libs/shared/`)

- **Contexto:** Cierre completo de la **Ola 3.5** sobre `@floripa-dignidade/shared-utility` (`31`
  archivos incluyendo el nuevo entrypoint `src/server.ts`), sellando el **100% (`5/5`) de la Ola 3
  (`libs/shared/`)**.
- **Cambios consolidados:**
  - **Aparato 1 (Cabeceras, Estilos, Presencia y Masking LGPD):** Eliminadas `X-Powered-By` y
    `X-XSS-Protection` en `GlobalSecurityHeaders.json`; congelamiento en `GlobalSecurityHeaders.ts`;
    corrección `.trim()` en `ApplyCitizenNameMask.ts` y `ApplyElectronicMailMask.ts`; reemplazo de
    casteos `as` por `.parse()`, `ResolveCorrelationIdentifier` y `Object.freeze` en
    `MaskSovereignIdentity.ts`; purga léxica en `DetermineTargetPresenceStatus.ts`,
    `GlobalStyleClassMerger.ts` y `MaskSovereignIdentity.schema.ts`.
  - **Aparato 2 (Almacenamiento Multimedia `storage/`):** Eliminación de doble `CRITICAL` /
    `ReportForensicException` y reducción `<= 150` líneas en `PersistMultimediaEvidence.ts` y
    `ExecuteCloudStorageUpload.ts`; soporte `PUBLIC`/`AUTHENTICATED` y codificación segura en
    `BuildStorageAccessUrl.ts`; guardas defensivas y purga `OEDP-V18.1` en esquemas y átomos de
    `storage/`.
  - **Aparato 3 (Aislamiento `./server`, Manifiestos y Documentación):** Creado `src/server.ts` y
    registrado `@floripa-dignidade/shared-utility/server` en `package.json`, `tsconfig.base.json`,
    `apps/floripa-dignidade/tsconfig.app.json` y `apps/content-manager-system/tsconfig.app.json`;
    dejado `src/index.ts` puramente isomórfico (`SHARED_UTILITY_VERSION = '1.3.0'`); alineados
    `package.json` (`"1.3.0"`), `project.json` (`--noEmit`), `tsconfig.json` / `tsconfig.lib.json`
    (_Source-First_ puro); redactado `README.md` y actualizada `CONTEXT-utility.md`.
- **Siguiente paso:** Verificar el estado físico en disco de **Ola 2.5
  (`@floripa-dignidade/resend-provider`)** y sincronizar `.docs/TODO-DOCS.md` antes de iniciar la
  **Ola 4 (`libs/engines/`)**.
