/**
 * @file apps/content-manager-system/eslint.config.mjs
 * @section Application Governance - CMS ESLint Configuration (Flat Config)
 * @description Configuración de gobernanza perimetral para el sistema de gestión de contenidos
 * basado en Payload CMS 3.84 y Next.js 16. Activa reglas `@next/next` core-web-vitals,
 * acota `process.env` exclusivamente a archivos de configuración y servidor, y hereda la
 * constitución raíz bajo la doctrina Source-First (OEDP-V18.1).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Mantenibilidad y Calidad).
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
    ignores: ['.next/**/*', '**/out-tsc', '**/dist/**', '**/payload-types.ts', '**/next-env.d.ts'],
  },
  ...nx.configs['flat/react-typescript'],
  ...baseConfig,
  {
    name: 'floripa-dignidade/cms-next-core-web-vitals',
    files: ['src/**/*.ts', 'src/**/*.tsx'],
    plugins: {
      '@next/next': nextEslintPluginNext,
    },
    settings: {
      next: {
        rootDir: 'apps/content-manager-system',
      },
    },
    rules: {
      ...nextEslintPluginNext.configs.recommended.rules,
      ...nextEslintPluginNext.configs['core-web-vitals'].rules,
    },
  },
  {
    name: 'floripa-dignidade/cms-root-layout-cross-navigation',
    files: ['src/app/(app)/components/**/*.tsx'],
    rules: {
      '@next/next/no-html-link-for-pages': 'off',
    },
  },
  {
    name: 'floripa-dignidade/cms-environment-exceptions',
    files: [
      'src/payload.config.ts',
      'src/infrastructure/**/*.ts',
      'src/app/**/route.ts',
      '*.config.js',
      '*.config.mjs',
      '*.config.ts',
      '**/*.config.js',
      '**/*.config.mjs',
      '**/*.config.ts',
      'next.config.js',
    ],
    rules: {
      'no-restricted-syntax': 'off',
    },
  },
  {
    name: 'floripa-dignidade/cms-config-files-override',
    files: [
      '*.config.js',
      '*.config.mjs',
      '*.config.ts',
      '**/*.config.js',
      '**/*.config.mjs',
      '**/*.config.ts',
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
