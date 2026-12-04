# Actualización Incremental: Átomos PBKDF2 Web Crypto y Bloqueo de Acceso (`libs/modules/identity`)

**Fecha:** `2026-12-02 21:19` (`America/Sao_Paulo`)  
**Alcance:** `libs/modules/identity/src/{index.ts,lib/logic/atomic/*}`

---

## Resumen de Cambios Aplicados

1. **Hashing y Verificación PBKDF2-SHA256 Isomórficos (`HashCitizenPassword.ts`,
   `VerifyCitizenPassword.ts`):**
   - Derivación PBKDF2-HMAC-SHA256 sobre `globalThis.crypto.subtle.deriveBits` con sal aleatoria de
     `16` bytes, `310_000` iteraciones, cota anti-DoS de `256` caracteres y cero dependencias
     `node:*`.
   - Verificación Fail-Closed en tiempo constante mediante `globalThis.crypto.subtle.verify` sobre
     HMAC-SHA256 efímero.
2. **Gestión de Intentos y Bloqueos (`EvaluateCitizenLoginLock.ts`,
   `TransmitCitizenCredentialAttemptPatch.ts`, `ManageCitizenLoginAttempts.ts`):**
   - Evaluación pura y persistencia PostgREST (`public.citizen_auth_credentials`) con límite `5`
     intentos, bloqueo `1_800` segundos (`30` min), reinicio automático tras expiración previa o
     login válido, y telemetría SRE con enmascaramiento opaco de UUID.
3. **Exportación Nominal (`src/index.ts`):**
   - Exportados nominalmente todos los nuevos átomos, constantes y tipos manteniendo `<= 150` líneas
     y `sort-imports` estricto.

```

```
