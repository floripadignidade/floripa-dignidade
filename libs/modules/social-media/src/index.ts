/**
 * @file libs/modules/social-media/src/index.ts
 * @section Social Media Module - Master Entry Point (Barrel)
 * @description Punto único de exportación nominal para los contratos Zod, puertos de
 * proveedor y constantes de plataformas del módulo de redes sociales (estado stub
 * contractual documentado).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Modularidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

/** Versión técnica sincronizada con `package.json`. */
export const MODULE_SOCIAL_MEDIA_VERSION = '1.1.0';

/**
 * @section 1. Contratos Estructurales Zod y Puertos
 */
export {
  SocialMediaPlatformSchema,
  SocialMediaPostSchema,
  SocialMediaPublicationStatusSchema,
  type ISocialMediaPost,
  type ISocialMediaProvider,
  type TSocialMediaPlatform,
  type TSocialMediaPublicationStatus,
} from './lib/schemas/SocialMediaContracts.schema';

/**
 * @section 2. Constantes del Núcleo
 */
export { SOCIAL_MEDIA_PLATFORMS, type SocialMediaPlatform } from './lib/social-media-kernel';
