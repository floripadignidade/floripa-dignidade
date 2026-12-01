/**
 * @file libs/engines/impact-analytics-engine/src/lib/schemas/TerritorialImpactReport.schema.ts
 * @section Impact Analytics - Territorial Impact Report Schema
 * @description Contrato inmutable para el desglose geográfico por barrios y distritos
 * de la confianza y consenso ciudadano.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Exactitud).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

/**
 * @name TerritorialClusterSchema
 * @description Representación estadística inmutable de un distrito o barrio específico.
 */
export const TerritorialClusterSchema = z
  .object({
    territoryIdentifierLiteral: z
      .string()
      .describe('Nombre normalizado del territorio o barrio (por ejemplo, TAPERA).'),

    aggregatedTrustScoreNumeric: z
      .number()
      .min(0)
      .max(1)
      .describe('Puntuación ponderada de confianza en el territorio (0.0 a 1.0).'),

    totalInteractionQuantity: z
      .number()
      .int()
      .nonnegative()
      .describe('Volumen total de interacciones registradas en esta zona.'),

    communityConsensusIndexNumeric: z
      .number()
      .min(0)
      .max(1)
      .describe('Índice de acuerdo comunitario (1.0 unanimidad, 0.0 polarización máxima).'),
  })
  .readonly()
  .describe('Clúster estadístico inmutable por jurisdicción territorial.');

/**
 * @name TerritorialImpactReportSchema
 * @description Contrato maestro del reporte geográfico de impacto ciudadano.
 */
export const TerritorialImpactReportSchema = z
  .object({
    targetEntityIdentifier: z
      .string()
      .uuid()
      .describe('Identificador UUID de la entidad evaluada.'),

    territorialClustersCollection: z
      .array(TerritorialClusterSchema)
      .readonly()
      .describe('Colección inmutable de métricas agregadas por territorio.'),

    generationTimestampISO: z
      .string()
      .datetime()
      .describe('Marca temporal ISO 8601 de generación del reporte territorial.'),
  })
  .readonly()
  .describe('Contrato inmutable de impacto territorial consolidado.');

export type ITerritorialImpactReport = z.infer<typeof TerritorialImpactReportSchema>;
