/**
 * @file libs/engines/financial-ingestion-engine/src/lib/schemas/ProjectFinancialLedger.schema.ts
 * @section Financial Ingestion - Ledger Schema
 * @description Contrato estructural para la validación de registros presupuestarios.
 * Normaliza montos monetarios en formato BRL ("R$ 3.466,75") y decimal ISO ("1500.50")
 * hacia valores numéricos finitos no negativos compatibles con PostgreSQL.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Exactitud e Integridad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

const parseMonetaryAmountLiteralAction = (rawCurrencyLiteral: string): number => {
  const cleanedLiteral = rawCurrencyLiteral.replace(/[^\d.,-]/g, '').trim();
  if (cleanedLiteral.length === 0) {
    return Number.NaN;
  }

  const hasCommaBoolean = cleanedLiteral.includes(',');
  const hasDotBoolean = cleanedLiteral.includes('.');

  if (hasCommaBoolean && hasDotBoolean) {
    const normalizedMixedLiteral =
      cleanedLiteral.lastIndexOf(',') > cleanedLiteral.lastIndexOf('.')
        ? cleanedLiteral.replace(/\./g, '').replace(',', '.')
        : cleanedLiteral.replace(/,/g, '');

    return Number(normalizedMixedLiteral);
  }

  if (hasCommaBoolean) {
    return Number(cleanedLiteral.replace(',', '.'));
  }

  if (hasDotBoolean && /^-?\d{1,3}(\.\d{3})+$/.test(cleanedLiteral)) {
    return Number(cleanedLiteral.replace(/\./g, ''));
  }

  return Number(cleanedLiteral);
};

/**
 * @section Transformador de Divisas (BRL / ISO a Float)
 * Convierte representaciones monetarias BRL ("R$ 3.466,75") o decimales ("1500.50") a número finito >= 0.
 */
const BrazilianCurrencyParserSchema = z
  .string()
  .transform((currencyLiteral: string) => parseMonetaryAmountLiteralAction(currencyLiteral))
  .refine((parsedNumeric: number) => Number.isFinite(parsedNumeric) && parsedNumeric >= 0, {
    message: 'FINANCIAL_PARSING_FAULT_UNREADABLE_CURRENCY_FORMAT',
  });

/**
 * @name ProjectFinancialRecordSchema
 * @description Estructura inmutable de un egreso presupuestario auditado para `project_financial_ledger`.
 */
export const ProjectFinancialRecordSchema = z
  .object({
    organizationNameLiteral: z
      .string()
      .trim()
      .min(2)
      .max(180)
      .default('ASSOCIAÇÃO ALBERTO DE SOUZA')
      .describe('Denominación institucional de la organización ejecutora (máx. 180 caracteres).'),

    projectNameLiteral: z
      .string()
      .trim()
      .min(2)
      .max(180)
      .default('PROJETO RUMO CERTO')
      .describe('Denominación oficial del proyecto o convenio auditado (máx. 180 caracteres).'),

    specificationCategoryLiteral: z
      .string()
      .trim()
      .min(2)
      .max(180)
      .describe('Categoría funcional del gasto (por ejemplo, Encargos e Benefícios).'),

    referenceMonthYearLiteral: z
      .string()
      .trim()
      .min(5)
      .max(48)
      .describe('Mes y año de ejecución presupuestaria (por ejemplo, 01 - Jan. 2026).'),

    allocatedAmountNumeric: BrazilianCurrencyParserSchema.describe(
      'Monto financiero neto normalizado no negativo listo para persistencia.',
    ),
  })
  .readonly()
  .describe('Contrato inmutable de una partida presupuestaria mensual.');

export const FinancialIngestionBatchSchema = z
  .array(ProjectFinancialRecordSchema)
  .readonly()
  .describe('Colección inmutable de partidas presupuestarias validadas para ingesta.');

export type IProjectFinancialRecord = z.infer<typeof ProjectFinancialRecordSchema>;
