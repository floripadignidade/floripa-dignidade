/**
 * @file libs/modules/social-media/src/lib/social-media-kernel.ts
 * @section Social Media Kernel - Platform Registry Constants
 * @description Catálogo congelado de plataformas soportadas por el módulo de difusión
 * social del ecosistema Floripa Dignidade.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Mantenibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { TSocialMediaPlatform } from './schemas/SocialMediaContracts.schema';

/**
 * Identificadores inmutables de plataformas soportadas por el ecosistema.
 */
export const SOCIAL_MEDIA_PLATFORMS: Readonly<Record<TSocialMediaPlatform, TSocialMediaPlatform>> =
  Object.freeze({
    FACEBOOK: 'FACEBOOK',
    INSTAGRAM: 'INSTAGRAM',
    THREADS: 'THREADS',
  });

/**
 * @deprecated Utilizar canónicamente `TSocialMediaPlatform`.
 */
export type SocialMediaPlatform = TSocialMediaPlatform;
