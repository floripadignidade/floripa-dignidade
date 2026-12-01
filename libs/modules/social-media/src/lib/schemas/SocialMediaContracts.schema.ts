/**
 * @file libs/modules/social-media/src/lib/schemas/SocialMediaContracts.schema.ts
 * @section Social Media Contracts - Core Schemas (SSOT)
 * @description Define los contratos Zod inmutables y la interfaz de proveedor para la
 * difusión editorial institucional en plataformas de redes sociales (`FACEBOOK`,
 * `INSTAGRAM`, `THREADS`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Mantenibilidad y Confiabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { z } from 'zod';

/**
 * Plataformas de difusión social soportadas por el ecosistema.
 */
export const SocialMediaPlatformSchema = z
  .enum(['FACEBOOK', 'INSTAGRAM', 'THREADS'])
  .describe('Identificador oficial de plataforma social admitida.');

export type TSocialMediaPlatform = z.infer<typeof SocialMediaPlatformSchema>;

/**
 * Estados del ciclo de vida de una publicación programada o difundida.
 */
export const SocialMediaPublicationStatusSchema = z
  .enum(['DRAFT', 'SCHEDULED', 'PUBLISHED', 'FAILED'])
  .describe('Estado operativo de la publicación en redes sociales.');

export type TSocialMediaPublicationStatus = z.infer<typeof SocialMediaPublicationStatusSchema>;

/**
 * Contrato maestro inmutable para publicaciones institucionales agnósticas a la plataforma.
 */
export const SocialMediaPostSchema = z
  .object({
    postIdentifier: z
      .string()
      .trim()
      .uuid({ message: 'INVALID_SOCIAL_MEDIA_POST_UUID' })
      .describe('Identificador UUID v4 único de la publicación social.'),
    targetPlatformLiteral: SocialMediaPlatformSchema,
    headlineLiteral: z
      .string()
      .trim()
      .min(3, { message: 'SOCIAL_MEDIA_HEADLINE_TOO_SHORT' })
      .max(280, { message: 'SOCIAL_MEDIA_HEADLINE_TOO_LONG' })
      .describe('Titular institucional conciso de la difusión.'),
    bodyContentLiteral: z
      .string()
      .trim()
      .min(10, { message: 'SOCIAL_MEDIA_BODY_TOO_SHORT' })
      .max(2200, { message: 'SOCIAL_MEDIA_BODY_TOO_LONG' })
      .describe('Cuerpo textual adaptado para difusión ciudadana.'),
    mediaAssetUrlLiteral: z
      .string()
      .trim()
      .url({ message: 'INVALID_MEDIA_ASSET_URL' })
      .refine((urlLiteral: string) => urlLiteral.startsWith('https://'), {
        message: 'SOCIAL_MEDIA_ASSET_REQUIRES_HTTPS',
      })
      .optional()
      .describe('URL HTTPS opcional del recurso multimedia en media-vault.'),
    canonicalArticlePathLiteral: z
      .string()
      .trim()
      .regex(/^\/(?!\/)[^\s]*$/, { message: 'INVALID_CANONICAL_ARTICLE_PATH' })
      .optional()
      .describe('Ruta interna segura hacia el portal ciudadano.'),
    publicationStatusLiteral: SocialMediaPublicationStatusSchema.default('DRAFT'),
    scheduledPublishAtTimestampISO: z
      .string()
      .datetime()
      .optional()
      .describe('Marca temporal ISO 8601 opcional para difusión programada.'),
  })
  .readonly()
  .describe('Contrato inmutable de publicación institucional en redes sociales.');

export type ISocialMediaPost = z.infer<typeof SocialMediaPostSchema>;

/**
 * Puerto hexagonal para futuros adaptadores aislados (`facebook/`, `instagram/`, `threads/`).
 */
export interface ISocialMediaProvider {
  readonly platformIdentifier: TSocialMediaPlatform;
  publishPostAction(postSnapshot: ISocialMediaPost): Promise<string>;
}
