/**
 * @file libs/engines/health-analysis/src/lib/logic/AnalyzeSystemHealthInference.ts
 * @section Cognitive Logic - System Health Inference Orchestrator
 * @description Orquestador institucional encargado de canalizar el análisis cognitivo
 * de salud del sistema sobre cargas útiles abiertas. Delega la ejecución resiliente con
 * conmutación automática en `ExecuteInferenceWithFailover`, normaliza fallos de dominio
 * sin duplicar reportes forenses y emite telemetría SRE bajo `TelemetrySignalSchema`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Confiabilidad y Rendimiento).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { ValidationException } from '@floripa-dignidade/exceptions';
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

import {
  AIProviderSchema,
  type IInferenceResponse,
  type TAIProvider,
} from '../schemas/Inference.schema';
import { type IInferenceRequest, InferenceRequestSchema } from '../schemas/InferenceRequest.schema';
import { ExecuteInferenceWithFailover } from './atomic/ExecuteInferenceWithFailover';
import { NormalizeBrainOrchestrationError } from './atomic/NormalizeBrainOrchestrationError';
import { type IInferenceExecutionOptions } from './IntelligenceProviderFactory';

const COGNITIVE_ENGINE_MODULE_IDENTIFIER: ModuleIdentifier = ModuleIdentifierSchema.parse(
  'HEALTH_ANALYSIS_COGNITIVE_ENGINE',
);

const CONFIDENCE_WARNING_THRESHOLD_NUMERIC = 0.75;

const validateProviderContractAction = (
  targetAiProviderLiteral: unknown,
  correlationIdentifier: CorrelationIdentifier,
): TAIProvider => {
  const providerValidationResult = AIProviderSchema.safeParse(targetAiProviderLiteral);

  if (!providerValidationResult.success) {
    const validationException = new ValidationException('PROVEEDOR_COGNITIVO_NO_AUTORIZADO', {
      attemptedProviderLiteral: targetAiProviderLiteral,
      validationIssuesCollection: providerValidationResult.error.flatten(),
      correlationIdentifier,
    });

    ReportForensicException(validationException, correlationIdentifier);
    throw validationException;
  }

  return providerValidationResult.data;
};

const resolveRequestHintsSnapshot = (
  unvalidatedHealthPayloadSnapshot: unknown,
): Partial<IInferenceRequest> => {
  const parsedRequestHints = InferenceRequestSchema.safeParse(unvalidatedHealthPayloadSnapshot);
  return parsedRequestHints.success ? parsedRequestHints.data : {};
};

const resolvePromptAndModelHintsAction = (
  explicitOptions: IInferenceExecutionOptions,
  requestHints: Partial<IInferenceRequest>,
): Pick<
  IInferenceExecutionOptions,
  'preferredModelIdentifier' | 'systemInstructionPromptLiteral'
> => {
  const preferredModelIdentifier =
    explicitOptions.preferredModelIdentifier ?? requestHints.preferredModelIdentifier;
  const systemInstructionPromptLiteral =
    explicitOptions.systemInstructionPromptLiteral ?? requestHints.systemInstructionPromptLiteral;

  return {
    ...(preferredModelIdentifier !== undefined && { preferredModelIdentifier }),
    ...(systemInstructionPromptLiteral !== undefined && { systemInstructionPromptLiteral }),
  };
};

const resolveFormatAndLocaleHintsAction = (
  explicitOptions: IInferenceExecutionOptions,
  requestHints: Partial<IInferenceRequest>,
): Pick<IInferenceExecutionOptions, 'responseMimeTypeLiteral' | 'localeIdentifier'> => {
  const responseMimeTypeLiteral =
    explicitOptions.responseMimeTypeLiteral ?? requestHints.responseMimeTypeLiteral;
  const localeIdentifier = explicitOptions.localeIdentifier ?? requestHints.localeIdentifier;

  return {
    ...(responseMimeTypeLiteral !== undefined && { responseMimeTypeLiteral }),
    ...(localeIdentifier !== undefined && { localeIdentifier }),
  };
};

const resolveMergedExecutionOptions = (
  unvalidatedHealthPayloadSnapshot: unknown,
  correlationIdentifier: CorrelationIdentifier,
  executionOptionsSnapshot?: IInferenceExecutionOptions,
): IInferenceExecutionOptions => {
  const explicitOptions: IInferenceExecutionOptions = executionOptionsSnapshot ?? {};
  const requestHints = resolveRequestHintsSnapshot(unvalidatedHealthPayloadSnapshot);

  return {
    ...explicitOptions,
    ...resolvePromptAndModelHintsAction(explicitOptions, requestHints),
    ...resolveFormatAndLocaleHintsAction(explicitOptions, requestHints),
    correlationIdentifier,
  };
};

/**
 * Ejecuta una consulta cognitiva de evaluación de salud del sistema con failover automático.
 *
 * @param unvalidatedHealthPayloadSnapshot - Estado, métricas o contexto bajo análisis.
 * @param targetAiProviderCandidate - Identificador del proveedor primario (por defecto `'HUGGING_FACE'`).
 * @param correlationIdentifierFallback - Identificador UUID v4 opcional para propagar la traza.
 * @param executionOptionsSnapshot - Opciones opcionales de modelo, formato JSON, idioma y failover.
 * @returns {Promise<IInferenceResponse>} Directiva de acción validada, sellada e inmutable.
 * @throws {ValidationException} Si el proveedor solicitado no pertenece al catálogo SSOT.
 * @throws {InternalSystemException} Si la inferencia colapsa o retorna un contrato corrupto.
 */
export const AnalyzeSystemHealthInference = async (
  unvalidatedHealthPayloadSnapshot: unknown,
  targetAiProviderCandidate: TAIProvider = 'HUGGING_FACE',
  correlationIdentifierFallback?: string,
  executionOptionsSnapshot?: IInferenceExecutionOptions,
): Promise<IInferenceResponse> => {
  const correlationIdentifier = ResolveCorrelationIdentifier(
    executionOptionsSnapshot?.correlationIdentifier ?? correlationIdentifierFallback,
  );
  const validatedProviderLiteral = validateProviderContractAction(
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
        const mergedOptionsSnapshot = resolveMergedExecutionOptions(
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
          operationCodeLiteral: OperationCodeSchema.parse('INFERENCE_SUCCESSFULLY_ORCHESTRATED'),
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

/**
 * @name analyzeSystemHealthInference
 * @description Alias institucional en camelCase para compatibilidad de importación.
 */
export const analyzeSystemHealthInference = AnalyzeSystemHealthInference;
