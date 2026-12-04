/**
 * @file apps/floripa-dignidade/src/app/api/auth/login/schemas/CitizenLoginGateway.schema.ts
 * @section API Auth Gateway - Citizen Login Request Schema
 * @description Contrato Zod inmutable para autenticación ciudadana mediante correo y
 * contraseña en `POST /api/auth/login`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Edge Runtime).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

/**
 * @name CitizenLoginRequestSchema
 * @description Valida credenciales de ingreso local bajo cota anti-DoS de 256 caracteres.
 */
export const CitizenLoginRequestSchema = z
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
      .min(1, { message: 'PASSWORD_REQUIRED' })
      .max(256, { message: 'PASSWORD_EXCEEDS_MAXIMUM_LENGTH' }),
    correlationIdentifier: z.string().trim().uuid().optional(),
  })
  .strict()
  .readonly()
  .describe('Solicitud estricta de inicio de sesión ciudadano local.');

export type ICitizenLoginRequest = z.infer<typeof CitizenLoginRequestSchema>;
