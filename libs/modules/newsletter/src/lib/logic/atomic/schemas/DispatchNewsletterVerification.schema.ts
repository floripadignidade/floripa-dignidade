/**
 * @file libs/modules/newsletter/src/lib/logic/atomic/schemas/DispatchNewsletterVerification.schema.ts
 * @section Newsletter Contracts - Verification Dispatch Schema (Atom)
 * @description Contrato Zod inmutable para validar los parámetros de despacho de
 * verificación Double Opt-In, admitiendo remitentes RFC (`"Nombre <correo@dominio>"`) y
 * URL base del portal para generar el enlace clicable de activación.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Seguridad y Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { SupportedLocaleSchema } from '@floripa-dignidade/contracts';
import { z } from 'zod';

import { NewsletterI18nSchema } from '../../../i18n/NewsletterI18n.schema';
import { SubscriptionVerificationChannelSchema } from '../../../schemas/NewsletterSubscriptionRequest.schema';

const validateResendSenderAddressAction = (senderAddressLiteral: string): boolean => {
  const trimmedSenderLiteral = senderAddressLiteral.trim();
  const displayNameMatch = /^[^<>]{1,120}<([^<>@\s]+@[^<>@\s]+\.[^<>@\s]+)>$/.exec(
    trimmedSenderLiteral,
  );
  const candidateEmailLiteral =
    displayNameMatch !== null ? (displayNameMatch[1] ?? '') : trimmedSenderLiteral;

  return z.string().email().safeParse(candidateEmailLiteral).success;
};

/**
 * Contrato Zod inmutable para el átomo de despacho de verificación ciudadana.
 */
export const DispatchVerificationParametersSchema = z
  .object({
    targetIdentifierLiteral: z
      .string()
      .trim()
      .min(5, { message: 'INVALID_TARGET_COMMUNICATION_IDENTIFIER' })
      .describe('Identificador destino (correo electrónico o teléfono E.164) del ciudadano.'),
    targetChannelLiteral: SubscriptionVerificationChannelSchema,
    securityTokenLiteral: z
      .string()
      .trim()
      .uuid({ message: 'INVALID_SECURITY_VERIFICATION_TOKEN_UUID' })
      .describe('Token UUID v4 de verificación enviado al ciudadano.'),
    linguisticDictionary: NewsletterI18nSchema,
    correlationIdentifier: z
      .string()
      .trim()
      .uuid({ message: 'INVALID_CORRELATION_IDENTIFIER_UUID' })
      .describe('Identificador UUID v4 para trazabilidad distribuida de la transacción.'),
    localeIdentifier: SupportedLocaleSchema.optional().describe(
      'Código BCP 47 opcional para preservar el idioma en el enlace clicable.',
    ),
    siteBaseUrlLiteral: z
      .string()
      .trim()
      .url({ message: 'INVALID_SITE_BASE_URL' })
      .refine(
        (urlLiteral: string) =>
          urlLiteral.startsWith('https://') || urlLiteral.startsWith('http://'),
        { message: 'SITE_BASE_URL_REQUIRES_HTTP_PROTOCOL' },
      )
      .optional()
      .describe('URL base del portal para construir el enlace clicable de confirmación.'),
    infrastructureSecrets: z
      .object({
        resendApiKeySecret: z
          .string()
          .trim()
          .startsWith('re_', { message: 'INVALID_RESEND_API_KEY_PREFIX' }),
        resendFromEmailLiteral: z.string().trim().refine(validateResendSenderAddressAction, {
          message: 'INVALID_RESEND_FROM_EMAIL_FORMAT',
        }),
      })
      .readonly(),
  })
  .readonly()
  .describe('Parámetros inmutables validados para el despacho Double Opt-In.');

export type IDispatchVerificationParameters = z.input<typeof DispatchVerificationParametersSchema>;
