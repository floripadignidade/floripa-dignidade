/**
 * @file apps/floripa-dignidade/tailwind.config.js
 * @section Visual Infrastructure - Tailwind CSS Configuration (ADR 0029)
 * @description Configuración visual del portal sincronizada directamente con la fuente única
 * de tokens `@floripa-dignidade/shared-design-system` (`ColorPalette.tokens.json`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & WCAG 2.2 AAA).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDirectoryLiteral = dirname(fileURLToPath(import.meta.url));
const sharedColorTokensSnapshot = JSON.parse(
  readFileSync(
    join(
      currentDirectoryLiteral,
      '../../libs/shared/design-system/src/lib/tokens/ColorPalette.tokens.json',
    ),
    'utf8',
  ),
);

/** @type {import('tailwindcss').Config} */
const tailwindConfiguration = {
  content: [
    join(currentDirectoryLiteral, 'src/**/*.{js,ts,jsx,tsx,mdx}'),
    join(currentDirectoryLiteral, '../../libs/shared/*/src/**/*.{js,ts,jsx,tsx}'),
    join(currentDirectoryLiteral, '../../libs/modules/**/src/**/*.{js,ts,jsx,tsx}'),
    join(currentDirectoryLiteral, '../../libs/engines/**/src/**/*.{js,ts,jsx,tsx}'),
  ],
  theme: {
    extend: {
      colors: {
        navy: sharedColorTokensSnapshot.tailwindScales.navy,
        ocean: sharedColorTokensSnapshot.tailwindScales.ocean,
        bridge: sharedColorTokensSnapshot.tailwindScales.bridge,
        amber: sharedColorTokensSnapshot.tailwindScales.amber,
        slate: sharedColorTokensSnapshot.tailwindScales.slate,
        status: sharedColorTokensSnapshot.tailwindScales.status,
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['var(--font-lexend)', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      container: {
        center: true,
        padding: {
          DEFAULT: '1rem',
          sm: '1.5rem',
          lg: '2rem',
        },
      },
    },
  },
  plugins: [],
};

export default tailwindConfiguration;
