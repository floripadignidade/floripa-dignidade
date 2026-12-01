/**
 * @file apps/floripa-dignidade/src/app/[locale]/prensa/i18n/schemas/PrensaPage.i18n.schema.ts
 * @section Press & Voice Contracts - Linguistic Integrity Schema (Atom)
 * @description Contrato Zod inmutable para validar los diccionarios localizados de
 * `/[locale]/prensa` ("Imprensa & Voz Dignidade"), garantizando paridad estructural
 * entre comunicados públicos, sala de prensa y metadatos SEO en todos los idiomas activos.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0030).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

const RELATIVE_INTERNAL_PATH_REGEX = /^\/(?!\/)[^\s]*$/;

const createRequiredLiteralSchema = (semanticDescriptionLiteral: string) =>
  z
    .string()
    .trim()
    .min(1, { message: 'PRENSA_PAGE_I18N_EMPTY_TRANSLATION_LITERAL' })
    .describe(semanticDescriptionLiteral);

/**
 * @name PressBriefingItemSchema
 * @description Contrato inmutable de un comunicado oficial o nota de prensa verificada.
 */
export const PressBriefingItemSchema = z
  .object({
    briefingIdentifier: createRequiredLiteralSchema('Identificador único del comunicado.'),
    categoryBadgeLiteral: createRequiredLiteralSchema('Etiqueta temática del comunicado.'),
    publishedDateIsoLiteral: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, { message: 'PRESS_BRIEFING_DATE_MUST_BE_ISO_DATE' })
      .describe('Fecha de publicación normalizada YYYY-MM-DD.'),
    headlineLiteral: createRequiredLiteralSchema('Titular del comunicado de prensa.'),
    summaryLiteral: createRequiredLiteralSchema('Resumen ejecutivo para prensa y ciudadanía.'),
    sourceReferenceLiteral: createRequiredLiteralSchema('Fuente documental o expediente oficial.'),
    targetPathLiteral: z
      .string()
      .trim()
      .regex(RELATIVE_INTERNAL_PATH_REGEX, { message: 'INVALID_PRENSA_INTERNAL_PATH' })
      .describe('Ruta interna segura hacia el dossier o recurso relacionado.'),
  })
  .readonly();

export type IPressBriefingItemI18n = z.infer<typeof PressBriefingItemSchema>;

/**
 * @name PrensaPageI18nSchema
 * @description Contrato maestro inmutable para los diccionarios de `press.json`.
 */
export const PrensaPageI18nSchema = z
  .object({
    hero: z
      .object({
        badgeLabelLiteral: createRequiredLiteralSchema(
          'Insignia superior de prensa independiente.',
        ),
        headlineMainLiteral: createRequiredLiteralSchema('Titular principal de primera plana.'),
        headlineAccentLiteral: createRequiredLiteralSchema('Frase acentuada del titular.'),
        leadDescriptionLiteral: createRequiredLiteralSchema(
          'Bajada editorial de la sala de prensa.',
        ),
      })
      .readonly(),
    featuredBriefings: z
      .object({
        sectionHeadingLiteral: createRequiredLiteralSchema('Título de comunicados y apuraciones.'),
        sectionSubtitleLiteral: createRequiredLiteralSchema('Subtítulo de notas verificadas.'),
        sourcePrefixLiteral: createRequiredLiteralSchema('Prefijo de fuente documental.'),
        accessLabelLiteral: createRequiredLiteralSchema('Etiqueta del enlace hacia el dossier.'),
        briefingsCollection: z.array(PressBriefingItemSchema).min(3).readonly(),
      })
      .readonly(),
    pressKit: z
      .object({
        headlineLiteral: createRequiredLiteralSchema(
          'Título del bloque para periodistas e investigadores.',
        ),
        descriptionLiteral: createRequiredLiteralSchema(
          'Descripción de verificación documental y datos abiertos.',
        ),
        verificationStandardLiteral: createRequiredLiteralSchema(
          'Estándar legal y metodológico citado.',
        ),
        contactNoticeLiteral: createRequiredLiteralSchema(
          'Indicación de canal de seguimiento público.',
        ),
      })
      .readonly(),
    actions: z
      .object({
        primaryCtaLabelLiteral: createRequiredLiteralSchema('Acción hacia Transparencia Activa.'),
        secondaryCtaLabelLiteral: createRequiredLiteralSchema('Acción hacia alerta de boletines.'),
      })
      .readonly(),
    metadata: z
      .object({
        pageTitleLiteral: createRequiredLiteralSchema('Título SEO de la página de prensa.'),
        pageDescriptionLiteral: createRequiredLiteralSchema('Descripción SEO localizada.'),
      })
      .readonly(),
  })
  .readonly();

export type IPrensaPageI18n = z.infer<typeof PrensaPageI18nSchema>;
