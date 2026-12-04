/**
 * @file libs/contracts/src/lib/identity/schemas/IdentityAuthorityAudit.schema.ts
 * @section User Management & Identity - Authority Integrity Contracts
 * @description Define los contratos inmutables de entrada, proveedor de autenticación
 * y resultado para el cálculo bayesiano de autoridad institucional. Ampliado para
 * soportar federación social y cívica (`GOOGLE`, `APPLE`, `FACEBOOK`, `GOV_BR_OIDC`,
 * `LOCAL_CREDENTIAL`) preservando compatibilidad retroactiva.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Confiabilidad y Seguridad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import { IdentityIdentifierSchema } from './IdentityIdentifiers.schema';

/**
 * @name SocialIdentityProviderSchema
 * @description Proveedores de autenticación federada o interna autorizados en la plataforma.
 */
export const SocialIdentityProviderSchema = z
  .enum([
    'GOOGLE_IDENTITY',
    'APPLE_ID',
    'FACEBOOK_IDENTITY',
    'GOV_BR_OIDC',
    'LOCAL_CREDENTIAL',
    'INTERNAL_INFRASTRUCTURE',
  ])
  .describe('Identificador técnico de proveedor de autenticación federada, cívica o interna.');

export type SocialIdentityProvider = z.infer<typeof SocialIdentityProviderSchema>;

/**
 * @name IdentityAuthorityAuditSchema
 * @description Contrato de entrada inmutable para el cálculo de peso institucional.
 */
export const IdentityAuthorityAuditSchema = z
  .object({
    /** Identificador único del ciudadano con tipado nominal unificado. */
    identityIdentifier: IdentityIdentifierSchema.describe(
      'Identificador nominal UUID v4 de la identidad ciudadana.',
    ),

    /** Proveedor de origen de la identidad (federado o interno). */
    socialProviderIdentifier: SocialIdentityProviderSchema,

    /** Estado de la auditoría documental humana. */
    isIdentityLegallyVerifiedBoolean: z
      .boolean()
      .describe('Indica si el ciudadano posee sello de verificación legal.'),

    /** Marca temporal ISO de creación de la cuenta para cálculo de antigüedad. */
    occurrenceTimestampISO: z
      .string()
      .datetime()
      .describe('Timestamp inalterable de activación de la identidad.'),
  })
  .readonly()
  .describe('Contrato de entrada para el cálculo de coeficiente de autoridad.');

/**
 * @name IdentityAuthorityResultSchema
 * @description Contrato de salida inmutable para el coeficiente de autoridad generado.
 */
export const IdentityAuthorityResultSchema = z
  .object({
    /** Score final ponderado (0.1 para anónimos, hasta 1.0 para verificados antiguos). */
    authorityCoefficientNumeric: z
      .number()
      .min(0.1)
      .max(1.0)
      .describe('Coeficiente final de peso bayesiano.'),

    /** Delta temporal calculado por el motor. */
    daysSinceActivationQuantity: z
      .number()
      .int()
      .nonnegative()
      .describe('Cantidad total de días de existencia de la identidad en la red.'),

    /** Snapshot del estado de verificación en el momento del procesamiento. */
    isVerifiedHumanBoolean: z
      .boolean()
      .describe('Estado de verificación humana certificado al momento del cálculo.'),
  })
  .readonly()
  .describe('Contrato de salida del cálculo de autoridad institucional.');

export type IIdentityAuthorityAuditParameters = z.infer<typeof IdentityAuthorityAuditSchema>;
export type IIdentityAuthorityResult = z.infer<typeof IdentityAuthorityResultSchema>;
