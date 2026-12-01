/**
 * @file libs/core/environment-validator/src/lib/logic/ValidateEnvironmentAduana.ts
 * @section Environment Logic - Legacy Compatibility Bridge
 * @description Puente de retrocompatibilidad hacia `ValidateEnvironmentContract`.
 * Permite preservar importaciones heredadas mientras se completa la transición hacia
 * nomenclatura ISO/IEC 11179 en módulos consumidores.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Mantenibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { ValidateEnvironmentContract } from './ValidateEnvironmentContract';

export { ValidateEnvironmentContract };

/**
 * @name ValidateEnvironmentAduana
 * @description Alias de compatibilidad histórica para transiciones en el monorepo.
 * @deprecated Utilizar canónicamente `ValidateEnvironmentContract` bajo norma ISO/IEC 11179.
 */
export const ValidateEnvironmentAduana = ValidateEnvironmentContract;
