/**
 * @file libs/modules/reputation-engine/src/lib/logic/atomic/SealSubmissionResult.ts
 * @section Reputation Logic - Submission Result Sealer (Atom)
 * @description Átomo de lógica pura encargado del ensamblaje, validación Zod y
 * sellado inmutable del resultado de evaluación pública, satisfaciendo
 * `exactOptionalPropertyTypes: true`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { IPublicEvaluationPulse } from '../../schemas/PublicEvaluationPulse.schema';
import type { IVeracityAnalysis } from '../../schemas/VeracityAnalysis.schema';
import {
  type IPublicEvaluationSubmissionResult,
  PublicEvaluationSubmissionResultSchema,
} from './schemas/ProcessPublicEvaluationSubmission.schema';

interface ISealerParameters {
  readonly validatedPulseSnapshot: IPublicEvaluationPulse;
  readonly veracityAuditMetadata: IVeracityAnalysis | undefined;
  readonly correlationIdentifier: string;
}

/**
 * Ensambla, valida mediante Zod y congela el resultado de la sumisión de evaluación.
 *
 * @param parametersSnapshot - Componentes validados del resultado.
 * @returns {IPublicEvaluationSubmissionResult} Resultado certificado e inmutable.
 */
export const SealSubmissionResult = (
  parametersSnapshot: ISealerParameters,
): IPublicEvaluationSubmissionResult => {
  const { validatedPulseSnapshot, veracityAuditMetadata, correlationIdentifier } =
    parametersSnapshot;

  const finalPayloadSnapshot = {
    validatedPulseSnapshot,
    correlationIdentifier,
    ...(veracityAuditMetadata !== undefined && { veracityAuditMetadata }),
  };

  return Object.freeze(PublicEvaluationSubmissionResultSchema.parse(finalPayloadSnapshot));
};
