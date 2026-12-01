/**
 * @file libs/modules/reputation-engine/src/lib/logic/ProcessPublicEvaluationSubmission.ts
 * @section Reputation Engine - Evaluation Submission Orchestrator
 * @description Orquestador maestro que coordina la validación estructural del pulso
 * ciudadano, la auditoría cognitiva de veracidad cuando existe testimonio cualitativo,
 * el sellado del resultado y la emisión telemétrica bajo `TraceExecutionTime`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad y Seguridad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { GlobalBaseException, InternalSystemException } from '@floripa-dignidade/exceptions';
import type { TAIProvider } from '@floripa-dignidade/health-analysis-engine';
import {
  type CorrelationIdentifier,
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ReportForensicException,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import { ExecuteVeracityAuditStep } from './atomic/ExecuteVeracityAuditStep';
import { ReportReputationSubmissionOutcome } from './atomic/ReportReputationSubmissionOutcome';
import type { IPublicEvaluationSubmissionResult } from './atomic/schemas/ProcessPublicEvaluationSubmission.schema';
import { SealSubmissionResult } from './atomic/SealSubmissionResult';
import { ValidatePublicEvaluationContract } from './atomic/ValidatePublicEvaluationContract';

const ORCHESTRATOR_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'REPUTATION_INGESTION_ORCHESTRATOR',
);
const INGESTION_TRACE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EXECUTE_COMPREHENSIVE_INGESTION_TRANSACTION',
);
const INGESTION_COLLAPSE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'REPUTATION_INGESTION_COLLAPSE',
);

const handleSubmissionFailureAction = (
  caughtExecutionError: unknown,
  correlationIdentifier: CorrelationIdentifier,
): GlobalBaseException => {
  if (caughtExecutionError instanceof GlobalBaseException) {
    return caughtExecutionError;
  }

  const originalErrorLiteral =
    caughtExecutionError instanceof Error ? caughtExecutionError.message : 'UNKNOWN_FAULT';

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'CRITICAL',
    moduleIdentifierLiteral: ORCHESTRATOR_MODULE_IDENTIFIER,
    operationCodeLiteral: INGESTION_COLLAPSE_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral: 'Fallo crítico no controlado durante el procesamiento de evaluación.',
    semanticIntentTag: 'REPUTATION_PIPELINE_FAULT',
    contextMetadataSnapshot: Object.freeze({
      originalErrorLiteral,
    }),
  });

  const systemException = new InternalSystemException('FALLO_EN_PROCESAMIENTO_DE_REPUTACION_SRE', {
    originalErrorLiteral,
    correlationIdentifier,
  });

  ReportForensicException(systemException, correlationIdentifier);
  return systemException;
};

/**
 * Orquesta la validación, auditoría cognitiva de veracidad y sellado de una evaluación pública.
 *
 * @param rawEvaluationPayloadSnapshot - Carga útil cruda de la evaluación ciudadana.
 * @param correlationIdentifierFallback - Identificador UUID v4 opcional para enlazar trazabilidad.
 * @param localeIdentifier - Código BCP 47 opcional para mensajes localizados.
 * @param targetAiProviderLiteral - Proveedor cognitivo opcional para análisis cualitativo.
 * @returns {Promise<IPublicEvaluationSubmissionResult>} Resultado certificado e inmutable.
 */
export const ProcessPublicEvaluationSubmission = async (
  rawEvaluationPayloadSnapshot: unknown,
  correlationIdentifierFallback?: string,
  localeIdentifier?: string,
  targetAiProviderLiteral?: TAIProvider,
): Promise<IPublicEvaluationSubmissionResult> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(correlationIdentifierFallback);

  return await TraceExecutionTime(
    ORCHESTRATOR_MODULE_IDENTIFIER,
    INGESTION_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<IPublicEvaluationSubmissionResult> => {
      try {
        const validatedPulseSnapshot = ValidatePublicEvaluationContract(
          rawEvaluationPayloadSnapshot,
          correlationIdentifier,
          localeIdentifier,
        );

        const veracityAuditMetadata = await ExecuteVeracityAuditStep(
          validatedPulseSnapshot,
          correlationIdentifier,
          targetAiProviderLiteral,
          localeIdentifier,
        );

        const finalSubmissionResultSnapshot = SealSubmissionResult({
          validatedPulseSnapshot,
          veracityAuditMetadata,
          correlationIdentifier,
        });

        ReportReputationSubmissionOutcome({
          validatedPulseSnapshot,
          veracityAuditMetadata,
          correlationIdentifier,
          ...(localeIdentifier !== undefined && { localeIdentifier }),
        });

        return Object.freeze(finalSubmissionResultSnapshot);
      } catch (caughtExecutionError: unknown) {
        throw handleSubmissionFailureAction(caughtExecutionError, correlationIdentifier);
      }
    },
  );
};
