/**
 * @file NewsletterForm.schema.ts
 * @section Shared UI Contracts - Newsletter Form Contracts
 * @description Contratos de validación de entrada ciudadana (con consentimiento explícito LGPD)
 * y propiedades de configuración visual del formulario de suscripción al boletín informativo.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First).
 * Normas: ISO/IEC 11179, ISO/IEC 25010, LGPD (Lei 13.709/2018).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';
import { UiPrimitivesBaseSchema } from './UiPrimitives.schema';

/**
 * @name NewsletterSubscriptionFormSchema
 * @description Contrato de validación en frontera para datos de suscripción ciudadana.
 */
export const NewsletterSubscriptionFormSchema = z
  .object({
    electronicMailAddressLiteral: z
      .string()
      .trim()
      .min(1, { message: 'ERROR_EMAIL_REQUIRED' })
      .email({ message: 'ERROR_EMAIL_INVALID' })
      .transform((value) => value.toLowerCase())
      .describe('Dirección de correo electrónico normalizada del ciudadano suscriptor.'),

    hasGivenPrivacyConsentBoolean: z
      .boolean()
      .refine((value) => value === true, { message: 'ERROR_CONSENT_REQUIRED' })
      .describe('Confirmación explícita e inequívoca de consentimiento de privacidad LGPD.'),
  })
  .readonly()
  .describe('Contrato inmutable de entrada para el formulario de suscripción al boletín.');

/**
 * @name NewsletterSubscriptionFormPropertiesSchema
 * @description Contrato de propiedades para el organismo visual de suscripción ciudadana.
 */
export const NewsletterSubscriptionFormPropertiesSchema = z
  .object({
    targetApiEndpointPathLiteral: z
      .string()
      .default('/api/newsletter/subscribe')
      .describe('Ruta relativa o URL del endpoint receptor de suscripciones.'),
    visualVariantLiteral: z
      .enum(['STANDARD', 'MINIMAL'])
      .default('STANDARD')
      .describe('Variante visual de presentación del formulario de suscripción.'),
  })
  .merge(UiPrimitivesBaseSchema)
  .readonly()
  .describe('Contrato inmutable de propiedades para el componente NewsletterSubscriptionForm.');

export type INewsletterSubscriptionForm = z.infer<typeof NewsletterSubscriptionFormSchema>;

export type INewsletterSubscriptionFormProperties = z.infer<
  typeof NewsletterSubscriptionFormPropertiesSchema
>;
