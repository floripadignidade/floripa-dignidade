/**
 * @file libs/engines/impact-analytics-engine/src/lib/logic/atomic/AccumulatePulseMetrics.ts
 * @section Impact Analytics - Pulse Metrics Accumulator
 * @description Átomo de lógica pura encargado de reducir una colección de evaluaciones
 * agnósticas en sumatorias ponderadas de confianza y desglose de participación.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Exactitud).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { IEvaluationInput } from '../../schemas/EvaluationInput.schema';
import { MapEvaluationAuthorityWeight } from './MapEvaluationAuthorityWeight';

/**
 * @interface IAccumulatedMetricsResult
 * @description Snapshot inmutable de los acumuladores para el cálculo bayesiano.
 */
export interface IAccumulatedMetricsResult {
  readonly weightedTrustScoreSumAccumulator: number;
  readonly totalTrustWeightAccumulator: number;
  readonly distributionMetadata: {
    readonly verifiedCitizensQuantity: number;
    readonly anonymousInteractionsQuantity: number;
  };
}

/**
 * Procesa la colección de entradas y genera el resumen aritmético ponderado.
 *
 * @param evaluationInputsCollection - Lista inmutable de entradas validadas.
 * @returns {IAccumulatedMetricsResult} Resultados congelados para la fórmula bayesiana.
 */
export const AccumulatePulseMetrics = (
  evaluationInputsCollection: readonly IEvaluationInput[],
): IAccumulatedMetricsResult => {
  let weightedTrustScoreSumAccumulator = 0;
  let totalTrustWeightAccumulator = 0;
  let verifiedCitizensQuantity = 0;
  let anonymousInteractionsQuantity = 0;

  for (const evaluationItem of evaluationInputsCollection) {
    const currentInteractionWeightNumeric = MapEvaluationAuthorityWeight(
      evaluationItem.evaluatorIdentityIdentifier,
      evaluationItem.identityTrustWeightScoreNumeric,
    );

    weightedTrustScoreSumAccumulator +=
      evaluationItem.quantitativeTrustScoreNumeric * currentInteractionWeightNumeric;
    totalTrustWeightAccumulator += currentInteractionWeightNumeric;

    if (!evaluationItem.evaluatorIdentityIdentifier) {
      anonymousInteractionsQuantity++;
    } else {
      verifiedCitizensQuantity++;
    }
  }

  return Object.freeze({
    weightedTrustScoreSumAccumulator,
    totalTrustWeightAccumulator,
    distributionMetadata: Object.freeze({
      verifiedCitizensQuantity,
      anonymousInteractionsQuantity,
    }),
  });
};
