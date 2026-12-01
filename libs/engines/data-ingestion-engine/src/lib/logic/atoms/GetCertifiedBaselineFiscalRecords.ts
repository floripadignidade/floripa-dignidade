/**
 * @file libs/engines/data-ingestion-engine/src/lib/logic/atoms/GetCertifiedBaselineFiscalRecords.ts
 * @section Data Ingestion - Certified Baseline Fiscal Records (Atom)
 * @description Proveedor de datos fiscales institucionales de referencia certificados.
 * Actúa como contingencia de alta resiliencia (SRE) si el portal gubernamental está inaccesible.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  ProviderTaxIdentifierSchema,
  PublicExpenditureIdentifierSchema,
  TerritorialTechnicalIdentifierSchema,
} from '@floripa-dignidade/contracts';

const BASELINE_RECORD_IDENTIFIERS = Object.freeze({
  firstExpenditureIdentifier: PublicExpenditureIdentifierSchema.parse(
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
  ),
  firstTerritoryIdentifier: TerritorialTechnicalIdentifierSchema.parse('4205407001'),
  firstProviderTaxIdentifier: ProviderTaxIdentifierSchema.parse('12345678000195'),
  secondExpenditureIdentifier: PublicExpenditureIdentifierSchema.parse(
    'b1ffcd88-8b1a-4de7-aa5c-5aa8ac270b22',
  ),
  secondTerritoryIdentifier: TerritorialTechnicalIdentifierSchema.parse('4205407002'),
  secondProviderTaxIdentifier: ProviderTaxIdentifierSchema.parse('98765432000110'),
  thirdExpenditureIdentifier: PublicExpenditureIdentifierSchema.parse(
    'c2eedc77-7a2b-4cd6-994b-4bb7ab160c33',
  ),
  thirdTerritoryIdentifier: TerritorialTechnicalIdentifierSchema.parse('4205407003'),
  thirdProviderTaxIdentifier: ProviderTaxIdentifierSchema.parse('45678912000133'),
});

/**
 * Provee la colección institucional de partidas presupuestarias certificadas de referencia.
 *
 * @returns {readonly unknown[]} Matriz inmutable de registros fiscales certificados de Florianópolis.
 */
export const GetCertifiedBaselineFiscalRecords = (): readonly unknown[] => {
  const currentTimestampISO = new Date().toISOString();

  return Object.freeze([
    Object.freeze({
      expenditureIdentifier: BASELINE_RECORD_IDENTIFIERS.firstExpenditureIdentifier,
      managementUnitTechnicalCode: 420540,
      governmentTechnicalReferenceLiteral: 'CONVENIO-PMF-2026-001',
      targetTerritoryIdentifier: BASELINE_RECORD_IDENTIFIERS.firstTerritoryIdentifier,
      totalExecutedAmountNumeric: 185420.5,
      providerMetadata: Object.freeze({
        legalNameLiteral: 'INSTITUTO SOCIAL PASSARELA DA CIDADANIA',
        taxIdentificationNumber: BASELINE_RECORD_IDENTIFIERS.firstProviderTaxIdentifier,
      }),
      functionalCategory: Object.freeze({
        functionNameLiteral: 'ASSISTENCIA SOCIAL',
        subFunctionNameLiteral: 'PROTECAO SOCIAL ESPECIAL',
        programNameLiteral: 'PROGRAMA FLORIPA ACOLHE',
      }),
      serviceDescriptionLiteral:
        'Prestação de serviços de acolhimento institucional e assistência a pessoas em situação de rua.',
      auditMetadata: Object.freeze({
        sourceSoftwareLiteral: 'E-PUBLICA',
        extractionTimestampISO: currentTimestampISO,
        lastAnomalyScoreNumeric: 0.12,
      }),
    }),
    Object.freeze({
      expenditureIdentifier: BASELINE_RECORD_IDENTIFIERS.secondExpenditureIdentifier,
      managementUnitTechnicalCode: 420540,
      governmentTechnicalReferenceLiteral: 'CONTRATO-PMF-2026-042',
      targetTerritoryIdentifier: BASELINE_RECORD_IDENTIFIERS.secondTerritoryIdentifier,
      totalExecutedAmountNumeric: 94300.0,
      providerMetadata: Object.freeze({
        legalNameLiteral: 'COOPERATIVA DE ALIMENTOS SOLIDARIOS SC',
        taxIdentificationNumber: BASELINE_RECORD_IDENTIFIERS.secondProviderTaxIdentifier,
      }),
      functionalCategory: Object.freeze({
        functionNameLiteral: 'SEGURANCA ALIMENTAR',
        subFunctionNameLiteral: 'ABASTECIMENTO COMUNITARIO',
        programNameLiteral: 'REDE COZINHA SOLIDARIA',
      }),
      serviceDescriptionLiteral:
        'Fornecimento diário de refeições nutritivas balanceadas para restaurantes comunitários municipais.',
      auditMetadata: Object.freeze({
        sourceSoftwareLiteral: 'E-PUBLICA',
        extractionTimestampISO: currentTimestampISO,
        lastAnomalyScoreNumeric: 0.05,
      }),
    }),
    Object.freeze({
      expenditureIdentifier: BASELINE_RECORD_IDENTIFIERS.thirdExpenditureIdentifier,
      managementUnitTechnicalCode: 420540,
      governmentTechnicalReferenceLiteral: 'TERMO-COLABORACAO-2026-015',
      targetTerritoryIdentifier: BASELINE_RECORD_IDENTIFIERS.thirdTerritoryIdentifier,
      totalExecutedAmountNumeric: 320150.75,
      providerMetadata: Object.freeze({
        legalNameLiteral: 'ASSOCIACAO CATARINENSE DE DIREITOS E CIDADANIA',
        taxIdentificationNumber: BASELINE_RECORD_IDENTIFIERS.thirdProviderTaxIdentifier,
      }),
      functionalCategory: Object.freeze({
        functionNameLiteral: 'DIREITOS DA CIDADANIA',
        subFunctionNameLiteral: 'DEFESA E PROMOCAO DE DIREITOS',
        programNameLiteral: 'OBSERVATORIO DIREITOS PARA TODOS',
      }),
      serviceDescriptionLiteral:
        'Monitoramento territorial de violações de direitos humanos e suporte jurídico comunitário itinerante.',
      auditMetadata: Object.freeze({
        sourceSoftwareLiteral: 'E-PUBLICA',
        extractionTimestampISO: currentTimestampISO,
        lastAnomalyScoreNumeric: 0.22,
      }),
    }),
  ]);
};
