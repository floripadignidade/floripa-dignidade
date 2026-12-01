/**
 * @file libs/engines/impact-analytics-engine/src/lib/logic/GenerateImpactAnalyticsReport.ts
 * @section Impact Analytics - Comprehensive Report Orchestrator (Master)
 * @description Orquestador maestro encargado de consolidar la analítica bayesiana global
 * y el desglose territorial en un reporte multidimensional inmutable con trazabilidad SRE.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad y Precisión).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  GlobalBaseException,
  InternalSystemException,
  ValidationException,
} from '@floripa-dignidade/exceptions';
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

import type { IEvaluationInput } from '../schemas/EvaluationInput.schema';
import { AggregateBayesianImpactMetrics } from './AggregateBayesianImpactMetrics';
import { AggregateTerritorialSentiment } from './atomic/AggregateTerritorialSentiment';
import {
  AssembleComprehensiveImpactReport,
  type IComprehensiveReportResult,
} from './atomic/AssembleComprehensiveImpactReport';
import { GenerateImpactAnalyticsReportSchema } from './atomic/schemas/GenerateImpactAnalyticsReport.schema';
import { ValidateTerritorialReportADN } from './atomic/ValidateTerritorialReportADN';

const ORCHESTRATOR_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'IMPACT_ANALYTICS_REPORT_ENGINE',
);
const REPORT_TRACE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EXECUTE_FULL_ANALYTICS_REPORT_PIPELINE',
);
const REPORT_CONSOLIDATED_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'COMPREHENSIVE_REPORT_CONSOLIDATED',
);
const REPORT_COLLAPSE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'COMPREHENSIVE_REPORT_PIPELINE_COLLAPSE',
);

const handleUnexpectedReportFailureAction = (
  caughtExecutionError: unknown,
  targetEntityIdentifierLiteral: string,
  correlationIdentifier: CorrelationIdentifier,
): InternalSystemException => {
  const errorDescriptionLiteral =
    caughtExecutionError instanceof Error
      ? caughtExecutionError.message
      : 'UNKNOWN_ANALYTICS_FAULT';

  const normalizedException = new InternalSystemException(
    'FALLO_CRITICO_EN_GENERACION_DE_REPORTE_SRE',
    Object.freeze({
      originalErrorLiteral: errorDescriptionLiteral,
      correlationIdentifier,
    }),
  );

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'CRITICAL',
    moduleIdentifierLiteral: ORCHESTRATOR_IDENTIFIER,
    operationCodeLiteral: REPORT_COLLAPSE_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral: 'Fallo crítico en la generación del reporte multidimensional.',
    semanticIntentTag: 'IMPACT_ENGINE_FAULT',
    contextMetadataSnapshot: Object.freeze({
      errorTraceLiteral: errorDescriptionLiteral,
      attemptedEntityIdentifier: targetEntityIdentifierLiteral,
      operationalErrorCodeLiteral: normalizedException.operationalErrorCodeLiteral,
    }),
  });

  ReportForensicException(normalizedException, correlationIdentifier);
  return normalizedException;
};

/**
 * Genera un reporte multidimensional inmutable combinando analítica bayesiana y territorial.
 *
 * @param targetEntityIdentifierLiteral - UUID de la entidad auditada.
 * @param evaluationInputsCollection - Colección de pulsos ciudadanos capturados.
 * @param correlationIdentifierFallback - Identificador UUID v4 opcional de trazabilidad.
 * @returns {Promise<IComprehensiveReportResult>} Reporte consolidado, validado e inmutable.
 * @throws {ValidationException} Si la solicitud o salida incumplen el contrato Zod.
 * @throws {GlobalBaseException} Si ocurre un fallo en el pipeline estadístico.
 */
export const GenerateImpactAnalyticsReport = async (
  targetEntityIdentifierLiteral: string,
  evaluationInputsCollection: readonly IEvaluationInput[],
  correlationIdentifierFallback?: string,
): Promise<IComprehensiveReportResult> => {
  const correlationIdentifier: CorrelationIdentifier = ResolveCorrelationIdentifier(
    correlationIdentifierFallback,
  );

  return await TraceExecutionTime(
    ORCHESTRATOR_IDENTIFIER,
    REPORT_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<IComprehensiveReportResult> => {
      const inputValidationResult = GenerateImpactAnalyticsReportSchema.safeParse({
        targetEntityIdentifier: targetEntityIdentifierLiteral,
        evaluationInputsCollection,
      });

      if (!inputValidationResult.success) {
        const validationException = new ValidationException(
          'CONTRATO_DE_SOLICITUD_DE_REPORTE_CORRUPTO',
          Object.freeze({
            structuralIssuesCollection: inputValidationResult.error.flatten(),
            correlationIdentifier,
          }),
        );
        ReportForensicException(validationException, correlationIdentifier);
        throw validationException;
      }

      try {
        const {
          targetEntityIdentifier,
          evaluationInputsCollection: validatedEvaluationInputsCollection,
        } = inputValidationResult.data;

        const globalIndicatorSnapshot = await AggregateBayesianImpactMetrics(
          targetEntityIdentifier,
          validatedEvaluationInputsCollection,
          correlationIdentifier,
        );

        const rawTerritorialClustersCollection = await AggregateTerritorialSentiment(
          validatedEvaluationInputsCollection,
          correlationIdentifier,
        );

        const territorialReportSnapshot = ValidateTerritorialReportADN(
          {
            targetEntityIdentifier,
            territorialClustersCollection: rawTerritorialClustersCollection,
            generationTimestampISO: new Date().toISOString(),
          },
          correlationIdentifier,
        );

        const finalComprehensiveReport = AssembleComprehensiveImpactReport(
          globalIndicatorSnapshot,
          territorialReportSnapshot,
        );

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: 'INFO',
          moduleIdentifierLiteral: ORCHESTRATOR_IDENTIFIER,
          operationCodeLiteral: REPORT_CONSOLIDATED_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: 'Reporte multidimensional de impacto social consolidado.',
          semanticIntentTag: 'FORENSIC_SOCIAL_ANALYTICS',
          contextMetadataSnapshot: Object.freeze({
            targetEntityIdentifier,
            totalEvaluationsProcessedQuantity: validatedEvaluationInputsCollection.length,
            territorialClusterCountQuantity: rawTerritorialClustersCollection.length,
          }),
        });

        return finalComprehensiveReport;
      } catch (caughtExecutionError: unknown) {
        if (caughtExecutionError instanceof GlobalBaseException) {
          throw caughtExecutionError;
        }

        throw handleUnexpectedReportFailureAction(
          caughtExecutionError,
          targetEntityIdentifierLiteral,
          correlationIdentifier,
        );
      }
    },
  );
};
