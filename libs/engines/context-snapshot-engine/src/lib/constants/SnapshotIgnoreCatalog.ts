/**
 * @file libs/engines/context-snapshot-engine/src/lib/constants/SnapshotIgnoreCatalog.ts
 * @section Context Snapshot Engine - Ignore, Redaction and Ranking Catalog (SSOT)
 * @description Única Fuente de Verdad (SSOT) para exclusión de ruido de compilación,
 * prevención de duplicidad documental, patrones de detección de secretos (ISO/IEC 27001 / LGPD)
 * y factor de estimación de tokens para el empaquetado determinista.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Security by Design).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010, ISO/IEC 27001 y LGPD.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

/**
 * @interface ISecretRedactionRule
 * @description Contrato inmutable para una regla de detección y redacción de credenciales sensibles.
 */
export interface ISecretRedactionRule {
  readonly ruleIdentifierLiteral: string;
  readonly patternRegex: RegExp;
  readonly replacementLiteral: string;
}

const createRedactionRule = (
  ruleIdentifierLiteral: string,
  patternRegex: RegExp,
  replacementLiteral: string,
): ISecretRedactionRule =>
  Object.freeze({
    ruleIdentifierLiteral,
    patternRegex,
    replacementLiteral,
  });

/**
 * @name SNAPSHOT_IGNORED_DIRECTORY_NAMES_SET
 * @description Nombres de directorios de dependencias, caché o compilación excluidos en cualquier nivel.
 */
export const SNAPSHOT_IGNORED_DIRECTORY_NAMES_SET: ReadonlySet<string> = new Set([
  'node_modules',
  '.git',
  '.nx',
  '.cache',
  '.next',
  '.swc',
  '.vercel',
  '.vscode',
  '.idea',
  '.turbo',
  '.pnpm-store',
  'dist',
  'out-tsc',
  'build',
  'coverage',
  'tmp',
  'public',
  'migrations',
  'playwright-report',
  'test-results',
  'snapshot-reports',
  '__pycache__',
]);

/**
 * @name SNAPSHOT_IGNORED_RELATIVE_PREFIXES_COLLECTION
 * @description Prefijos de ruta relativa excluidos para evitar ruido de caché, legado en cuarentena o diccionarios compilados.
 */
export const SNAPSHOT_IGNORED_RELATIVE_PREFIXES_COLLECTION: readonly string[] = Object.freeze([
  '.husky/_',
  '.docs/99-archivo-legado-para-purga',
  '.docs/manifestos',
  '.docs/journal',
  '_docs',
  'cache/jest',
  'apps/floripa-dignidade/src/app/i18n/dictionaries',
]);

/**
 * @name SNAPSHOT_IGNORED_EXACT_RELATIVE_PATHS_SET
 * @description Archivos exactos excluidos de Capa 2/3 (ya representados en Capa 0 o artefactos generados masivos).
 */
export const SNAPSHOT_IGNORED_EXACT_RELATIVE_PATHS_SET: ReadonlySet<string> = new Set([
  '.docs/BITACORA_HIDRATACION.md',
  '.docs/04-registro-historico/BITACORA_HIDRATACION.md',
  '.docs/04-registro-historico/session-ledger.jsonl',
  '.husky/commit-msg.md',
  '.husky/pre-commit.md',
  '.husky/pre-push.md',
  '.lintstagedrc.json.md',
  'apps/content-manager-system/src/payload-types.ts',
  'reports/supabase/resources-audit-report.json',
  'reports/supabase/database-dump-snapshot-report.json',
]);

/**
 * @name SNAPSHOT_IGNORED_FILENAMES_SET
 * @description Nombres de archivo de bloqueo, sistema operativo o declaraciones ambientales generadas.
 */
export const SNAPSHOT_IGNORED_FILENAMES_SET: ReadonlySet<string> = new Set([
  '.DS_Store',
  'Thumbs.db',
  'pnpm-lock.yaml',
  'package-lock.json',
  'yarn.lock',
  'next-env.d.ts',
  '.swcrc',
]);

/**
 * @name SNAPSHOT_IGNORED_EXTENSIONS_COLLECTION
 * @description Extensiones binarias, multimedia o de mapas de fuente excluidas del índice de texto.
 */
export const SNAPSHOT_IGNORED_EXTENSIONS_COLLECTION: readonly string[] = Object.freeze([
  '.tsbuildinfo',
  '.map',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.avif',
  '.ico',
  '.gif',
  '.mp4',
  '.mp3',
  '.zip',
  '.woff',
  '.woff2',
]);

/**
 * @name SNAPSHOT_ALLOWED_SOURCE_EXTENSIONS_SET
 * @description Extensiones de código fuente, contratos, SQL y configuración permitidas en el snapshot.
 */
export const SNAPSHOT_ALLOWED_SOURCE_EXTENSIONS_SET: ReadonlySet<string> = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.json',
  '.sql',
  '.md',
  '.yml',
  '.yaml',
  '.css',
]);

/**
 * @name SNAPSHOT_REDACTION_PATTERNS_COLLECTION
 * @description Reglas ordenadas de redacción preventiva para neutralizar secretos antes de emitir contexto.
 */
export const SNAPSHOT_REDACTION_PATTERNS_COLLECTION: readonly ISecretRedactionRule[] =
  Object.freeze([
    createRedactionRule(
      'PEM_PRIVATE_KEY',
      /-----BEGIN (?:RSA |EC |OPENSSH |PGP )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA |EC |OPENSSH |PGP )?PRIVATE KEY-----/g,
      '[REDACTED_PEM_PRIVATE_KEY]',
    ),
    createRedactionRule(
      'GOOGLE_API_KEY',
      /\bAIza[0-9A-Za-z_-]{20,}\b/g,
      '[REDACTED_GOOGLE_API_KEY]',
    ),
    createRedactionRule(
      'GOOGLE_AUTH_KEY',
      /\bAQ\.[0-9A-Za-z_-]{30,}\b/g,
      '[REDACTED_GOOGLE_AUTH_KEY]',
    ),
    createRedactionRule(
      'HUGGING_FACE_TOKEN',
      /\bhf_[0-9A-Za-z]{16,}\b/g,
      '[REDACTED_HUGGING_FACE_TOKEN]',
    ),
    createRedactionRule('RESEND_API_KEY', /\bre_[0-9A-Za-z_]{16,}\b/g, '[REDACTED_RESEND_API_KEY]'),
    createRedactionRule(
      'AWS_ACCESS_KEY_IDENTIFIER',
      /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g,
      '[REDACTED_AWS_ACCESS_KEY]',
    ),
    createRedactionRule(
      'SUPABASE_SECRET_KEY',
      /\bsb_secret_[0-9A-Za-z_-]{16,}\b/g,
      '[REDACTED_SUPABASE_SECRET_KEY]',
    ),
    createRedactionRule(
      'META_WHATSAPP_ACCESS_TOKEN',
      /\bEAA[0-9A-Za-z]{20,}\b/g,
      '[REDACTED_META_ACCESS_TOKEN]',
    ),
    createRedactionRule(
      'JWT_OR_BEARER_TOKEN',
      /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g,
      '[REDACTED_JWT_TOKEN]',
    ),
    createRedactionRule(
      'HTTP_AUTHORIZATION_BEARER',
      /\bBearer\s+(?!\[REDACTED_)[A-Za-z0-9._~+/-]{20,}=*/gi,
      'Bearer [REDACTED_BEARER_TOKEN]',
    ),
    createRedactionRule(
      'POSTGRES_CREDENTIALS_URI',
      /postgres(?:ql)?:\/\/[^:\s]+:[^@\s]+@[^\s"']+/gi,
      'postgresql://[REDACTED_CREDENTIALS]@[HOST]',
    ),
  ]);

/**
 * @name APPROXIMATE_CHARACTERS_PER_TOKEN_QUANTITY
 * @description Ratio conservador de caracteres por token BPE para presupuesto de ventana de contexto.
 */
export const APPROXIMATE_CHARACTERS_PER_TOKEN_QUANTITY = 3.8;
