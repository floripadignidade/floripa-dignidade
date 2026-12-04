/**
 * @section Quality Assurance - Jest Configuration (QA Mirror)
 * @description Orquestador de ejecución de pruebas unitarias y de integración para
 * el módulo de validación espejo (`@floripa-dignidade/qa-mirror`). Aísla la
 * transpilación de `@swc/jest` respecto al `.swcrc` de producción, acota el
 * descubrimiento de suites a `tests/` y deriva automáticamente `moduleNameMapper`
 * desde `tsconfig.base.json` (SSOT Source-First, cero duplicación DRY).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Mirror Testing).
 * Normas: ISO/IEC 11179 (Nomenclatura Técnica) e ISO/IEC 25010 (Mantenibilidad y Eficiencia).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

const path = require('node:path');
const ts = require('typescript');

const MONOREPO_ROOT_PATH_LITERAL = path.resolve(__dirname, '..');

const registerExactWorkspaceAliasMapping = (
  dynamicMapper: Record<string, string>,
  aliasLiteral: string,
  targetsCollection: unknown,
): void => {
  if (aliasLiteral.includes('*') || !Array.isArray(targetsCollection)) {
    return;
  }

  const firstTargetLiteral = targetsCollection[0];
  if (typeof firstTargetLiteral !== 'string') {
    return;
  }

  const escapedAliasLiteral = aliasLiteral.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  dynamicMapper[`^${escapedAliasLiteral}$`] = firstTargetLiteral.replace(/^\.\//, '<rootDir>/');
};

/**
 * Lee `tsconfig.base.json` con el parser oficial de TypeScript (soporta JSONC) y
 * traduce todos los alias `@floripa-dignidade/*` al `moduleNameMapper` de Jest.
 *
 * @returns {Record<string, string>} Mapa determinista de resolución de módulos para Jest.
 */
const buildModuleNameMapperFromTsconfigBase = (): Record<string, string> => {
  const tsconfigBasePathLiteral = path.join(MONOREPO_ROOT_PATH_LITERAL, 'tsconfig.base.json');
  const parsedConfigResult = ts.readConfigFile(tsconfigBasePathLiteral, ts.sys.readFile);
  const rawPathsMapping = parsedConfigResult.config?.compilerOptions?.paths;

  if (parsedConfigResult.error || !rawPathsMapping) {
    throw new Error(
      `[QA_MIRROR_JEST_CONFIG]: No se pudieron leer paths desde ${tsconfigBasePathLiteral}`,
    );
  }

  const dynamicMapper: Record<string, string> = {};

  for (const [aliasLiteral, targetsCollection] of Object.entries(rawPathsMapping)) {
    registerExactWorkspaceAliasMapping(dynamicMapper, aliasLiteral, targetsCollection);
  }

  return {
    ...dynamicMapper,
    '^(\\.{1,2}/.*)\\.js$': '$1',
    '\\.css$': 'identity-obj-proxy',
  };
};

/**
 * Configuración inmutable de Jest ejecutada en contexto CommonJS para compatibilidad
 * estricta con `verbatimModuleSyntax: true` y el cargador nativo de Jest 30.
 *
 * @type {import('jest').Config}
 */
const jestConfigurationSnapshot = {
  displayName: 'qa-mirror',
  rootDir: MONOREPO_ROOT_PATH_LITERAL,
  roots: ['<rootDir>/tests'],
  preset: path.join(MONOREPO_ROOT_PATH_LITERAL, 'jest.preset.js'),

  transform: {
    '^.+\\.[tj]sx?$': [
      '@swc/jest',
      {
        swcrc: false,
        configFile: false,
        jsc: {
          parser: {
            syntax: 'typescript',
            tsx: true,
            decorators: true,
          },
          transform: {
            react: {
              runtime: 'automatic',
              refresh: false,
            },
          },
          externalHelpers: true,
          target: 'es2022',
        },
        module: {
          type: 'commonjs',
        },
      },
    ],
  },

  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json'],

  coverageDirectory: '<rootDir>/coverage/tests/qa-mirror',
  collectCoverageFrom: [
    'libs/core/exceptions/src/**/*.ts',
    'libs/core/telemetry/src/**/*.ts',
    'libs/engines/context-snapshot-engine/src/**/*.ts',
    'libs/modules/identity/src/**/*.ts',
    'libs/modules/interaction-engine/src/**/*.ts',
    'libs/modules/messaging-engine/src/**/*.ts',
    'libs/modules/newsletter/src/**/*.ts',
    'libs/modules/reputation-engine/src/**/*.ts',
    'libs/modules/territorial-engine/src/**/*.ts',
    'libs/modules/whatsapp/communication-service/src/**/*.ts',
    'libs/shared/ui-foundry/src/lib/molecules/AccessibleBarChart.tsx',
    'libs/shared/ui-foundry/src/lib/molecules/BudgetTrendLine.tsx',
    'libs/shared/ui-foundry/src/lib/molecules/PortalAccessModalDialog.tsx',
    'libs/shared/ui-foundry/src/lib/molecules/logic/PortalAccessModalActions.ts',
    'apps/floripa-dignidade/src/app/api/telemetry/ingest/**/*.ts',
    'apps/floripa-dignidade/src/app/api/auth/**/*.ts',
    '!**/index.ts',
    '!**/*.schema.ts',
    '!**/*.spec.ts',
    '!**/*.test.ts',
    '!**/node_modules/**',
  ],

  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80,
    },
  },

  testEnvironment: 'jsdom',
  moduleNameMapper: buildModuleNameMapperFromTsconfigBase(),

  passWithNoTests: true,
  cacheDirectory: '<rootDir>/.cache/jest',
  setupFiles: ['<rootDir>/tests/src/test-setup.ts'],
  setupFilesAfterEnv: ['@testing-library/jest-dom'],
  testPathIgnorePatterns: ['/node_modules/', '/dist/', '/out-tsc/', '/.next/'],
};

module.exports = jestConfigurationSnapshot;
