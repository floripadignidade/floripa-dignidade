/**
 * @file apps/floripa-dignidade/eslint.config.mjs
 * @section Application Governance - Portal ESLint Configuration (Flat Config)
 * @description Configuración de gobernanza para el portal ciudadano Floripa Dignidade.
 * Hereda la constitución raíz del monorepo, activa las reglas oficiales Next.js Core Web Vitals
 * y acota la exención de `process.env` exclusivamente a arranque servidor, Route Handlers API
 * y archivos de configuración.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y ADR 0002.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import nextEslintPluginNext from '@next/eslint-plugin-next';
import nx from '@nx/eslint-plugin';
import typescriptParser from '@typescript-eslint/parser';
import baseConfig from '../../eslint.config.mjs';

export default [
  {
    ignores: ['.next/**/*', '**/out-tsc'],
  },
  {
    plugins: {
      '@next/next': nextEslintPluginNext,
    },
  },
  ...nx.configs['flat/react-typescript'],
  ...baseConfig,
  {
    name: 'floripa-dignidade/next-core-web-vitals',
    files: ['src/**/*.{ts,tsx,js,jsx}'],
    rules: {
      ...nextEslintPluginNext.configs['core-web-vitals'].rules,
    },
  },
  {
    name: 'floripa-dignidade/portal-environment-exceptions',
    files: [
      'src/instrumentation.ts',
      'src/app/api/**/*',
      '*.config.js',
      '*.config.mjs',
      '*.config.ts',
      '**/*.config.js',
      '**/*.config.mjs',
      '**/*.config.ts',
      'next.config.js',
      'postcss.config.js',
      'tailwind.config.js',
      'jest.config.ts',
    ],
    rules: {
      'no-restricted-syntax': 'off',
    },
  },
  {
    name: 'floripa-dignidade/portal-config-files-override',
    files: [
      '*.config.js',
      '*.config.mjs',
      '*.config.ts',
      '**/*.config.js',
      '**/*.config.mjs',
      '**/*.config.ts',
      'jest.config.ts',
      'postcss.config.js',
      'tailwind.config.js',
      'next.config.js',
    ],
    languageOptions: {
      parser: typescriptParser,
      parserOptions: {
        projectService: false,
        program: null,
      },
    },
    rules: {
      '@typescript-eslint/naming-convention': 'off',
      '@typescript-eslint/no-floating-promises': 'off',
      '@typescript-eslint/await-thenable': 'off',
      'max-lines': 'off',
    },
  },
];
