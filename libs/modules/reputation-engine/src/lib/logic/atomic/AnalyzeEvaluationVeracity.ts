/**
 * @file libs/modules/reputation-engine/src/lib/logic/atomic/AnalyzeEvaluationVeracity.ts
 * @section Reputation Logic - Evaluation Veracity Analyzer (Orchestrator)
 * @description Orquestador encargado de ejecutar la auditoría cognitiva de veracidad
 * cualitativa sobre testimonios ciudadanos, solicitando salida JSON estructurada a
 * `BrainOrchestrator`, certificando el contrato de salida y evitando reportes duplicados.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad y Seguridad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { GlobalBaseException, MapHttpErrorToException } from '@floripa-dignidade/exceptions';
import { BrainOrchestrator, type TAIProvider } from '@floripa-dignidade/health-analysis-engine';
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

import type { IVeracityAnalysis } from '../../schemas/VeracityAnalysis.schema';
import {
  BuildVeracityAuditPayload,
  VERACITY_SYSTEM_INSTRUCTION_PROMPT_LITERAL,
} from './BuildVeracityAuditPayload';
import {
  AnalyzeEvaluationVeracityParametersSchema,
  type IAnalyzeEvaluationVeracityParameters,
} from './schemas/AnalyzeEvaluationVeracity.schema';
import {
  ExtractStructuredVeracityOutputAction,
  ValidateCognitiveVeracityContract,
} from './ValidateCognitiveVeracityAdn';

const VERACITY_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'REPUTATION_VERACITY_ANALYZER',
);
const AUDIT_TRACE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'EXECUTE_COGNITIVE_VERACITY_AUDIT_TRANSACTION',
);
const VERACITY_SCAN_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'VERACITY_SCAN_CONSOLIDATED',
);
const VERACITY_COLLAPSE_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'VERACITY_PIPELINE_COLLAPSE',
);

const handleVeracityFailureAction = (
  caughtExecutionError: unknown,
  correlationIdentifier: CorrelationIdentifier,
): GlobalBaseException => {
  if (caughtExecutionError instanceof GlobalBaseException) {
    return caughtExecutionError;
  }

  const originalErrorLiteral =
    caughtExecutionError instanceof Error ? caughtExecutionError.message : 'UNKNOWN_VERACITY_FAULT';

  const normalizedException = MapHttpErrorToException(500, 'FALLO_EN_AUDITORIA_DE_VERACIDAD_SRE', {
    originalErrorLiteral,
    correlationIdentifier,
  });

  void EmitTelemetrySignal({
    occurrenceTimestampISO: new Date().toISOString(),
    severityLevelLiteral: 'CRITICAL',
    moduleIdentifierLiteral: VERACITY_MODULE_IDENTIFIER,
    operationCodeLiteral: VERACITY_COLLAPSE_OPERATION_CODE,
    correlationIdentifier,
    messageContentLiteral: 'Fallo no controlado en el analizador de veracidad cognitiva.',
    semanticIntentTag: 'COGNITIVE_PIPELINE_FAULT',
    contextMetadataSnapshot: Object.freeze({
      originalErrorLiteral,
      operationalErrorCodeLiteral: normalizedException.operationalErrorCodeLiteral,
    }),
  });

  ReportForensicException(normalizedException, correlationIdentifier);
  return normalizedException;
};

/**
 * Ejecuta la auditoría cognitiva de veracidad ética sobre un testimonio ciudadano.
 */
export const AnalyzeEvaluationVeracity = async (
  parametersSnapshot: IAnalyzeEvaluationVeracityParameters,
  targetAiProviderLiteral: TAIProvider = 'HUGGING_FACE',
): Promise<IVeracityAnalysis> => {
  const correlationIdentifier: CorrelationIdentifier = ResolveCorrelationIdentifier(
    parametersSnapshot?.correlationIdentifier,
  );

  return await TraceExecutionTime(
    VERACITY_MODULE_IDENTIFIER,
    AUDIT_TRACE_OPERATION_CODE,
    correlationIdentifier,
    async (): Promise<IVeracityAnalysis> => {
      try {
        const inputValidationResult =
          AnalyzeEvaluationVeracityParametersSchema.safeParse(parametersSnapshot);

        if (!inputValidationResult.success) {
          const validationException = MapHttpErrorToException(
            400,
            'PARAMETROS_DE_AUDITORIA_INVALIDOS',
            {
              structuralIssuesCollection: inputValidationResult.error.flatten(),
              correlationIdentifier,
            },
          );
          ReportForensicException(validationException, correlationIdentifier);
          throw validationException;
        }

        const { qualitativeContentLiteral, targetEntityIdentifier, localeIdentifier } =
          inputValidationResult.data;

        const rawInferenceResponseSnapshot = await BrainOrchestrator(
          {
            healthContextSnapshot: BuildVeracityAuditPayload(qualitativeContentLiteral),
            analysisScopeTagsCollection: ['REPUTATION_ETHICS', 'CONTENT_VERACITY'],
            inferencePriorityLevel: 'MEDIUM',
            systemInstructionPromptLiteral: VERACITY_SYSTEM_INSTRUCTION_PROMPT_LITERAL,
            responseMimeTypeLiteral: 'application/json',
            ...(localeIdentifier !== undefined && { localeIdentifier }),
          },
          targetAiProviderLiteral,
          correlationIdentifier,
        );

        const extractedPayload = ExtractStructuredVeracityOutputAction(
          rawInferenceResponseSnapshot,
        );
        const validatedVeracityResult = ValidateCognitiveVeracityContract(
          extractedPayload,
          correlationIdentifier,
        );
        const isSuspiciousBoolean =
          validatedVeracityResult.moderationActionSuggestion !== 'APPROVE';

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: isSuspiciousBoolean ? 'WARNING' : 'INFO',
          moduleIdentifierLiteral: VERACITY_MODULE_IDENTIFIER,
          operationCodeLiteral: VERACITY_SCAN_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral: 'Auditoría ética finalizada con veredicto estructurado.',
          semanticIntentTag: 'AI_ETHICS_AUDIT',
          contextMetadataSnapshot: Object.freeze({
            targetEntityIdentifier,
            targetAiProviderLiteral,
            veracityConfidenceScoreNumeric: validatedVeracityResult.veracityConfidenceScoreNumeric,
            moderationActionLiteral: validatedVeracityResult.moderationActionSuggestion,
            detectedFlagsCollection: validatedVeracityResult.semanticFlagsCollection,
          }),
        });

        return Object.freeze(validatedVeracityResult);
      } catch (caughtExecutionError: unknown) {
        throw handleVeracityFailureAction(caughtExecutionError, correlationIdentifier);
      }
    },
  );
};
