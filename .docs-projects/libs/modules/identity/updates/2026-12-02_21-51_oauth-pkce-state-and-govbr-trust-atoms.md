# Actualización Incremental: Átomos PKCE `S256`, Estado OAuth y Mapeo `gov.br` (`libs/modules/identity`)

**Fecha:** `2026-12-02 21:51` (`America/Sao_Paulo`)  
**Alcance:** `libs/modules/identity/src/{index.ts,lib/logic/atomic/*}`

---

## Resumen de Cambios Aplicados

1. **`GenerateOAuthPkceChallenge.ts`:** Generación Web Crypto de `code_verifier`, `code_challenge`
   `S256`, `state` y `nonce`.
2. **`MapGovBrTrustLevel.ts`:** Mapeo inmutable `Bronze -> 0.3`, `Prata/Silver -> 0.7` y
   `Ouro/Gold -> 1.0` hacia `IdentityTrustLevelEnum`.
3. **`OAuthStateCookieToken.ts` + `src/index.ts`:** Firma y verificación en tiempo constante de
   cookie temporal `__Host-fd_oauth_state` (`TTL 600 s`).
