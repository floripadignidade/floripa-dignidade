/**
 * @file libs/engines/context-snapshot-engine/src/lib/pipeline/SummarizeAuxiliaryArtifacts.ts
 * @section Context Snapshot Engine - SQL, i18n JSON and Reports Summarizer (Atom)
 * @description Extrae resúmenes estructurales ultracompactos de archivos no-TypeScript:
 * DDL esencial de `database/*.sql`, inventario de claves hoja de silos `i18n/*.json`,
 * pulso ejecutivo de `reports/*.json` y vista previa ampliada para `.docs/` y `.docs-projects/`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Semantic Density).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Mantenibilidad y Eficiencia).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

const SQL_DDL_STATEMENT_REGEX =
  /^(CREATE\s+(?:TABLE|POLICY|FUNCTION|TRIGGER|TYPE|UNIQUE\s+INDEX)|INSERT\s+INTO\s+storage\.buckets)/i;

const isPlainJsonRecordGuard = (
  candidateValue: unknown,
): candidateValue is Readonly<Record<string, unknown>> =>
  typeof candidateValue === 'object' && candidateValue !== null && !Array.isArray(candidateValue);

const buildPrefixedJsonKeyPathLiteral = (prefixLiteral: string, keyLiteral: string): string =>
  prefixLiteral ? `${prefixLiteral}.${keyLiteral}` : keyLiteral;

const extractSqlDdlHeadingsLiteral = (sqlContentLiteral: string): string => {
  const matchedStatementsCollection = sqlContentLiteral
    .split(/\r?\n/)
    .filter((lineLiteral) => SQL_DDL_STATEMENT_REGEX.test(lineLiteral.trim()))
    .map((lineLiteral) => lineLiteral.trim());

  return matchedStatementsCollection.length > 0
    ? matchedStatementsCollection.join('\n')
    : '/* [SQL_FILE_WITH_NO_TOP_LEVEL_DDL] */';
};

const collectJsonKeyPathsCollection = (
  nodeValue: unknown,
  prefixLiteral = '',
): readonly string[] => {
  if (!isPlainJsonRecordGuard(nodeValue)) {
    return prefixLiteral ? [prefixLiteral] : [];
  }

  const keysCollection: string[] = [];
  for (const [keyLiteral, childValue] of Object.entries(nodeValue)) {
    const nextPrefixLiteral = buildPrefixedJsonKeyPathLiteral(prefixLiteral, keyLiteral);
    if (isPlainJsonRecordGuard(childValue)) {
      keysCollection.push(...collectJsonKeyPathsCollection(childValue, nextPrefixLiteral));
    } else {
      keysCollection.push(nextPrefixLiteral);
    }
  }
  return keysCollection;
};

const summarizeJsonReportLiteral = (rawJsonLiteral: string): string => {
  try {
    const parsedPayload = JSON.parse(rawJsonLiteral) as unknown;
    if (!isPlainJsonRecordGuard(parsedPayload)) {
      return '[NON_OBJECT_JSON_REPORT]';
    }

    const scalarSummaryEntries = Object.entries(parsedPayload)
      .filter(([, entryValue]) => typeof entryValue !== 'object' || entryValue === null)
      .map(([keyLiteral, entryValue]) => `${keyLiteral}: ${String(entryValue)}`);

    return scalarSummaryEntries.length > 0
      ? scalarSummaryEntries.join(' | ')
      : `Top-level keys: ${Object.keys(parsedPayload).join(', ')}`;
  } catch {
    return '[UNPARSEABLE_JSON_REPORT]';
  }
};

/**
 * Resume un artefacto auxiliar fuera de foco preservando su estructura clave.
 *
 * @param relativePathLiteral - Ruta relativa normalizada del artefacto en el monorepo.
 * @param artifactKindLiteral - Clasificación estructural del artefacto descubierto.
 * @param rawContentLiteral - Contenido textual saneado del archivo.
 * @returns {string} Resumen compacto listo para Capa 0 o Capa 2 del snapshot.
 */
export const SummarizeAuxiliaryArtifact = (
  relativePathLiteral: string,
  artifactKindLiteral: 'SQL_DDL' | 'I18N_JSON' | 'REPORT_JSON' | 'DOC_MARKDOWN' | 'CONFIG_OR_OTHER',
  rawContentLiteral: string,
): string => {
  if (artifactKindLiteral === 'SQL_DDL') {
    return extractSqlDdlHeadingsLiteral(rawContentLiteral);
  }

  if (artifactKindLiteral === 'I18N_JSON') {
    try {
      const parsedJson = JSON.parse(rawContentLiteral) as unknown;
      const leafKeysCollection = collectJsonKeyPathsCollection(parsedJson);
      return `/* [I18N_SILO_KEYS: ${leafKeysCollection.length}] */\n${leafKeysCollection.join(', ')}`;
    } catch {
      return '/* [INVALID_I18N_JSON] */';
    }
  }

  if (artifactKindLiteral === 'REPORT_JSON') {
    return summarizeJsonReportLiteral(rawContentLiteral);
  }

  const linesCollection = rawContentLiteral.split(/\r?\n/);
  const isDocumentationTreeBoolean =
    relativePathLiteral.startsWith('.docs/') || relativePathLiteral.startsWith('.docs-projects/');
  const previewLimitQuantity = isDocumentationTreeBoolean ? 30 : 12;

  if (linesCollection.length <= previewLimitQuantity) {
    return rawContentLiteral;
  }

  return `${linesCollection.slice(0, previewLimitQuantity).join('\n')}\n/* [TRUNCATED: ${linesCollection.length - previewLimitQuantity} remaining lines] */`;
};
