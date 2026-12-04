/**
 * @file apps/floripa-dignidade/next.config.js
 * @section Next.js Application Configuration (Source-First & Security Hardening)
 * @description Orquestador de configuración para Next.js 16 + Nx, habilitando
 * transpilación directa de paquetes internos consumidos, optimización AVIF/WebP sobre
 * orígenes HTTPS confiables e inyección global de cabeceras de seguridad HTTP.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 25010, ISO/IEC 27001 y RFC 6265bis.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { composePlugins, withNx } from '@nx/next';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDirectoryLiteral = dirname(fileURLToPath(import.meta.url));
const globalSecurityHeadersCollection = JSON.parse(
  readFileSync(
    join(
      currentDirectoryLiteral,
      '../../libs/shared/utility/src/headers/GlobalSecurityHeaders.json',
    ),
    'utf8',
  ),
);

const buildHttpsRemotePattern = (rawUrlCandidateLiteral) => {
  if (!rawUrlCandidateLiteral || typeof rawUrlCandidateLiteral !== 'string') {
    return null;
  }
  const trimmedLiteral = rawUrlCandidateLiteral.trim();
  if (!trimmedLiteral.startsWith('https://')) {
    return null;
  }
  try {
    const parsedUrl = new URL(trimmedLiteral);
    return {
      protocol: 'https',
      hostname: parsedUrl.hostname,
      ...(parsedUrl.port !== '' && { port: parsedUrl.port }),
      pathname: '/**',
    };
  } catch {
    return null;
  }
};

const resolveRemoteImagePatternsCollection = () => {
  const baselinePatterns = [
    { protocol: 'https', hostname: '**.supabase.co', pathname: '/storage/v1/object/public/**' },
    { protocol: 'https', hostname: '**.storage.supabase.co', pathname: '/**' },
    { protocol: 'https', hostname: '**.vercel.app', pathname: '/api/media-vault/**' },
  ];

  const envCandidates = [
    process.env.SUPABASE_URL,
    process.env.S3_ENDPOINT,
    process.env.CMS_PUBLIC_BASE_URL,
    process.env.NEXT_PUBLIC_CMS_URL,
    process.env.PAYLOAD_PUBLIC_SERVER_URL,
  ];

  const dynamicPatterns = envCandidates.map(buildHttpsRemotePattern).filter(Boolean);
  const uniqueMap = new Map();
  for (const pattern of [...baselinePatterns, ...dynamicPatterns]) {
    uniqueMap.set(
      `${pattern.protocol}:${pattern.hostname}:${pattern.port ?? ''}:${pattern.pathname}`,
      pattern,
    );
  }
  return Array.from(uniqueMap.values());
};

/** @type {import('@nx/next/plugins/with-nx').WithNxOptions} */
const nextConfig = {
  nx: {},
  typedRoutes: true,
  poweredByHeader: false,
  transpilePackages: [
    '@floripa-dignidade/analytics',
    '@floripa-dignidade/contracts',
    '@floripa-dignidade/data-ingestion-engine',
    '@floripa-dignidade/environment-validator',
    '@floripa-dignidade/exceptions',
    '@floripa-dignidade/health-analysis-engine',
    '@floripa-dignidade/identity',
    '@floripa-dignidade/messaging-engine',
    '@floripa-dignidade/newsletter',
    '@floripa-dignidade/routing',
    '@floripa-dignidade/search-engine',
    '@floripa-dignidade/shared-design-system',
    '@floripa-dignidade/shared-state-store',
    '@floripa-dignidade/shared-ui-contracts',
    '@floripa-dignidade/shared-ui-foundry',
    '@floripa-dignidade/shared-utility',
    '@floripa-dignidade/telemetry',
    '@floripa-dignidade/whatsapp-communication-service',
  ],
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: resolveRemoteImagePatternsCollection(),
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: globalSecurityHeadersCollection,
      },
    ];
  },
};

export default composePlugins(withNx)(nextConfig);
