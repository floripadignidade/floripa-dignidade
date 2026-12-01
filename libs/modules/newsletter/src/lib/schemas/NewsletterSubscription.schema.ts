/**
 * @file libs/modules/newsletter/src/lib/schemas/NewsletterSubscription.schema.ts
 * @section Newsletter Contracts - Subscription Schema
 * @description Contrato institucional inmutable para la suscripción de ciudadanos al boletín.
 * Consume el validador de idiomas BCP 47 desde `@floripa-dignidade/contracts` (ADR 0030)
 * y garantiza el consentimiento explícito conforme a la LGPD (Lei 13.709/2018).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179, ISO/IEC 25010 y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { DEFAULT_LOCALE_IDENTIFIER, SupportedLocaleSchema } from '@floripa-dignidade/contracts';
import { z } from 'zod';

/**
 * Validador perimetral inmutable para el alta ciudadana en el boletín informativo.
 */
export const NewsletterSubscriptionSchema = z
  .object({
    electronicMailAddressLiteral: z
      .string()
      .trim()
      .email({ message: 'INVALID_EMAIL_FORMAT' })
      .transform((emailAddressInputLiteral: string) => emailAddressInputLiteral.toLowerCase())
      .describe('Correo electrónico oficial normalizado del ciudadano.'),

    preferredLinguisticLocaleIdentifier: SupportedLocaleSchema.default(
      DEFAULT_LOCALE_IDENTIFIER,
    ).describe('Código de localización BCP 47 activo preferido por el ciudadano.'),

    hasGivenPrivacyConsentBoolean: z
      .literal(true, {
        errorMap: () => ({ message: 'CONSENT_REQUIRED' }),
      })
      .describe('Indica si el ciudadano aceptó los términos de privacidad vigentes.'),

    acquisitionSourceIdentifier: z
      .string()
      .trim()
      .default('PORTAL_FOOTER')
      .describe('Identificador del punto de entrada donde se originó la suscripción.'),
  })
  .readonly()
  .describe('Contrato inmutable de suscripción ciudadana validada.');

export type INewsletterSubscription = z.infer<typeof NewsletterSubscriptionSchema>;
