/**
 * @file libs/shared/utility/src/logic/schemas/MaskSovereignIdentity.schema.ts
 * @section Shared Utility - Identity Masking Contract
 * @description Contrato Zod inmutable para la protección y anonimización de PII (LGPD),
 * restringiendo el procesamiento exclusivamente a estrategias autorizadas.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y LGPD (Lei 13.709/2018).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

/**
 * @name IdentityMaskingStrategySchema
 * @description Catálogo oficial de estrategias de enmascaramiento de PII soportadas.
 */
export const IdentityMaskingStrategySchema = z
  .enum(['BRAZILIAN_DOCUMENT', 'CITIZEN_NAME', 'ELECTRONIC_MAIL'])
  .describe('Identificador técnico de la estrategia de enmascaramiento LGPD.');

export type TIdentityMaskingStrategy = z.infer<typeof IdentityMaskingStrategySchema>;

/**
 * @name MaskIdentityParametersSchema
 * @description Contrato inmutable de entrada para el orquestador de anonimización ciudadana.
 */
export const MaskIdentityParametersSchema = z
  .object({
    rawIdentityLiteral: z.string().describe('Dato sensible original previo a su anonimización.'),
    maskingStrategyLiteral: IdentityMaskingStrategySchema,
  })
  .readonly()
  .describe('Parámetros inmutables de entrada para MaskCitizenIdentity.');

export type IMaskIdentityParameters = z.infer<typeof MaskIdentityParametersSchema>;
