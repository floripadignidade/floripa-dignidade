# UPDATE 2026-11-24 — Reconciliación Fase 6.1 (`libs/shared/utility`)

- **Contexto:** Auditoría y reparación de `.docs-projects/libs/shared/utility/CONTEXT-utility.md`
  contra los `30` archivos reales del paquete (`29` con contenido + `README.md` vacío) y
  `database/02_ecosystem_operational_ledgers.sql` (Fase 6.1 de `TODO-DOCS.md`).
- **Cambios consolidados:**
  - Reparado el formato Markdown roto en las secciones `4.2` a `8` y estandarizadas las `8`
    secciones canónicas con estados `[IMPLEMENTADO]`, `[PARCIAL]` y `[PROYECTADO]`.
  - Rectificada la referencia a `media-vault`: está provisionado con `public = TRUE` en
    `database/02_` (no en `00_`) y restringe MIME a imágenes/PDF, creando incompatibilidad con
    `video/*` y `audio/*` admitidos por `MultimediaEvidence.schema.ts`.
  - Documentados hallazgos adicionales: longitud `> 150` líneas en `PersistMultimediaEvidence.ts` y
    `ExecuteCloudStorageUpload.ts`, header `X-Powered-By: Floripa-Dignidade-Zenith-Engine`,
    correlación aislada en `MaskCitizenIdentity` y deuda léxica (`Sovereign*`, `OEDP-V17.0`).
  - Actualizada la Sección `8` al protocolo `FD-GRANULAR-SNAPSHOT-PROTOCOL-02`.
