/**
 * @file libs/engines/context-snapshot-engine/src/lib/pipeline/RedactSensitiveSecrets.ts
 * @section Context Snapshot Engine - Secret & PII Redaction Gate (Atom)
 * @description Escudo perimetral ISO/IEC 27001 encargado de detectar y redactar
 * credenciales o tokens antes de emitir cualquier contenido en snapshots o bitácoras.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Security by Design).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { SNAPSHOT_REDACTION_PATTERNS_COLLECTION } from '../constants/SnapshotIgnoreCatalog';

export interface ISecretRedactionResult {
  readonly sanitizedContentLiteral: string;
  readonly redactedMatchesCountQuantity: number;
}

/**
 * Redacta credenciales sensibles de una cadena textual antes de serializar el snapshot.
 *
 * @param rawContentLiteral - Texto crudo del archivo fuente o reporte.
 * @returns {ISecretRedactionResult} Contenido saneado y contador de coincidencias redactadas.
 */
export const RedactSensitiveSecrets = (rawContentLiteral: string): ISecretRedactionResult => {
  let sanitizedContentLiteral = rawContentLiteral;
  let redactedMatchesCountQuantity = 0;

  for (const ruleSnapshot of SNAPSHOT_REDACTION_PATTERNS_COLLECTION) {
    const matchedSegments = sanitizedContentLiteral.match(ruleSnapshot.patternRegex);
    if (matchedSegments !== null && matchedSegments.length > 0) {
      redactedMatchesCountQuantity += matchedSegments.length;
      sanitizedContentLiteral = sanitizedContentLiteral.replace(
        ruleSnapshot.patternRegex,
        ruleSnapshot.replacementLiteral,
      );
    }
  }

  return Object.freeze({
    sanitizedContentLiteral,
    redactedMatchesCountQuantity,
  });
};
