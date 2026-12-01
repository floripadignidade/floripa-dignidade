/**
 * @file libs/shared/utility/src/storage/logic/BuildStorageAccessUrl.ts
 * @section Storage Logic - Storage Access URL Builder
 * @description Átomo de lógica pura encargado de construir localizadores HTTPS
 * para recursos alojados en Supabase Storage (`public` o `authenticated`),
 * saneando barras redundantes y codificando el identificador de bucket.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Seguridad y Portabilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

export type TStorageAccessScopeLiteral = 'PUBLIC' | 'AUTHENTICATED';

/**
 * Genera la URL HTTPS de acceso para un objeto persistido en Supabase Storage v1.
 *
 * @param cloudStorageBaseUrlLiteral - URL base del proyecto Supabase (`https://...`).
 * @param storageBucketNameLiteral - Nombre del bucket destino (ej: `media-vault`).
 * @param internalStoragePathLiteral - Clave jerárquica relativa generada para el objeto.
 * @param accessScopeLiteral - Modo de acceso (`PUBLIC` por defecto o `AUTHENTICATED`).
 * @returns {string} Localizador uniforme HTTPS normalizado.
 */
export const BuildStorageAccessUrl = (
  cloudStorageBaseUrlLiteral: string,
  storageBucketNameLiteral: string,
  internalStoragePathLiteral: string,
  accessScopeLiteral: TStorageAccessScopeLiteral = 'PUBLIC',
): string => {
  const sanitizedBaseUrlLiteral = cloudStorageBaseUrlLiteral.trim().replace(/\/+$/, '');
  const encodedBucketSegmentLiteral = encodeURIComponent(storageBucketNameLiteral.trim());
  const sanitizedObjectPathLiteral = internalStoragePathLiteral.trim().replace(/^\/+/, '');
  const protocolPathLiteral =
    accessScopeLiteral === 'AUTHENTICATED'
      ? 'storage/v1/object/authenticated'
      : 'storage/v1/object/public';

  return `${sanitizedBaseUrlLiteral}/${protocolPathLiteral}/${encodedBucketSegmentLiteral}/${sanitizedObjectPathLiteral}`;
};
