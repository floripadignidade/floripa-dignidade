# Fragmento de Contexto: Línea Base `libs/core/telemetry`

- **Fecha:** 2026-11-20
- **Estado:** 49 archivos analizados; arquitectura de doble carril (Worker/Merkle/LocalStorage en
  cliente vs PostgREST directo en servidor).
- **Paridad con `database/02_ecosystem_operational_ledgers.sql`:**
  - Coincidencia exacta de los 13 campos con las columnas camelCase de `system_telemetry_logs`.
- **Hallazgos clave:**
  - Cerrojo FIFO (`runWithMerkleChainLock`) evita condiciones de carrera en el encadenamiento
    Merkle.
  - Bóveda local de 5 MiB con poda selectiva sacrificando DEBUG/INFO ante saturación.
  - Clave AES-GCM derivada de `SUPABASE_SERVICE_ROLE_KEY` sin KDF formal (candidato a mejora en fase
    de endurecimiento).
- **Siguiente paso:** Documentar `libs/core/analytics` (que delega el transporte y buffering a este
  módulo).
