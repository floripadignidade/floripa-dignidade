// @ts-check

/**
 * @file apps/content-manager-system/next.config.js
 * @section Next.js Configuration - CMS Enterprise Administration Foundation (Payload 3.84)
 * @description Manifiesto de configuración institucional para el sistema de gestión
 * de contenidos (CMS). Orquesta la integración con Payload CMS 3.84, la transpilación
 * Source-First de los paquetes del monorepo, cabeceras de endurecimiento HTTP
 * (`GlobalSecurityHeaders.json`) y lista blanca HTTPS estricta en `remotePatterns`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { readFileSync } from 'node:fs';
import { composePlugins, withNx } from '@nx/next';
import { withPayload } from '@payloadcms/next/withPayload';

/**
 * @typedef {import('next').NextConfig & { nx?: { svgr?: boolean } }} CmsNextConfig
 */

/**
 * @typedef {{ readonly key: string; readonly value: string }} ISecurityHeaderEntry
 */

/**
 * @typedef {{ readonly protocol: 'https'; readonly hostname: string; readonly pathname: string }} IHttpsRemotePattern
 */

/**
 * Carga en modo lectura la colección institucional de cabeceras HTTP desde JSON.
 *
 * @returns {ISecurityHeaderEntry[]} Cabeceras de seguridad HTTP validadas.
 */
const loadGlobalSecurityHeadersAction = () => {
  const securityHeadersUrl = new URL(
    '../../libs/shared/utility/src/headers/GlobalSecurityHeaders.json',
    import.meta.url,
  );
  const rawJsonLiteral = readFileSync(securityHeadersUrl, 'utf8');
  return /** @type {ISecurityHeaderEntry[]} */ (JSON.parse(rawJsonLiteral));
};

/**
 * Extrae el hostname HTTPS seguro desde una variable de entorno opcional.
 *
 * @param {string | undefined} rawCandidateLiteral - URL o dominio candidato.
 * @returns {string | null} Hostname válido o null si está vacío/inválido.
 */
const extractHttpsHostnameLiteral = (rawCandidateLiteral) => {
  if (!rawCandidateLiteral || rawCandidateLiteral.trim() === '') {
    return null;
  }

  const trimmedLiteral = rawCandidateLiteral.trim();
  const normalizedUrlLiteral =
    trimmedLiteral.startsWith('https://') || trimmedLiteral.startsWith('http://')
      ? trimmedLiteral
      : `https://${trimmedLiteral}`;

  try {
    const parsedUrl = new URL(normalizedUrlLiteral);
    return parsedUrl.protocol === 'https:' && parsedUrl.hostname !== '' ? parsedUrl.hostname : null;
  } catch {
    return null;
  }
};

/**
 * Construye la lista blanca estricta de orígenes HTTPS remotos para `next/image`.
 *
 * @returns {IHttpsRemotePattern[]} Patrones remotos HTTPS autorizados.
 */
const buildAllowedRemoteImagePatternsAction = () => {
  /** @type {IHttpsRemotePattern[]} */
  const patternsCollection = [
    {
      protocol: 'https',
      hostname: '*.supabase.co',
      pathname: '/storage/v1/**',
    },
    {
      protocol: 'https',
      hostname: '*.storage.supabase.co',
      pathname: '/storage/v1/**',
    },
    {
      protocol: 'https',
      hostname: '*.vercel.app',
      pathname: '/api/media-vault/**',
    },
  ];

  const dynamicHostCandidates = [
    process.env.SUPABASE_URL,
    process.env.S3_ENDPOINT,
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.VERCEL_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
  ];

  const seenHostnamesSet = new Set(patternsCollection.map((entry) => entry.hostname));

  for (const rawHostCandidate of dynamicHostCandidates) {
    const resolvedHostname = extractHttpsHostnameLiteral(rawHostCandidate);
    if (resolvedHostname !== null && !seenHostnamesSet.has(resolvedHostname)) {
      seenHostnamesSet.add(resolvedHostname);
      patternsCollection.push({
        protocol: 'https',
        hostname: resolvedHostname,
        pathname: '/**',
      });
    }
  }

  return patternsCollection;
};

const globalSecurityHeadersCollection = loadGlobalSecurityHeadersAction();

/**
 * @name cmsNextConfigurationFoundation
 * @description Configuración base de Next.js con transpilación de librerías internas,
 * optimización AVIF/WebP, lista blanca HTTPS estricta y mitigación de fingerprinting.
 * @type {CmsNextConfig}
 */
const cmsNextConfigurationFoundation = {
  transpilePackages: [
    '@floripa-dignidade/contracts',
    '@floripa-dignidade/environment-validator',
    '@floripa-dignidade/exceptions',
    '@floripa-dignidade/telemetry',
  ],

  reactStrictMode: true,
  poweredByHeader: false,

  nx: {
    svgr: false,
  },

  images: {
    formats: /** @type {const} */ (['image/avif', 'image/webp']),
    remotePatterns: buildAllowedRemoteImagePatternsAction(),
  },

  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [...globalSecurityHeadersCollection],
      },
    ];
  },

  experimental: {
    serverSourceMaps: false,
  },
};

const applicationPluginsCollection = [withNx, withPayload];

const exportedConfigurationSnapshot = composePlugins(...applicationPluginsCollection)(
  cmsNextConfigurationFoundation,
);

export default exportedConfigurationSnapshot;
