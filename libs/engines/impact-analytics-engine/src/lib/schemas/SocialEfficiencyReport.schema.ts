/**
 * @file libs/engines/impact-analytics-engine/src/lib/schemas/SocialEfficiencyReport.schema.ts
 * @section Impact Analytics - Social Efficiency Report Schema
 * @description Contrato inmutable para la correlación entre ejecución presupuestaria
 * y percepción comunitaria por jurisdicción territorial.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Exactitud).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

export const SocialEfficiencyReportSchema = z
  .object({
    expenditureIdentifier: z
      .string()
      .describe('Identificador de la partida presupuestaria auditada.'),

    territorialContext: z
      .object({
        ibgeIdentifier: z.string(),
        territoryNameLiteral: z.string(),
      })
      .readonly()
      .describe('Contexto territorial asociado a la partida presupuestaria.'),

    analysisMetrics: z
      .object({
        executedAmountNumeric: z.number().describe('Monto ejecutado por la administración.'),
        communityTrustScoreNumeric: z
          .number()
          .describe('Nivel agregado de aprobación ciudadana (0.0 a 1.0).'),
        efficiencyIndexNumeric: z
          .number()
          .describe('Ratio calculado de eficiencia social por inversión.'),
      })
      .readonly()
      .describe('Métricas inmutables resultantes del análisis de eficiencia.'),

    anomalyAlertBoolean: z
      .boolean()
      .describe('Verdadero si la inversión supera el umbral crítico con baja confianza.'),

    generationTimestampISO: z
      .string()
      .datetime()
      .describe('Marca temporal ISO 8601 de emisión del reporte.'),
  })
  .readonly()
  .describe('Contrato maestro inmutable del reporte de eficiencia social.');

export type ISocialEfficiencyReport = z.infer<typeof SocialEfficiencyReportSchema>;
