/**
 * @file libs/modules/reputation-engine/src/lib/logic/atomic/ExecuteVeracityAuditStep.ts
 * @section Reputation Logic - Veracity Audit Step (Atom)
 * @description Átomo encargado de determinar y ejecutar la auditoría cognitiva de
 * veracidad cuando el pulso ciudadano incluye testimonio cualitativo.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { TAIProvider } from '@floripa-dignidade/health-analysis-engine';
import { ResolveCorrelationIdentifier } from '@floripa-dignidade/telemetry';

import type { IPublicEvaluationPulse } from '../../schemas/PublicEvaluationPulse.schema';
import type { IVeracityAnalysis } from '../../schemas/VeracityAnalysis.schema';
import { AnalyzeEvaluationVeracity } from './AnalyzeEvaluationVeracity';

/**
 * Evalúa el pulso y, si incluye comentario cualitativo, ejecuta el análisis cognitivo.
 *
 * @param validatedPulseSnapshot - Pulso validado mediante `PublicEvaluationPulseSchema`.
 * @param correlationIdentifierFallback - Identificador UUID v4 opcional de trazabilidad.
 * @param targetAiProviderLiteral - Proveedor cognitivo opcional.
 * @param localeIdentifier - Código BCP 47 opcional para el análisis.
 * @returns {Promise<IVeracityAnalysis | undefined>} Dictamen cognitivo o `undefined`.
 */
export const ExecuteVeracityAuditStep = async (
  validatedPulseSnapshot: IPublicEvaluationPulse,
  correlationIdentifierFallback?: string,
  targetAiProviderLiteral?: TAIProvider,
  localeIdentifier?: string,
): Promise<IVeracityAnalysis | undefined> => {
  const qualitativeContentLiteral = validatedPulseSnapshot.qualitativeCommentaryLiteral;

  if (qualitativeContentLiteral === undefined) {
    return undefined;
  }

  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);

  return await AnalyzeEvaluationVeracity(
    {
      qualitativeContentLiteral,
      targetEntityIdentifier: validatedPulseSnapshot.targetEntityIdentifier,
      correlationIdentifier,
      ...(localeIdentifier !== undefined && { localeIdentifier }),
    },
    targetAiProviderLiteral,
  );
};
