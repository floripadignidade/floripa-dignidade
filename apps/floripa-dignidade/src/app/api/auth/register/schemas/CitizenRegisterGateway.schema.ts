/**
 * @file apps/floripa-dignidade/src/app/api/auth/register/schemas/CitizenRegisterGateway.schema.ts
 * @section API Auth Gateway - Citizen Registration Request Schema
 * @description Contrato Zod inmutable para el registro ciudadano local mediante correo y
 * contraseña en `POST /api/auth/register`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

import { SupportedLocaleSchema } from '@floripa-dignidade/contracts';

/**
 * @name CitizenRegisterRequestSchema
 * @description Valida la carga útil de registro ciudadano local sin permitir elevación de rol.
 */
export const CitizenRegisterRequestSchema = z
  .object({
    emailAddressLiteral: z
      .string()
      .trim()
      .min(1, { message: 'EMAIL_ADDRESS_REQUIRED' })
      .max(255, { message: 'EMAIL_ADDRESS_EXCEEDS_MAXIMUM_LENGTH' })
      .email({ message: 'INVALID_EMAIL_ADDRESS_FORMAT' })
      .transform((rawEmailLiteral) => rawEmailLiteral.toLowerCase()),
    passwordLiteral: z
      .string()
      .min(12, { message: 'PASSWORD_MINIMUM_12_CHARACTERS_REQUIRED' })
      .max(256, { message: 'PASSWORD_EXCEEDS_MAXIMUM_LENGTH' }),
    fullLegalNameLiteral: z
      .string()
      .trim()
      .min(3, { message: 'FULL_LEGAL_NAME_MINIMUM_3_CHARACTERS' })
      .max(255, { message: 'FULL_LEGAL_NAME_EXCEEDS_MAXIMUM_LENGTH' })
      .optional(),
    hasGivenPrivacyConsentBoolean: z.literal(true).optional(),
    localeIdentifier: SupportedLocaleSchema.optional(),
    correlationIdentifier: z.string().trim().uuid().optional(),
  })
  .strict()
  .readonly()
  .describe('Solicitud estricta para creación de cuenta ciudadana local.');

export type ICitizenRegisterRequest = z.infer<typeof CitizenRegisterRequestSchema>;
