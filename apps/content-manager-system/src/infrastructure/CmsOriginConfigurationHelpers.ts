/**
 * @file apps/content-manager-system/src/infrastructure/CmsOriginConfigurationHelpers.ts
 * @section CMS Infrastructure - Origin & CORS/CSRF Resolution Helpers (Atom)
 * @description Funciones puras para normalizar orígenes HTTPS, resolver `serverURL` en
 * despliegues preview de Vercel y calcular la lista blanca deduplicada de CSRF/CORS.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0032).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

/**
 * Normaliza una URL o dominio candidato agregando protocolo HTTPS cuando falta.
 *
 * @param rawCandidateLiteral - Cadena candidata desde entorno o despliegue.
 * @returns {string | null} Origen normalizado sin barra final o null si está vacío.
 */
export const normalizeCmsOriginLiteral = (
  rawCandidateLiteral: string | undefined,
): string | null => {
  if (!rawCandidateLiteral || rawCandidateLiteral.trim() === '') {
    return null;
  }

  const trimmedLiteral = rawCandidateLiteral.trim().replace(/\/+$/, '');
  if (trimmedLiteral.startsWith('https://') || trimmedLiteral.startsWith('http://')) {
    return trimmedLiteral;
  }

  return `https://${trimmedLiteral}`;
};

/**
 * Resuelve el origen efectivo del servidor CMS considerando despliegues preview de Vercel.
 *
 * @param canonicalSiteUrlLiteral - URL base canónica validada.
 * @param environmentMetadataSnapshot - Variables pasivas de runtime.
 * @returns {string} URL base efectiva para `serverURL` de Payload.
 */
export const resolveCmsServerUrlLiteral = (
  canonicalSiteUrlLiteral: string,
  environmentMetadataSnapshot: Readonly<Record<string, string | undefined>>,
): string => {
  const isPreviewDeploymentBoolean = environmentMetadataSnapshot['VERCEL_ENV'] === 'preview';
  const previewOriginLiteral = normalizeCmsOriginLiteral(environmentMetadataSnapshot['VERCEL_URL']);

  if (isPreviewDeploymentBoolean && previewOriginLiteral !== null) {
    return previewOriginLiteral;
  }

  return canonicalSiteUrlLiteral;
};

/**
 * Construye la colección deduplicada de orígenes autorizados para CSRF y CORS de Payload.
 *
 * @param resolvedServerUrlLiteral - Origen efectivo del servidor CMS.
 * @param canonicalSiteUrlLiteral - URL canónica del CMS.
 * @param environmentMetadataSnapshot - Variables pasivas de runtime.
 * @returns {string[]} Lista deduplicada de orígenes permitidos.
 */
export const resolveCmsAllowedOriginsCollection = (
  resolvedServerUrlLiteral: string,
  canonicalSiteUrlLiteral: string,
  environmentMetadataSnapshot: Readonly<Record<string, string | undefined>>,
): string[] => {
  const rawOriginCandidatesCollection = [
    resolvedServerUrlLiteral,
    canonicalSiteUrlLiteral,
    normalizeCmsOriginLiteral(environmentMetadataSnapshot['VERCEL_URL']),
    normalizeCmsOriginLiteral(environmentMetadataSnapshot['VERCEL_BRANCH_URL']),
    normalizeCmsOriginLiteral(environmentMetadataSnapshot['VERCEL_PROJECT_PRODUCTION_URL']),
  ];

  return Array.from(
    new Set(
      rawOriginCandidatesCollection.filter(
        (originLiteral): originLiteral is string => originLiteral !== null,
      ),
    ),
  );
};
