/**
 * @file libs/contracts/src/lib/financial/PublicExpenditure.schema.ts
 * @section Financial Contracts - Public Expenditure Contract (SSOT)
 * @description Contrato de Única Fuente de Verdad (SSOT) para el gasto público institucional.
 * Garantiza la integridad fiscal, territorial y presupuestaria de las partidas adquiridas
 * desde portales abiertos gubernamentales.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Confiabilidad y Seguridad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import {
  TerritorialTechnicalIdentifierSchema,
  type TTerritorialTechnicalIdentifier,
} from '../identity/schemas/IdentityIdentifiers.schema';

export { TerritorialTechnicalIdentifierSchema };
export type { TTerritorialTechnicalIdentifier };

/** Identificador nominal UUID v4 para una partida de gasto público. */
export const PublicExpenditureIdentifierSchema = z
  .string()
  .uuid()
  .brand<'PublicExpenditureIdentifier'>()
  .describe('Identificador UUID v4 nominal de la partida presupuestaria.');

export type TPublicExpenditureIdentifier = z.infer<typeof PublicExpenditureIdentifierSchema>;

/** Identificador fiscal nominal del proveedor (CPF 11 dígitos o CNPJ 14 dígitos). */
export const ProviderTaxIdentifierSchema = z
  .string()
  .regex(/^\d{11,14}$/, 'IDENTIFICADOR_FISCAL_INVALIDO')
  .brand<'ProviderTaxIdentifier'>()
  .describe('Documento fiscal brasileño del proveedor (CPF o CNPJ entre 11 y 14 dígitos).');

export type TProviderTaxIdentifier = z.infer<typeof ProviderTaxIdentifierSchema>;

/** Estructura ontológica de jerarquía funcional presupuestaria. */
export const FunctionalCategorySchema = z
  .object({
    functionNameLiteral: z.string(),
    subFunctionNameLiteral: z.string(),
    programNameLiteral: z.string(),
  })
  .readonly()
  .describe('Clasificación funcional y programática del gasto público.');

/** Metadatos legales normalizados del proveedor adjudicatario. */
export const ProviderMetadataSchema = z
  .object({
    legalNameLiteral: z
      .string()
      .transform((legalNameInputLiteral: string) => legalNameInputLiteral.toUpperCase().trim()),
    taxIdentificationNumber: ProviderTaxIdentifierSchema,
  })
  .readonly()
  .describe('Identificación legal normalizada del proveedor o entidad ejecutora.');

/** Metadatos de trazabilidad e inferencia de anomalías sobre el registro fiscal. */
export const ExpenditureAuditMetadataSchema = z
  .object({
    sourceSoftwareLiteral: z.string().default('E-PUBLICA'),
    extractionTimestampISO: z.string().datetime(),
    lastAnomalyScoreNumeric: z.number().min(0).max(1).default(0),
  })
  .readonly()
  .describe('Metadatos de origen, marca temporal ISO y puntaje de anomalía.');

/** Contrato maestro inmutable del gasto público municipal. */
export const PublicExpenditureSchema = z
  .object({
    expenditureIdentifier: PublicExpenditureIdentifierSchema,
    managementUnitTechnicalCode: z.number().int().positive(),
    governmentTechnicalReferenceLiteral: z.string(),
    targetTerritoryIdentifier: TerritorialTechnicalIdentifierSchema,
    totalExecutedAmountNumeric: z.number().nonnegative(),
    providerMetadata: ProviderMetadataSchema,
    functionalCategory: FunctionalCategorySchema,
    serviceDescriptionLiteral: z.string().min(5),
    auditMetadata: ExpenditureAuditMetadataSchema,
  })
  .readonly()
  .describe('Contrato maestro inmutable de una partida de gasto público ejecutado.');

export type IPublicExpenditure = z.infer<typeof PublicExpenditureSchema>;
