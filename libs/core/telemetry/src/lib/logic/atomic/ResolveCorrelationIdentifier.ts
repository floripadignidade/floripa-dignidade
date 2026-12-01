/**
 * @file libs/core/telemetry/src/lib/logic/atomic/ResolveCorrelationIdentifier.ts
 * @section Telemetry Logic - Correlation Identifier Resolver (Atom)
 * @description Átomo isomórfico de lógica pura encargado de validar y normalizar un
 * identificador de correlación candidato (`CorrelationIdentifier`) mediante
 * `CorrelationIdentifierSchema`, o generar un nuevo UUID v4 nominal cuando está ausente,
 * vacío o malformado. Centraliza la trazabilidad distribuida evitando implementaciones
 * duplicadas en los módulos, motores y gateways del monorepo.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad y Mantenibilidad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  type CorrelationIdentifier,
  CorrelationIdentifierSchema,
} from '../../schemas/TelemetrySignal.schema';
import { GenerateCorrelationIdentifier } from './GenerateCorrelationIdentifier';

/**
 * Valida un candidato de correlación contra `CorrelationIdentifierSchema` o genera
 * un nuevo identificador UUID v4 nominal cuando el valor es ausente, no textual o inválido.
 *
 * @param candidateIdentifier - Valor candidato opcional (`string`, `null`, `undefined` o `unknown`).
 * @returns {CorrelationIdentifier} Identificador UUID v4 validado y sellado nominalmente.
 */
export const ResolveCorrelationIdentifier = (
  candidateIdentifier?: unknown,
): CorrelationIdentifier => {
  if (typeof candidateIdentifier !== 'string') {
    return GenerateCorrelationIdentifier();
  }

  const trimmedCandidateLiteral = candidateIdentifier.trim();
  if (trimmedCandidateLiteral.length === 0) {
    return GenerateCorrelationIdentifier();
  }

  const validationResult = CorrelationIdentifierSchema.safeParse(trimmedCandidateLiteral);

  return validationResult.success ? validationResult.data : GenerateCorrelationIdentifier();
};
