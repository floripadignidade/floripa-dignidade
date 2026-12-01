/**
 * @section Quality Assurance - Root Jest Configuration Bridge
 * @description Re-exporta la configuración única SSOT de `tests/jest.config.ts`
 * para evitar divergencia de `moduleNameMapper` y corregir la resolución de `rootDir`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & DRY).
 */

module.exports = require('./tests/jest.config.ts');
