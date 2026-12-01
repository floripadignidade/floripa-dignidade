/**
 * @file libs/engines/health-analysis/src/lib/logic/atomic/NormalizeBrainOrchestrationError.ts
 * @section Cognitive Logic - Reasoning Error Normalizer (Atom)
 * @description Átomo encargado exclusivamente de normalizar fallos ocurridos durante
 * la sesión de razonamiento cognitivo, sanitizar trazas de error, evitar reportes
 * forenses duplicados y emitir señales SRE conformes a `TelemetrySignalSchema`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { GlobalBaseException, MapHttpErrorToException } from '@floripa-dignidade/exceptions';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  type OperationCode,
  OperationCodeSchema,
  ReportForensicException,
} from '@floripa-dignidade/telemetry';

import type { TAIProvider } from '../../schemas/Inference.schema';
import {
  isCognitiveExceptionAlreadyReportedAction,
  markCognitiveExceptionReportedAction,
  sanitizeCognitiveDiagnosticTextAction,
} from './ValidateCognitiveAdn';

const REASONING_FAILURE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'COGNITIVE_PIPELINE_FAILURE',
);

/**
 * @interface INormalizeBrainOrchestrationErrorParameters
 * @description Contrato inmutable de contexto para gestionar fallos de razonamiento.
 */
export interface INormalizeBrainOrchestrationErrorParameters {
  readonly caughtExecutionError: unknown;
  readonly moduleIdentifierLiteral: ModuleIdentifier;
  readonly targetAiProviderLiteral: TAIProvider;
  readonly correlationIdentifier: CorrelationIdentifier;
}

/**
 * Normaliza la excepción capturada, emite telemetría forense sanitizada una sola vez
 * y retorna el error tipado de dominio.
 *
 * @param parametersSnapshot - Error capturado, módulo emisor, proveedor y correlación.
 * @returns {GlobalBaseException} Excepción tipada de dominio lista para propagación.
 */
export const NormalizeBrainOrchestrationError = (
  parametersSnapshot: INormalizeBrainOrchestrationErrorParameters,
): GlobalBaseException => {
  const {
    caughtExecutionError,
    moduleIdentifierLiteral,
    targetAiProviderLiteral,
    correlationIdentifier,
  } = parametersSnapshot;

  if (caughtExecutionError instanceof GlobalBaseException) {
    if (!isCognitiveExceptionAlreadyReportedAction(caughtExecutionError)) {
      ReportForensicException(caughtExecutionError, correlationIdentifier);
      markCognitiveExceptionReportedAction(caughtExecutionError);
    }

    return caughtExecutionError;
  }

  const rawErrorDescriptionLiteral =
    caughtExecutionError instanceof Error
      ? caughtExecutionError.message
      : String(caughtExecutionError);
  const sanitizedErrorTraceLiteral = sanitizeCognitiveDiagnosticTextAction(
    rawErrorDescriptionLiteral,
  );

  const normalizedException = MapHttpErrorToException(
    500,
    'COLAPSO_EN_SISTEMA_DE_RAZONAMIENTO_SRE',
    {
      originalErrorLiteral: sanitizedErrorTraceLiteral,
      providerLiteral: targetAiProviderLiteral,
      correlationIdentifier,
    },
  );

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'CRITICAL',
    moduleIdentifierLiteral,
    operationCodeLiteral: REASONING_FAILURE_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral: 'Fallo crítico en el orquestador de razonamiento cognitivo.',
    semanticIntentTag: 'COGNITIVE_ENGINE_COLLAPSE',
    contextMetadataSnapshot: Object.freeze({
      errorTraceLiteral: sanitizedErrorTraceLiteral,
      providerLiteral: targetAiProviderLiteral,
      operationalErrorCodeLiteral: normalizedException.operationalErrorCodeLiteral,
    }),
  });

  ReportForensicException(normalizedException, correlationIdentifier);
  markCognitiveExceptionReportedAction(normalizedException);

  return normalizedException;
};
