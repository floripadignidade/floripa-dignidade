/**
 * @file libs/engines/impact-analytics-engine/src/lib/logic/atomic/MapEvaluationAuthorityWeight.ts
 * @section Impact Analytics - Authority Weight Mapper
 * @description Átomo encargado de asignar el coeficiente de influencia estadística a un pulso
 * de evaluación según la identidad del autor o el peso de confianza recibido.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Exactitud).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

const ANONYMOUS_INTERACTION_WEIGHT_NUMERIC = 0.1;
const IDENTIFIED_INTERACTION_DEFAULT_WEIGHT_NUMERIC = 1.0;

/**
 * Determina el peso estadístico de una interacción dentro del rango [0.1, 1.0].
 *
 * @param evaluatorIdentityIdentifier - UUID del ciudadano (null si es anónimo).
 * @param identityTrustWeightScoreNumeric - Peso opcional proveniente del módulo de identidad.
 * @returns {number} Coeficiente de peso en [0.1, 1.0].
 */
export const MapEvaluationAuthorityWeight = (
  evaluatorIdentityIdentifier: string | null,
  identityTrustWeightScoreNumeric?: number,
): number => {
  if (!evaluatorIdentityIdentifier) {
    return ANONYMOUS_INTERACTION_WEIGHT_NUMERIC;
  }

  if (
    typeof identityTrustWeightScoreNumeric === 'number' &&
    Number.isFinite(identityTrustWeightScoreNumeric)
  ) {
    return Math.min(
      1.0,
      Math.max(ANONYMOUS_INTERACTION_WEIGHT_NUMERIC, identityTrustWeightScoreNumeric),
    );
  }

  return IDENTIFIED_INTERACTION_DEFAULT_WEIGHT_NUMERIC;
};
