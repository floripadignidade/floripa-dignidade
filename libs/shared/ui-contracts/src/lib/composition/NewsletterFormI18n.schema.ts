/**
 * @file NewsletterFormI18n.schema.ts
 * @section Shared UI Contracts - Newsletter Form i18n Contract
 * @description Contrato lingüístico inmutable para etiquetas, mensajes de estado y
 * mensajes de validación del formulario de suscripción al boletín (`newsletterForm.json`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First).
 * Normas: ISO/IEC 11179, ISO/IEC 25010, ADR 0030, LGPD (Lei 13.709/2018).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

/**
 * @name NewsletterSubscriptionFormI18nSchema
 * @description Validador contractual inmutable del diccionario localizado del formulario de boletín.
 */
export const NewsletterSubscriptionFormI18nSchema = z
  .object({
    labels: z
      .object({
        inputPlaceholderLiteral: z
          .string()
          .describe('Texto indicativo del campo de correo electrónico.'),
        submitButtonLiteral: z.string().describe('Etiqueta del botón de envío en estado reposo.'),
        submittingStatusLiteral: z
          .string()
          .describe('Etiqueta mostrada en el botón durante la transmisión HTTP.'),
        consentCheckboxLiteral: z
          .string()
          .describe('Texto legal de consentimiento informado conforme a LGPD.'),
      })
      .readonly()
      .describe('Etiquetas inmutables de controles e indicadores del formulario.'),
    messages: z
      .object({
        successHeadlineLiteral: z
          .string()
          .describe('Titular de confirmación tras registrar solicitud pendiente.'),
        successDescriptionLiteral: z
          .string()
          .describe('Descripción posterior con instrucciones de verificación por correo.'),
        errorGenericLiteral: z
          .string()
          .describe('Mensaje amigable ante indisponibilidad temporal del servicio.'),
      })
      .readonly()
      .describe('Mensajes inmutables de resultado y contingencia del formulario.'),
    validation: z
      .object({
        emailRequiredLiteral: z
          .string()
          .describe('Mensaje localizado cuando el campo de correo está vacío.'),
        emailInvalidLiteral: z
          .string()
          .describe('Mensaje localizado cuando el formato del correo es inválido.'),
        consentRequiredLiteral: z
          .string()
          .describe('Mensaje localizado cuando falta aceptación de privacidad LGPD.'),
      })
      .readonly()
      .describe('Mensajes inmutables de validación en cliente para errores Zod.'),
  })
  .readonly()
  .describe('Diccionario inmutable de internacionalización del formulario de suscripción.');

export type INewsletterSubscriptionFormI18n = z.infer<typeof NewsletterSubscriptionFormI18nSchema>;
