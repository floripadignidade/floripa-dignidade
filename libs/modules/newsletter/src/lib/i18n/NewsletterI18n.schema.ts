/**
 * @file libs/modules/newsletter/src/lib/i18n/NewsletterI18n.schema.ts
 * @section Newsletter Contracts - Linguistic Integrity Schema (SSOT)
 * @description Contrato Zod inmutable para validar los diccionarios de correo
 * transaccional Double Opt-In del módulo de boletines (`@floripa-dignidade/newsletter`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Mantenibilidad y Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

const createRequiredTranslationLiteralSchema = (semanticDescriptionLiteral: string) =>
  z
    .string()
    .trim()
    .min(1, { message: 'NEWSLETTER_I18N_EMPTY_TRANSLATION_LITERAL' })
    .describe(semanticDescriptionLiteral);

/**
 * Esquema maestro inmutable para diccionarios de correo Double Opt-In.
 */
export const NewsletterI18nSchema = z
  .object({
    email: z
      .object({
        confirmationSubjectLiteral: createRequiredTranslationLiteralSchema(
          'Asunto del correo electrónico de confirmación Double Opt-In.',
        ),
        greetingLiteral: createRequiredTranslationLiteralSchema(
          'Saludo inicial del cuerpo del correo transaccional.',
        ),
        instructionLiteral: createRequiredTranslationLiteralSchema(
          'Instrucción principal previa al botón de enlace y token de confirmación.',
        ),
        ctaButtonLiteral: createRequiredTranslationLiteralSchema(
          'Texto accesible del botón de confirmación clicable.',
        ),
        trackingFooterLiteral: createRequiredTranslationLiteralSchema(
          'Etiqueta del pie de página con identificador de correlación forense.',
        ),
      })
      .readonly()
      .describe('Mensajes localizados para la plantilla de correo de confirmación.'),
  })
  .readonly()
  .describe('Contrato lingüístico integral del módulo de boletines.');

export type INewsletterI18n = z.infer<typeof NewsletterI18nSchema>;
