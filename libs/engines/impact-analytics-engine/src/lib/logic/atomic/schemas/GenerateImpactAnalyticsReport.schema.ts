/**
 * @file libs/engines/impact-analytics-engine/src/lib/logic/atomic/schemas/GenerateImpactAnalyticsReport.schema.ts
 * @section Impact Analytics - Report Generation Contract
 * @description Define el contrato inmutable de entrada para la creación de reportes
 * multidimensionales de impacto social.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import { EvaluationInputSchema } from '../../../schemas/EvaluationInput.schema';
import { EvaluatedEntityIdentifierSchema } from '../../../schemas/PopularAcceptanceIndicator.schema';

/**
 * @name GenerateImpactAnalyticsReportSchema
 * @description Validador de entrada para el orquestador maestro de reportes.
 */
export const GenerateImpactAnalyticsReportSchema = z
  .object({
    targetEntityIdentifier: EvaluatedEntityIdentifierSchema,

    evaluationInputsCollection: z
      .array(EvaluationInputSchema)
      .min(1, { message: 'EMPTY_EVALUATION_COLLECTION_FOR_REPORT' })
      .readonly()
      .describe('Colección no vacía de pulsos de evaluación a procesar.'),
  })
  .readonly()
  .describe('Contrato inmutable de solicitud de reporte de impacto multidimensional.');

export type IGenerateImpactAnalyticsReportParameters = z.infer<
  typeof GenerateImpactAnalyticsReportSchema
>;
