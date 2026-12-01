# UPDATE 2026-11-27 13:35 — Ola 2.1 (`libs/core/telemetry`): Aislamiento Servidor y Derivación HKDF-SHA256 en `EncryptTelemetryMetadataSnapshot.ts`

- **Contexto:** Quinto aparato serial de la Ola 2.1 (`@floripa-dignidade/telemetry`).
  `EncryptTelemetryMetadataSnapshot.ts` intentaba cifrar con `SUPABASE_SERVICE_ROLE_KEY` mediante
  truncado ingenuo `.substring(0, 32).padEnd(32, '0')` y propagación `...Uint8Array` en
  `String.fromCharCode(...)`, fallando en navegador y arriesgando desbordamiento de pila.
- **Cambios consolidados:**
  - Restringida la ejecución al entorno servidor mediante `DetermineServerRuntime()` en
    `resolveServerCryptoPrerequisitesAction` (`SERVER_ONLY_METADATA_ENCRYPTION_REQUIRED`).
  - Reemplazado el truncado plano por derivación formal `HKDF-SHA256` (`deriveAesGcmKeyAction`)
    hacia clave `AES-GCM` de `256` bits no extraíble.
  - Añadido `encodeBytesToBase64Action` en bloques de `8192` bytes (eliminando `RangeError` en
    payloads extensos) y sellado de salida con `Object.freeze(...)`.
  - Purgada la terminología heredada (`OEDP-V17.0`, `Zenith`, `Alias Soberano`,
    `Cryptographic Sovereignty`) y actualizada
    `.docs-projects/libs/core/telemetry/CONTEXT-telemetry.md` (§4.2.B, §5 y §7).
- **Siguiente paso:** Desacoplar el comando `PERFORM_METADATA_ENCRYPTION` y el import de
  `EncryptTelemetryMetadataSnapshot` dentro de `TelemetryBackgroundProcessor.worker.ts` (Aparato 6).
