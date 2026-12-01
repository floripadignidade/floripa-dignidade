/**
 * @file apps/floripa-dignidade/src/app/[locale]/denuncia/i18n/schemas/DenunciaPage.i18n.schema.ts
 * @section Citizen Reporting Contracts - Linguistic Integrity Schema (Atom)
 * @description Contrato Zod inmutable para validar los diccionarios localizados del
 * Canal de Denuncia Cívica y Protección Territorial (`/[locale]/denuncia`), garantizando
 * paridad estructural entre las garantías LGPD, canales de atención, hoja de ruta técnica
 * y metadatos SEO en todos los idiomas habilitados.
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
    .min(1, { message: 'DENUNCIA_PAGE_I18N_EMPTY_TRANSLATION_LITERAL' })
    .describe(semanticDescriptionLiteral);

/**
 * @name DenunciaPrivacyGuaranteeSchema
 * @description Garantía verificable de anonimato y privacidad LGPD mostrada al denunciante.
 */
export const DenunciaPrivacyGuaranteeSchema = z
  .object({
    identifier: createRequiredLiteralSchema('Identificador único de la garantía LGPD.'),
    titleLiteral: createRequiredLiteralSchema('Título breve de la salvaguarda técnica.'),
    descriptionLiteral: createRequiredLiteralSchema('Explicación clara para el ciudadano.'),
  })
  .readonly();

export type IDenunciaPrivacyGuaranteeI18n = z.infer<typeof DenunciaPrivacyGuaranteeSchema>;

/**
 * @name DenunciaChannelCardSchema
 * @description Tarjeta de orientación para vías seguras de denuncia y acompañamiento territorial.
 */
export const DenunciaChannelCardSchema = z
  .object({
    channelIdentifier: createRequiredLiteralSchema('Identificador técnico del canal cívico.'),
    titleLiteral: createRequiredLiteralSchema('Título del canal o protocolo de recepción.'),
    descriptionLiteral: createRequiredLiteralSchema('Descripción operativa de uso seguro.'),
    statusBadgeLiteral: createRequiredLiteralSchema('Estado operativo del canal.'),
    actionLabelLiteral: createRequiredLiteralSchema('Etiqueta del enlace de acción segura.'),
    targetPathLiteral: z
      .string()
      .trim()
      .regex(RELATIVE_INTERNAL_PATH_REGEX, { message: 'INVALID_DENUNCIA_INTERNAL_PATH' })
      .describe('Ruta interna segura dentro del portal localizado.'),
  })
  .readonly();

export type IDenunciaChannelCardI18n = z.infer<typeof DenunciaChannelCardSchema>;

/**
 * @name DenunciaPageI18nSchema
 * @description Contrato maestro inmutable para los diccionarios de `denuncia.json`.
 */
export const DenunciaPageI18nSchema = z
  .object({
    hero: z
      .object({
        badgeLabelLiteral: createRequiredLiteralSchema('Insignia superior de protección cívica.'),
        headlineMainLiteral: createRequiredLiteralSchema('Titular principal de primera plana.'),
        headlineAccentLiteral: createRequiredLiteralSchema('Frase acentuada del titular.'),
        leadDescriptionLiteral: createRequiredLiteralSchema('Bajada explicativa de protección.'),
      })
      .readonly(),
    privacyShield: z
      .object({
        headlineLiteral: createRequiredLiteralSchema('Título del escudo de privacidad LGPD.'),
        descriptionLiteral: createRequiredLiteralSchema('Resumen de no-exposición de PII.'),
        guaranteesCollection: z.array(DenunciaPrivacyGuaranteeSchema).min(3).max(3).readonly(),
      })
      .readonly(),
    intakeChannels: z
      .object({
        sectionHeadingLiteral: createRequiredLiteralSchema('Título de protocolos y canales.'),
        sectionSubtitleLiteral: createRequiredLiteralSchema('Subtítulo de orientación segura.'),
        channelsCollection: z.array(DenunciaChannelCardSchema).min(3).readonly(),
      })
      .readonly(),
    roadmapNotice: z
      .object({
        titleLiteral: createRequiredLiteralSchema('Aviso sobre el canal cifrado directo.'),
        descriptionLiteral: createRequiredLiteralSchema('Detalle de transición arquitectónica.'),
        legalBasisLiteral: createRequiredLiteralSchema('Marco normativo aplicable.'),
      })
      .readonly(),
    actions: z
      .object({
        primaryCtaLabelLiteral: createRequiredLiteralSchema('Acción hacia Transparencia Activa.'),
        secondaryCtaLabelLiteral: createRequiredLiteralSchema('Acción hacia Observatorio.'),
      })
      .readonly(),
    metadata: z
      .object({
        pageTitleLiteral: createRequiredLiteralSchema('Título SEO de la página de denuncia.'),
        pageDescriptionLiteral: createRequiredLiteralSchema('Descripción SEO localizada.'),
      })
      .readonly(),
  })
  .readonly();

export type IDenunciaPageI18n = z.infer<typeof DenunciaPageI18nSchema>;
