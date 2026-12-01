# UPDATE 2026-11-20 — Línea Base Inicial (`libs/modules/messaging-engine`)

- **Contexto:** Auditoría conceptual completa de `@floripa-dignidade/messaging-engine` (`v1.7.1`, 57
  archivos).
- **Subdominios registrados:** Notificaciones de sistema, Web Push PWA, Mensajería directa P2P,
  Buzón unificado cronológico, Presencia en tiempo real, Action Hubs, Membresías y Democracia
  líquida.
- **Hallazgos críticos:**
  1. Las 5 tablas `*_ledger` y la Edge Function `deliver-push-signal` no existen todavía en
     `database/`.
  2. El hook `'use client'` `usePresenceTransmissionConnector` invoca
     `ExecutePresenceSyncTransaction` -> `ValidateEnvironmentAduana()`
     (`SUPABASE_SERVICE_ROLE_KEY`), incompatible con navegador.
  3. `ValidateGroupCreationAuthority` exige roles obsoletos (`ROOT`, `ADMINISTRATOR`, etc.)
     bloqueando al 100% de roles reales de `@floripa-dignidade/contracts`.
  4. `DelegateVotingAuthority` solo exige `challenge.length >= 4` sin verificación criptográfica
     real; UUIDs sin enmascaramiento efectivo en telemetría Push/DM; átomos duplicados de firma de
     presencia y plataforma.
- **Siguiente paso:** Verificar en `apps/floripa-dignidade` qué partes de mensajería/presencia están
  ya expuestas o conectadas.

---
