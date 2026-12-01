# Fragmento de Contexto: Línea Base `database/`

- **Fecha:** 2026-11-20
- **Estado:** 3 migraciones (`00_`, `02_`, `03_`) documentadas y sincronizadas con Supabase.
- **Hallazgos clave registrados en `CONTEXT.md`:**
  - Falta numeración `01_` (integrada en `00_`).
  - `system_telemetry_logs` usa camelCase entrecomillado; resto en `snake_case`.
  - CMS (`SERIAL`) y Ledgers (`UUID`) desacoplados sin FK cruzada.
- **Siguiente paso sugerido:** Contrastar contratos Zod en `libs/contracts` contra estos schemas SQL
  para validar paridad exacta de enums y restricciones.
