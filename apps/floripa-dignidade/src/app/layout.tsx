/**
 * @file apps/floripa-dignidade/src/app/layout.tsx
 * @section Application Shell - Root Layout
 * @description Carcasa raíz global del portal Floripa Dignidade. Resuelve dinámicamente
 * `lang` y dirección `dir` (`ltr`/`rtl`) a partir de `x-floripa-active-locale` y del
 * catálogo SSOT (`SUPPORTED_LOCALES_REGISTRY`), inyecta fuentes `Inter`/`Lexend` y
 * envuelve el árbol en `PersistenceGuardian` sin bloquear el hilo principal.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & WCAG 2.2 AAA).
 * Normas: BCP 47 (RFC 5646), ISO/IEC 11179 e ISO/IEC 25010.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import type { ReactNode } from 'react';

import {
  DEFAULT_LOCALE_IDENTIFIER,
  SUPPORTED_LOCALES_REGISTRY,
  SupportedLocaleSchema,
} from '@floripa-dignidade/contracts';
import { PersistenceGuardian } from '@floripa-dignidade/shared-state-store';

import { institutionalDisplayFontInstance, institutionalSansFontInstance } from './fonts';
import './global.css';

export const viewport: Viewport = {
  themeColor: '#003366',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: {
    template: '%s | Floripa Dignidade',
    default: 'Floripa Dignidade — Transparência e Direitos Humanos',
  },
  description:
    'Plataforma cívica de defesa dos direitos humanos, fiscalização do orçamento público e transparência ativa em Florianópolis.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/brand/favicon.ico' },
      { url: '/brand/favicon/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/brand/favicon/favicon.svg', type: 'image/svg+xml' },
    ],
    apple: [{ url: '/brand/pwa/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    type: 'website',
    siteName: 'Floripa Dignidade',
    images: [{ url: '/meta/opengraph-image.png', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    images: ['/meta/twitter-image.png'],
  },
};

const TEXT_DIRECTION_BY_LOCALE_MAP: ReadonlyMap<string, 'ltr' | 'rtl'> = new Map<
  string,
  'ltr' | 'rtl'
>(
  SUPPORTED_LOCALES_REGISTRY.map((localeEntry) => [
    localeEntry.localeCodeLiteral,
    localeEntry.textDirectionLiteral,
  ]),
);

/**
 * Shell HTML raíz dinámico con atributos `lang` y `dir` sincronizados con el idioma activo.
 */
export default async function RootLayout({ children }: { readonly children: ReactNode }) {
  const requestHeadersSnapshot = await headers();
  const localeHeaderCandidate = requestHeadersSnapshot.get('x-floripa-active-locale');
  const localeValidation = SupportedLocaleSchema.safeParse(localeHeaderCandidate);
  const resolvedLocaleIdentifier = localeValidation.success
    ? localeValidation.data
    : DEFAULT_LOCALE_IDENTIFIER;

  const resolvedTextDirectionLiteral =
    TEXT_DIRECTION_BY_LOCALE_MAP.get(resolvedLocaleIdentifier) ?? 'ltr';

  return (
    <html
      lang={resolvedLocaleIdentifier}
      dir={resolvedTextDirectionLiteral}
      className={`${institutionalSansFontInstance.variable} ${institutionalDisplayFontInstance.variable} scroll-smooth antialiased`}
    >
      <body className="min-h-screen bg-slate-50 font-sans text-slate-900 selection:bg-amber-500 selection:text-white">
        <PersistenceGuardian>{children}</PersistenceGuardian>
      </body>
    </html>
  );
}
