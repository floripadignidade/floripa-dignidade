/**
 * @file apps/floripa-dignidade/src/app/[locale]/schemas/FrontpageI18n.schema.ts
 * @section Frontpage Contracts - Linguistic Integrity Schema (Atom)
 * @description Contrato Zod inmutable para validar los diccionarios de la portada principal
 * en cualquier código BCP 47 habilitado (`featuresSectionAriaLabelLiteral` y
 * `newsletter.badgeLabelLiteral` incluidos para eliminar literales fijos).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179 e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

const createRequiredTranslationLiteralSchema = (semanticDescriptionLiteral: string) =>
  z
    .string()
    .trim()
    .min(1, { message: 'FRONTPAGE_I18N_EMPTY_TRANSLATION_LITERAL' })
    .describe(semanticDescriptionLiteral);

/**
 * Identificador nominal de cada pilar estratégico de la portada.
 */
export const FeatureActionCardIdentifierSchema = z
  .enum(['TRANSPARENCY', 'ALERTS', 'ACTION'])
  .describe('Identificador de pilar estratégico en la grilla de portada.');

export type TFeatureActionCardIdentifier = z.infer<typeof FeatureActionCardIdentifierSchema>;

/**
 * Contrato para cada tarjeta estratégica de la sección de pilares en la portada.
 */
export const FrontpageFeatureI18nSchema = z
  .object({
    identifier: FeatureActionCardIdentifierSchema,
    titleLiteral: createRequiredTranslationLiteralSchema('Título del pilar estratégico.'),
    descriptionLiteral: createRequiredTranslationLiteralSchema('Descripción del impacto social.'),
  })
  .readonly();

/**
 * Contrato maestro inmutable para `frontpage.json`.
 */
export const FrontpageI18nSchema = z
  .object({
    hero: z
      .object({
        badgeLabelLiteral: createRequiredTranslationLiteralSchema(
          'Etiqueta superior institucional.',
        ),
        headlineMainLiteral: createRequiredTranslationLiteralSchema('Titular principal H1.'),
        headlineAccentLiteral: createRequiredTranslationLiteralSchema('Frase acentuada del H1.'),
        descriptionLiteral: createRequiredTranslationLiteralSchema('Bajada narrativa principal.'),
        primaryActionLabelLiteral: createRequiredTranslationLiteralSchema('Texto CTA primario.'),
        secondaryActionLabelLiteral:
          createRequiredTranslationLiteralSchema('Texto CTA secundario.'),
      })
      .readonly(),
    featuresSectionAriaLabelLiteral: createRequiredTranslationLiteralSchema(
      'Etiqueta ARIA de la sección de pilares estratégicos.',
    ),
    features: z.array(FrontpageFeatureI18nSchema).min(3).max(3).readonly(),
    newsletter: z
      .object({
        badgeLabelLiteral: createRequiredTranslationLiteralSchema(
          'Insignia superior sobre la zona de suscripción al boletín.',
        ),
        sectionHeadlineLiteral: createRequiredTranslationLiteralSchema(
          'Título de la zona de conversión.',
        ),
        sectionDescriptionLiteral: createRequiredTranslationLiteralSchema(
          'Descripción de valor del boletín.',
        ),
      })
      .readonly(),
  })
  .readonly();

export type IFrontpageI18n = z.infer<typeof FrontpageI18nSchema>;
