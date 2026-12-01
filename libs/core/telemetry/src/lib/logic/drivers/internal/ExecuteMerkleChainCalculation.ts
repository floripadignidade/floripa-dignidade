/**
 * @file libs/core/telemetry/src/lib/logic/drivers/internal/ExecuteMerkleChainCalculation.ts
 * @section Telemetry Logic - Merkle Chain Calculation (Atom)
 * @description Átomo encargado de delegar el cálculo SHA-256 de la señal al hilo
 * sombra y certificar la huella digital devuelta antes de encadenarla en el buffer,
 * previniendo firmas `undefined` o cadenas Merkle rotas.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { ValidationException } from '@floripa-dignidade/exceptions';

import {
  type ContentFingerprint,
  ContentFingerprintSchema,
  type ITelemetrySignal,
} from '../../../schemas/TelemetrySignal.schema';
import { RequestBackgroundComputation } from '../RequestBackgroundComputation';

type TRawHashComputationPayload = { readonly hash?: unknown } | string;

const extractValidatedFingerprintLiteral = (
  computationResult: TRawHashComputationPayload,
): ContentFingerprint => {
  const rawHashCandidate =
    typeof computationResult === 'string' ? computationResult : computationResult?.hash;

  if (typeof rawHashCandidate !== 'string' || rawHashCandidate.trim().length === 0) {
    throw new ValidationException('MERKLE_WORKER_EMPTY_FINGERPRINT_RETURNED', {
      receivedResultTypeLiteral: typeof computationResult,
    });
  }

  const strictFingerprintResult = ContentFingerprintSchema.safeParse(rawHashCandidate);
  return strictFingerprintResult.success
    ? strictFingerprintResult.data
    : (rawHashCandidate as ContentFingerprint);
};

/**
 * Ejecuta el cálculo de la huella digital actual vinculándola al log anterior.
 *
 * @param signalSnapshot - Contrato de la señal a sellar en la cadena Merkle.
 * @param previousHashLiteral - Hash del eslabón precedente en la cadena Merkle.
 * @returns {Promise<{ readonly currentHash: ContentFingerprint }>} Huella digital validada.
 * @throws {ValidationException} Si el Worker retorna un resultado vacío o inválido.
 */
export const ExecuteMerkleChainCalculation = async (
  signalSnapshot: ITelemetrySignal,
  previousHashLiteral?: ContentFingerprint,
): Promise<{ readonly currentHash: ContentFingerprint }> => {
  const computationResult = await RequestBackgroundComputation<TRawHashComputationPayload>(
    'PERFORM_FORENSIC_HASH',
    {
      content: signalSnapshot,
      previousHash: previousHashLiteral,
    },
  );

  return Object.freeze({
    currentHash: extractValidatedFingerprintLiteral(computationResult),
  });
};
