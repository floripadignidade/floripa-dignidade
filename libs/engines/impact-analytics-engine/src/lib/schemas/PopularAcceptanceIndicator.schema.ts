/**
 * @file libs/engines/impact-analytics-engine/src/lib/schemas/PopularAcceptanceIndicator.schema.ts
 * @section Impact Analytics - Popular Acceptance Indicator Schema
 * @description Contrato SSOT inmutable para indicadores estadísticos de aceptación
 * popular, certidumbre muestral, índice de consenso y trazabilidad algorítmica.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica), ISO/IEC 25010 e ISO 20488.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

/** Identificador UUID v4 nominal del snapshot estadístico generado. */
export const IndicatorIdentifierSchema = z
  .string()
  .uuid()
  .brand<'ImpactIndicatorIdentifier'>()
  .describe('Identificador UUID v4 nominal del indicador de impacto.');
export type ImpactIndicatorIdentifier = z.infer<typeof IndicatorIdentifierSchema>;
export type TImpactIndicatorIdentifier = ImpactIndicatorIdentifier;

/** Identificador UUID v4 nominal de la entidad auditada (gasto, noticia o denuncia). */
export const EvaluatedEntityIdentifierSchema = z
  .string()
  .uuid()
  .brand<'EvaluatedEntityIdentifier'>()
  .describe('Identificador UUID v4 nominal de la entidad evaluada.');
export type EvaluatedEntityIdentifier = z.infer<typeof EvaluatedEntityIdentifierSchema>;
export type TEvaluatedEntityIdentifier = EvaluatedEntityIdentifier;

/** Tendencia estadística detectada en el periodo de evaluación. */
export const AcceptanceTrendSchema = z
  .enum(['RISING_TRUST', 'STABLE_CONSENSUS', 'DECLINING_TRUST', 'VOLATILE_RATING'])
  .describe('Dirección vectorial del sentimiento ciudadano en el eje temporal.');

export type TAcceptanceTrend = z.infer<typeof AcceptanceTrendSchema>;

/**
 * @name PopularAcceptanceIndicatorSchema
 * @description Contrato maestro inmutable del indicador bayesiano de aceptación popular.
 */
export const PopularAcceptanceIndicatorSchema = z
  .object({
    indicatorIdentifier: IndicatorIdentifierSchema,
    targetEntityIdentifier: EvaluatedEntityIdentifierSchema,

    weightedTrustScoreNumeric: z
      .number()
      .min(0)
      .max(1)
      .describe('Promedio bayesiano ponderado de confianza institucional (0.0 a 1.0).'),

    statisticalConfidenceLevelNumeric: z
      .number()
      .min(0)
      .max(1)
      .describe('Grado de certidumbre estadística del indicador (0.0 a 1.0).'),

    totalParticipantQuantity: z
      .number()
      .int()
      .nonnegative()
      .describe('Cantidad total de interacciones evaluadas en el ciclo.'),

    authorityLevelDistributionMetadata: z
      .object({
        verifiedCitizensQuantity: z.number().int().nonnegative(),
        anonymousInteractionsQuantity: z.number().int().nonnegative(),
        technicalAuditorsQuantity: z
          .number()
          .int()
          .nonnegative()
          .describe('Cantidad de evaluaciones emitidas por auditores técnicos verificados.'),
      })
      .readonly()
      .describe('Desglose cuantitativo por nivel de autoridad de los participantes.'),

    currentAcceptanceTrend: AcceptanceTrendSchema,

    communityConsensusIndexNumeric: z
      .number()
      .min(0)
      .max(1)
      .describe('Grado de acuerdo comunitario (0.0 conflicto máximo, 1.0 unanimidad).'),

    algorithmVersionLiteral: z
      .string()
      .default('BAYES_STANDARD_V1.3_FLORIPA')
      .describe('Identificador de versión del algoritmo matemático aplicado.'),

    lastAggregationTimestampISO: z
      .string()
      .datetime()
      .describe('Marca temporal ISO 8601 de generación del indicador.'),
  })
  .readonly()
  .describe('Contrato maestro inmutable de aceptación popular bayesiana.');

export type IPopularAcceptanceIndicator = z.infer<typeof PopularAcceptanceIndicatorSchema>;
