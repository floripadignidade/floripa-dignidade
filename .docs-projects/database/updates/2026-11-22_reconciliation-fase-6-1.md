# UPDATE 2026-11-22 — Reconciliación Fase 6.1 (`database/`)

- **Contexto:** Auditoría y alineación de `.docs-projects/database/CONTEXT-database.md` frente a los
  esquemas SQL reales (`database/00_`, `02_`, `03_`) y los estándares actualizados de `.docs/` (Fase
  6.1 de `TODO-DOCS.md`).
- **Cambios consolidados:**
  - Estandarizado el documento exactamente bajo las `8` secciones canónicas
    (`Encabezado y Metadatos`, `Objetivo Ontológico`, `Convenciones`,
    `Arquitectura Interna + Árbol Lógico`, `Estado de Avance Real`, `Dependencias`,
    `Desalineamientos` y `Guía de Snapshots Granulares`).
  - Documentada la eliminación física de `database/01_identity_identities_ledger.sql` y la cobertura
    completa de las `12` tablas + `1` bucket (`00_` + `02_`) y `10` tablas / `2` enums Payload CMS
    (`03_`).
  - Rectificada la nota errónea de `INDEX-ECOSYSTEM.md`:
    `newsletter_subscribers.activation_correlation_id` **sí existe** en
    `database/02_ecosystem_operational_ledgers.sql`.
  - Registrado el contraste pendiente entre `project_financial_ledger` (`02_`) y
    `financial-ingestion-engine` para verificación con código fuente en su turno.
  - Actualizada la Sección 8 al protocolo vigente `FD-GRANULAR-SNAPSHOT-PROTOCOL-02`
    (`_granular-snapshoots`).

  ***
