/**
 * @file apps/content-manager-system/src/infrastructure/PostgresConnectionHelpers.ts
 * @section CMS Infrastructure - Postgres Connection & TLS Helpers (Atom)
 * @description Funciones puras de normalización de cadenas PostgreSQL y resolución
 * de parámetros TLS para compatibilidad entre Supabase Pooler y `pg-connection-string`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Cloud-Primary).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

const SSL_QUERY_PARAMETERS_TO_STRIP_COLLECTION: readonly string[] = Object.freeze([
  'sslmode',
  'sslrootcert',
  'sslcert',
  'sslkey',
  'uselibpqcompat',
]);

/**
 * Configuración TLS inmutable para el socket de conexión PostgreSQL.
 */
export interface ITlsSocketConfiguration {
  readonly rejectUnauthorized: boolean;
  readonly ca?: string;
}

/**
 * Descriptor saneado de conexión PostgreSQL sin parámetros SSL conflictivos.
 */
export interface INormalizedConnectionDescriptor {
  readonly sanitizedConnectionStringLiteral: string;
  readonly targetHostLiteral: string;
  readonly targetPortLiteral: string;
  readonly isSslDisabledBoolean: boolean;
}

/**
 * Purga parámetros SSL conflictivos de una URL PostgreSQL y extrae metadatos seguros de host/puerto.
 *
 * @param databaseUrlLiteral - URL PostgreSQL validada previamente.
 * @returns {INormalizedConnectionDescriptor} Descriptor inmutable listo para el pool `pg`.
 */
export const normalizePostgresConnectionString = (
  databaseUrlLiteral: string,
): INormalizedConnectionDescriptor => {
  const parsedDatabaseUrl = new URL(databaseUrlLiteral);
  const requestedSslModeLiteral = parsedDatabaseUrl.searchParams.get('sslmode')?.toLowerCase();
  const isSslDisabledBoolean = requestedSslModeLiteral === 'disable';

  for (const parameterKeyLiteral of SSL_QUERY_PARAMETERS_TO_STRIP_COLLECTION) {
    parsedDatabaseUrl.searchParams.delete(parameterKeyLiteral);
  }

  return Object.freeze({
    sanitizedConnectionStringLiteral: parsedDatabaseUrl.toString(),
    targetHostLiteral: parsedDatabaseUrl.hostname || 'UNKNOWN_HOST',
    targetPortLiteral: parsedDatabaseUrl.port || '5432',
    isSslDisabledBoolean,
  });
};

/**
 * Construye la configuración TLS del socket PostgreSQL usando CA raíz cuando se provee PEM.
 *
 * @param rawRootCertificatePemLiteral - Contenido PEM opcional desde entorno.
 * @returns {ITlsSocketConfiguration} Configuración TLS congelada.
 */
export const resolveTlsSocketConfiguration = (
  rawRootCertificatePemLiteral: string | undefined,
): ITlsSocketConfiguration => {
  const normalizedCertificatePemLiteral = rawRootCertificatePemLiteral
    ?.replace(/\\n/g, '\n')
    .trim();

  if (normalizedCertificatePemLiteral && normalizedCertificatePemLiteral.length > 0) {
    return Object.freeze({
      rejectUnauthorized: true,
      ca: normalizedCertificatePemLiteral,
    });
  }

  return Object.freeze({
    rejectUnauthorized: false,
  });
};

/**
 * Clasifica el modo de verificación SSL activo para registro en telemetría SRE.
 *
 * @param isSslDisabledBoolean - Indica si SSL fue desactivado explícitamente.
 * @param isStrictCertificateVerifiedBoolean - Indica si hay verificación estricta de CA.
 * @returns Modo de verificación SSL normalizado.
 */
export const resolveSslVerificationModeLiteral = (
  isSslDisabledBoolean: boolean,
  isStrictCertificateVerifiedBoolean: boolean,
): 'DISABLED' | 'STRICT_CA_VERIFIED' | 'ENCRYPTED_POOLER_COMPATIBLE' => {
  if (isSslDisabledBoolean) {
    return 'DISABLED';
  }

  return isStrictCertificateVerifiedBoolean ? 'STRICT_CA_VERIFIED' : 'ENCRYPTED_POOLER_COMPATIBLE';
};
