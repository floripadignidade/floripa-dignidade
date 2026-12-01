/**
 * @file libs/core/telemetry/src/lib/logic/atomic/GenerateForensicHash.ts
 * @section Telemetry Logic - Forensic Hash Generator (Atom)
 * @description Átomo de lógica pura encargado de generar firmas digitales SHA-256
 * deterministas para la Cadena Merkle del sistema nervioso central. Ordena claves
 * de forma recursiva en objetos anidados (sin truncar propiedades internas mediante
 * replacer de `JSON.stringify`) y protege contra referencias circulares.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { ContentFingerprint } from '../../schemas/TelemetrySignal.schema';

const FALLBACK_ZERO_FINGERPRINT_LITERAL =
  '0000000000000000000000000000000000000000000000000000000000000000' as ContentFingerprint;

const normalizeDeterministicValue = (
  candidateValue: unknown,
  visitedObjectsSet: WeakSet<object>,
): unknown => {
  if (candidateValue === null || typeof candidateValue !== 'object') {
    return candidateValue;
  }

  if (visitedObjectsSet.has(candidateValue)) {
    return '[CIRCULAR_REFERENCE]';
  }

  visitedObjectsSet.add(candidateValue);

  if (Array.isArray(candidateValue)) {
    const normalizedArray = candidateValue.map((elementItem) =>
      normalizeDeterministicValue(elementItem, visitedObjectsSet),
    );
    visitedObjectsSet.delete(candidateValue);
    return normalizedArray;
  }

  const recordSnapshot = candidateValue as Readonly<Record<string, unknown>>;
  const sortedRecordSnapshot: Record<string, unknown> = {};

  for (const propertyKeyLiteral of Object.keys(recordSnapshot).sort()) {
    const propertyValue = recordSnapshot[propertyKeyLiteral];
    if (propertyValue !== undefined) {
      sortedRecordSnapshot[propertyKeyLiteral] = normalizeDeterministicValue(
        propertyValue,
        visitedObjectsSet,
      );
    }
  }

  visitedObjectsSet.delete(candidateValue);
  return sortedRecordSnapshot;
};

/**
 * Genera una huella digital SHA-256 determinista y recursiva de un diccionario de datos.
 *
 * @param dataPayloadSnapshot - Objeto de datos o señal telemétrica a sellar.
 * @returns {Promise<ContentFingerprint>} Firma hexadecimal de 64 caracteres sellada nominalmente.
 */
export const GenerateForensicHash = async (
  dataPayloadSnapshot: Record<string, unknown>,
): Promise<ContentFingerprint> => {
  const normalizedPayloadSnapshot = normalizeDeterministicValue(
    dataPayloadSnapshot,
    new WeakSet<object>(),
  );
  const deterministicJsonLiteral = JSON.stringify(normalizedPayloadSnapshot);
  const binaryDataBuffer = new TextEncoder().encode(deterministicJsonLiteral);

  try {
    const hashBuffer = await globalThis.crypto.subtle.digest('SHA-256', binaryDataBuffer);
    const hashBytesCollection = Array.from(new Uint8Array(hashBuffer));

    const hexDigestLiteral = hashBytesCollection
      .map((byteValueNumeric) => byteValueNumeric.toString(16).padStart(2, '0'))
      .join('');

    return hexDigestLiteral as ContentFingerprint;
  } catch {
    return FALLBACK_ZERO_FINGERPRINT_LITERAL;
  }
};
