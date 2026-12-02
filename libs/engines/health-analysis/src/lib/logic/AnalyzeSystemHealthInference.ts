/**
 * @file libs/engines/health-analysis/src/lib/logic/AnalyzeSystemHealthInference.ts
 * @section Cognitive Logic - System Health Inference Orchestrator
 * @description Orquestador institucional para el análisis cognitivo de salud del sistema
 * sobre cargas útiles abiertas. Selecciona dinámicamente el primer proveedor activo si se
 * omite, delega ejecución resiliente en `ExecuteInferenceWithFailover` y emite telemetría SRE.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad y Rendimiento).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import {
  EmitTelemetrySignal,
  type ModuleIdentifier,
  ModuleIdentifierSchema,
  type OperationCode,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
  TraceExecutionTime,
} from '@floripa-dignidade/telemetry';

import type { IInferenceResponse, TAIProvider } from '../schemas/Inference.schema';
import { ExecuteInferenceWithFailover } from './atomic/ExecuteInferenceWithFailover';
import {
  MergeInferenceExecutionOptions,
  ValidateCognitiveProviderAction,
} from './atomic/MergeInferenceExecutionOptions';
import { NormalizeBrainOrchestrationError } from './atomic/NormalizeBrainOrchestrationError';
import {
  type IInferenceExecutionOptions,
  ResolveDefaultCognitiveProvider,
} from './IntelligenceProviderFactory';

const COGNITIVE_ENGINE_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'HEALTH_ANALYSIS_COGNITIVE_ENGINE',
);
const ORCHESTRATION_SUCCESS_OPERATION_CODE: OperationCode = OperationCodeSchema.parse(
  'INFERENCE_SUCCESSFULLY_ORCHESTRATED',
);
const CONFIDENCE_WARNING_THRESHOLD_NUMERIC = 0.75;

/**
 * Ejecuta una consulta cognitiva de evaluación de salud del sistema con failover automático.
 */
export const AnalyzeSystemHealthInference = async (
  unvalidatedHealthPayloadSnapshot: unknown,
  targetAiProviderCandidate: TAIProvider = ResolveDefaultCognitiveProvider(),
  correlationIdentifierFallback?: string,
  executionOptionsSnapshot?: IInferenceExecutionOptions,
): Promise<IInferenceResponse> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(
    executionOptionsSnapshot?.correlationIdentifier ?? correlationIdentifierFallback,
  );
  const validatedProviderLiteral = ValidateCognitiveProviderAction(
    targetAiProviderCandidate,
    correlationIdentifier,
  );
  const orchestrationOperationCode: OperationCode = OperationCodeSchema.parse(
    `COGNITIVE_INFERENCE_ORCHESTRATION_${validatedProviderLiteral}`,
  );

  return await TraceExecutionTime(
    COGNITIVE_ENGINE_MODULE_IDENTIFIER,
    orchestrationOperationCode,
    correlationIdentifier,
    async (): Promise<IInferenceResponse> => {
      try {
        const mergedOptionsSnapshot = MergeInferenceExecutionOptions(
          unvalidatedHealthPayloadSnapshot,
          correlationIdentifier,
          executionOptionsSnapshot,
        );

        const validatedInferenceResult = await ExecuteInferenceWithFailover({
          payloadSnapshot: unvalidatedHealthPayloadSnapshot,
          primaryProviderLiteral: validatedProviderLiteral,
          optionsSnapshot: mergedOptionsSnapshot,
          ...(mergedOptionsSnapshot.isFailoverEnabledBoolean !== undefined && {
            isFailoverEnabledBoolean: mergedOptionsSnapshot.isFailoverEnabledBoolean,
          }),
        });

        const isConfidenceWarningRequiredBoolean =
          validatedInferenceResult.confidenceScore < CONFIDENCE_WARNING_THRESHOLD_NUMERIC;

        void EmitTelemetrySignal({
          occurrenceTimestampISO: new Date().toISOString(),
          severityLevelLiteral: isConfidenceWarningRequiredBoolean ? 'WARNING' : 'INFO',
          moduleIdentifierLiteral: COGNITIVE_ENGINE_MODULE_IDENTIFIER,
          operationCodeLiteral: ORCHESTRATION_SUCCESS_OPERATION_CODE,
          correlationIdentifier,
          messageContentLiteral:
            'Inferencia cognitiva de salud procesada exitosamente por el motor.',
          semanticIntentTag: 'COGNITIVE_HEALTH_ANALYSIS_SUCCESS',
          contextMetadataSnapshot: Object.freeze({
            analysisId: validatedInferenceResult.analysisId,
            suggestedActionLiteral: validatedInferenceResult.suggestedAction,
            confidenceScoreNumeric: validatedInferenceResult.confidenceScore,
            providerLiteral: validatedProviderLiteral,
            isConfidenceWarningRequiredBoolean,
          }),
        });

        return validatedInferenceResult;
      } catch (caughtExecutionError: unknown) {
        throw NormalizeBrainOrchestrationError({
          caughtExecutionError,
          moduleIdentifierLiteral: COGNITIVE_ENGINE_MODULE_IDENTIFIER,
          targetAiProviderLiteral: validatedProviderLiteral,
          correlationIdentifier,
        });
      }
    },
  );
};

export const analyzeSystemHealthInference = AnalyzeSystemHealthInference;
