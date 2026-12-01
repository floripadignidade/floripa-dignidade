/**
 * @file libs/modules/identity/src/lib/constants/AuthorityWeightGroundTruth.ts
 * @section User Management & Identity - Authority Calibration Standards
 * @description Única Fuente de Verdad (SSOT) para los coeficientes base del algoritmo
 * de confianza institucional. Define pesos iniciales, bonificaciones y límite superior.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Mantenibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

/**
 * @name AUTHORITY_WEIGHT_GROUND_TRUTH
 * @description Matriz inmutable de pesos institucionales para el cálculo de autoridad.
 */
export const AUTHORITY_WEIGHT_GROUND_TRUTH = Object.freeze({
  /** Peso inicial asignado a identidades sin verificación documental ni federación. */
  BASE_ANONYMOUS_TRUST_WEIGHT_NUMERIC: 0.1,

  /** Incremento por vinculación con proveedores externos federados. */
  SOCIAL_FEDERATION_BONUS_NUMERIC: 0.2,

  /** Incremento por validación documental humana. */
  LEGAL_VERIFICATION_BONUS_NUMERIC: 0.5,

  /** Límite superior absoluto del coeficiente de autoridad. */
  MAXIMUM_AUTHORITY_THRESHOLD_NUMERIC: 1.0,
} as const);
