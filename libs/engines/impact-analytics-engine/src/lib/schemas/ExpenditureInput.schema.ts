/**
 * @file libs/engines/impact-analytics-engine/src/lib/schemas/ExpenditureInput.schema.ts
 * @section Impact Analytics - Agnostic Expenditure Input
 * @description Contrato agnóstico de entrada para partidas presupuestarias sometidas
 * a análisis de eficiencia social e inferencia de anomalías.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Modularidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

export const ExpenditureInputSchema = z
  .object({
    expenditureIdentifier: z
      .string()
      .trim()
      .min(1)
      .describe('Identificador único de la partida presupuestaria.'),
    targetTerritoryIdentifier: z
      .string()
      .trim()
      .min(1)
      .describe('Código técnico o descriptor normalizado del territorio.'),
    totalExecutedAmountNumeric: z
      .number()
      .nonnegative()
      .describe('Monto financiero neto ejecutado en moneda corriente.'),
  })
  .readonly()
  .describe('Contrato agnóstico inmutable de partida presupuestaria para análisis.');

export type IExpenditureInput = z.infer<typeof ExpenditureInputSchema>;
