# Actualización Incremental: Migración SQL `04_citizen_credentials_and_sessions.sql` (`database/`)

**Fecha:** `2026-12-02 21:19` (`America/Sao_Paulo`)  
**Alcance:** `database/04_citizen_credentials_and_sessions.sql` y
`SupabaseExpectedResourcesCatalog.ts`

---

## Resumen de Cambios Aplicados

1. **Creado `database/04_citizen_credentials_and_sessions.sql` (100% idempotente):**
   - Tabla `public.citizen_auth_credentials` enlazada por FK `ON DELETE CASCADE` a
     `public.citizen_identities_ledger(citizen_id)`, con hash PBKDF2-SHA256, sal, contador de
     intentos fallidos (`>= 0`), marca `locked_until_timestamp_iso` (índice parcial) y disparador
     `trg_citizen_auth_credentials_update_timestamp` (`SECURITY INVOKER`).
   - Tabla `public.citizen_federated_identities` enlazada a `citizen_identities_ledger(citizen_id)`
     con restricción única `(provider_identifier, provider_subject_identifier)` para
     `GOOGLE_IDENTITY`, `APPLE_ID`, `FACEBOOK_IDENTITY` y `GOV_BR_OIDC`.
   - Aplicados `REVOKE ALL FROM anon, authenticated`, `ENABLE ROW LEVEL SECURITY` Fail-Closed y
     políticas exclusivas `TO service_role` en ambas tablas.
2. **Sincronizado `SupabaseExpectedResourcesCatalog.ts`:**
   - Añadidas las `2` nuevas tablas (`23` tablas esperadas en `public`), función y trigger.

```

```
