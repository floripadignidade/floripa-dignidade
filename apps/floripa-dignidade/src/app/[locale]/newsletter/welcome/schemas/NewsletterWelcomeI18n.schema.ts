/**
 * @file apps/floripa-dignidade/src/app/[locale]/newsletter/welcome/schemas/NewsletterWelcomeI18n.schema.ts
 * @section Newsletter Welcome Contracts - Linguistic Integrity Schema (Atom)
 * @description Contrato Zod inmutable para validar los diccionarios localizados de la
 * página de confirmación exitosa de suscripción al boletín ciudadano.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179 e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

const createRequiredLiteralSchema = (semanticDescriptionLiteral: string) =>
  z
    .string()
    .trim()
    .min(1, { message: 'NEWSLETTER_WELCOME_I18N_EMPTY_LITERAL' })
    .describe(semanticDescriptionLiteral);

/**
 * Contrato maestro inmutable para diccionarios de bienvenida al boletín ciudadano.
 */
export const NewsletterWelcomeI18nSchema = z
  .object({
    hero: z
      .object({
        headlineLiteral: createRequiredLiteralSchema('Titular principal de confirmación.'),
        descriptionLiteral: createRequiredLiteralSchema('Descripción de bienvenida a la red.'),
      })
      .readonly(),
    actions: z
      .object({
        primaryActionLabelLiteral: createRequiredLiteralSchema(
          'Etiqueta del enlace a Transparencia.',
        ),
        secondaryActionLabelLiteral: createRequiredLiteralSchema('Etiqueta de retorno al inicio.'),
      })
      .readonly(),
    supportSection: z
      .object({
        newsHeadlineLiteral: createRequiredLiteralSchema('Título de tarjeta de prensa.'),
        newsDescriptionLiteral: createRequiredLiteralSchema('Descripción de tarjeta de prensa.'),
        dataHeadlineLiteral: createRequiredLiteralSchema('Título de tarjeta de observatorio.'),
        dataDescriptionLiteral: createRequiredLiteralSchema(
          'Descripción de tarjeta de observatorio.',
        ),
      })
      .readonly(),
    metadata: z
      .object({
        pageTitleLiteral: createRequiredLiteralSchema('Título SEO de la vista de confirmación.'),
      })
      .readonly(),
  })
  .readonly();

export type INewsletterWelcomeI18n = z.infer<typeof NewsletterWelcomeI18nSchema>;
