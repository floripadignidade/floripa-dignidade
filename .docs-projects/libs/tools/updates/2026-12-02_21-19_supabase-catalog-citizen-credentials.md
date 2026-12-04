# Actualización Incremental: Catálogo Supabase `04_citizen_credentials_and_sessions.sql` (`libs/tools`)

**Fecha:** `2026-12-02 21:19` (`America/Sao_Paulo`)  
**Alcance:** `libs/tools/src/lib/supabase-auditor/constants/SupabaseExpectedResourcesCatalog.ts`

---

## Resumen de Cambios Aplicados

1. **Paridad de Catálogo SSOT (`SupabaseExpectedResourcesCatalog.ts`):**
   - Registradas `citizen_auth_credentials` y `citizen_federated_identities` (`23` tablas totales)
     con `isRlsRequiredBoolean: true` y fuente `database/04_citizen_credentials_and_sessions.sql`.
   - Registradas la función `fn_update_citizen_credentials_timestamp` y el disparador
     `trg_citizen_auth_credentials_update_timestamp`.

````

---

### Protocolo de Verificación Terminal (`pnpm`)

Ejecuta en secuencia tras guardar los archivos en disco:

```bash
pnpm format:write
pnpm format:check
pnpm exec nx run-many -t lint typecheck build --projects=@floripa-dignidade/identity,@floripa-dignidade/tools --parallel=1
pnpm db:provision:initial
pnpm db:provision:apply
pnpm db:audit:resources
pnpm test:unit
````

**Propuesta de Commit (Conventional Commits):**
`feat(identity): add sql credential tables and web crypto pbkdf2 atoms`

---
